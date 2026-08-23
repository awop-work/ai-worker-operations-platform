import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

type DatabaseClient = PrismaClient | Prisma.TransactionClient;
type QueryRow = Record<string, unknown>;

const integrationEnabled = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

let primaryPrisma!: PrismaClient;
let secondaryPrisma!: PrismaClient;
let fixtureSequence = 0;

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `db-concurrency-${process.pid}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return BigInt(Date.now()) * 1000n + BigInt(process.pid % 1000) + BigInt(fixtureSequence);
}

async function execute(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<number> {
  return client.$executeRawUnsafe(statement, ...values);
}

async function query<T extends QueryRow = QueryRow>(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<T[]> {
  return client.$queryRawUnsafe<T[]>(statement, ...values);
}

async function insertUser(
  client: DatabaseClient,
  userId: string,
  githubNumericId: bigint = nextGithubId(),
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO users (user_id, github_numeric_id, github_account_name, updated_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
    `,
    userId,
    githubNumericId,
    userId,
  );
}

async function insertProject(
  client: DatabaseClient,
  projectId: string,
  createdByUserId: string,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO projects (project_id, name, created_by_user_id, updated_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
    `,
    projectId,
    projectId,
    createdByUserId,
  );
}

interface ProjectFixture {
  projectId: string;
  userId: string;
}

async function createProjectFixture(): Promise<ProjectFixture> {
  const userId = nextId("user");
  const projectId = nextId("project");

  await primaryPrisma.$transaction(async (transaction) => {
    await insertUser(transaction, userId);
    await insertProject(transaction, projectId, userId);
  });

  return { projectId, userId };
}

async function deleteProjectFixture({ projectId, userId }: ProjectFixture): Promise<void> {
  await primaryPrisma.$transaction(async (transaction) => {
    await execute(transaction, "DELETE FROM projects WHERE project_id = $1", projectId);
    await execute(transaction, "DELETE FROM users WHERE user_id = $1", userId);
  });
}

interface Barrier {
  wait(): Promise<void>;
}

function createBarrier(expectedArrivals: number): Barrier {
  let arrivals = 0;
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });

  return {
    wait() {
      arrivals += 1;
      if (arrivals === expectedArrivals) release();

      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error("concurrency fixture barrier timed out"));
        }, 10_000);
        released.then(() => {
          clearTimeout(timeout);
          resolve();
        });
      });
    },
  };
}

async function updateWithExpectedVersion(
  client: PrismaClient,
  projectId: string,
  barrier: Barrier,
): Promise<number> {
  return client.$transaction(async (transaction) => {
    const [project] = await query<{ version: number }>(
      transaction,
      "SELECT version FROM projects WHERE project_id = $1",
      projectId,
    );
    assert.equal(project?.version, 0);
    await barrier.wait();

    const affectedRows = await execute(
      transaction,
      `
        UPDATE projects
        SET version = version + 1, updated_at = CURRENT_TIMESTAMP
        WHERE project_id = $1 AND version = $2
      `,
      projectId,
      0,
    );

    // Keep the winning row lock until the competing transaction reaches the UPDATE.
    await execute(transaction, "SELECT pg_sleep(0.05)");
    return affectedRows;
  });
}

async function expectConstraintRejection(
  work: (client: Prisma.TransactionClient) => Promise<void>,
): Promise<void> {
  await assert.rejects(
    primaryPrisma.$transaction(async (transaction) => {
      try {
        await work(transaction);
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        assert.match(message, /duplicate|unique|constraint/i);
        throw error;
      }
      throw new Error("Expected the database constraint to reject the fixture.");
    }),
    /duplicate|unique|constraint/i,
  );
}

before(async () => {
  if (!integrationEnabled) return;

  assert.ok(testDatabaseUrl, "TEST_DATABASE_URL is required for database integration tests.");
  const parsedUrl = new URL(testDatabaseUrl);
  assert.ok(
    ["postgres:", "postgresql:"].includes(parsedUrl.protocol),
    "TEST_DATABASE_URL must use PostgreSQL.",
  );
  assert.ok(localHosts.has(parsedUrl.hostname), "TEST_DATABASE_URL must use a loopback host.");
  assert.equal(
    parsedUrl.pathname.slice(1),
    "awop_test",
    "database integration tests must use the dedicated awop_test database.",
  );

  primaryPrisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  secondaryPrisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  await Promise.all([primaryPrisma.$connect(), secondaryPrisma.$connect()]);
});

after(async () => {
  await Promise.all([primaryPrisma?.$disconnect(), secondaryPrisma?.$disconnect()]);
});

test(
  "two concurrent optimistic updates allow only one expected-version winner",
  { skip: !integrationEnabled },
  async () => {
    const fixture = await createProjectFixture();
    try {
      const barrier = createBarrier(2);
      const attempts = await Promise.all([
        updateWithExpectedVersion(primaryPrisma, fixture.projectId, barrier),
        updateWithExpectedVersion(secondaryPrisma, fixture.projectId, barrier),
      ]);

      assert.deepEqual(attempts.sort((left, right) => left - right), [0, 1]);
      const [project] = await query(
        primaryPrisma,
        "SELECT version FROM projects WHERE project_id = $1",
        fixture.projectId,
      );
      assert.equal(project.version, 1);
    } finally {
      await deleteProjectFixture(fixture);
    }
  },
);

test(
  "duplicate unique fixtures are rejected and rolled back",
  { skip: !integrationEnabled },
  async () => {
    const githubNumericId = nextGithubId();
    await expectConstraintRejection(async (transaction) => {
      await insertUser(transaction, nextId("first-user"), githubNumericId);
      await insertUser(transaction, nextId("duplicate-user"), githubNumericId);
    });

    const [remaining] = await query<{ count: number }>(
      primaryPrisma,
      "SELECT COUNT(*)::int AS count FROM users WHERE github_numeric_id = $1",
      githubNumericId,
    );
    assert.equal(remaining.count, 0);
  },
);
