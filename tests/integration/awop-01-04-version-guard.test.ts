import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import {
  updateWithExpectedVersion,
  type VersionGuardMutation,
  type VersionGuardResult,
} from "../../src/control-server/persistence/version-guard.js";

type DatabaseClient = PrismaClient | Prisma.TransactionClient;
type QueryRow = Record<string, unknown>;

const integrationEnabled = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

let primaryPrisma: PrismaClient | undefined;
let secondaryPrisma: PrismaClient | undefined;
let fixtureSequence = 0;

function database(): PrismaClient {
  if (primaryPrisma === undefined) {
    throw new Error("database integration is not enabled");
  }
  return primaryPrisma;
}

function secondaryDatabase(): PrismaClient {
  if (secondaryPrisma === undefined) {
    throw new Error("database integration is not enabled");
  }
  return secondaryPrisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `version-guard-${process.pid}-${fixtureSequence}-${kind}`;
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

  await database().$transaction(async (transaction) => {
    await insertUser(transaction, userId);
    await insertProject(transaction, projectId, userId);
  });

  return { projectId, userId };
}

async function deleteProjectFixture({ projectId, userId }: ProjectFixture): Promise<void> {
  await database().$transaction(async (transaction) => {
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
          reject(new Error("version guard concurrency barrier timed out"));
        }, 10_000);
        released.then(() => {
          clearTimeout(timeout);
          resolve();
        });
      });
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function executeProjectMutation(
  transaction: Prisma.TransactionClient,
  mutation: VersionGuardMutation,
  barrier: Barrier | undefined,
): Promise<number> {
  await barrier?.wait();

  const projectId = mutation.where.projectId;
  if (typeof projectId !== "string") {
    throw new Error("version guard test mutation must identify a project");
  }

  const expectedVersion = mutation.where.version;
  if (typeof expectedVersion !== "number") {
    throw new Error("version guard test mutation must contain a version predicate");
  }

  const projectName = mutation.data.name;
  if (typeof projectName !== "string") {
    throw new Error("version guard test mutation must contain a project name");
  }

  const updatedAt = mutation.data.updatedAt;
  if (!(updatedAt instanceof Date)) {
    throw new Error("version guard test mutation must contain updatedAt");
  }

  const versionChange = mutation.data.version;
  if (!isRecord(versionChange) || versionChange.increment !== 1) {
    throw new Error("version guard test mutation must increment version once");
  }

  const affectedRows = await execute(
    transaction,
    `
      UPDATE projects
      SET name = $1, version = version + 1, updated_at = $2
      WHERE project_id = $3 AND version = $4
    `,
    projectName,
    updatedAt,
    projectId,
    expectedVersion,
  );

  if (affectedRows === 1) {
    // Keep the winning row lock until the competing transaction evaluates its
    // expected-version predicate.
    await execute(transaction, "SELECT pg_sleep(0.05)");
  }

  return affectedRows;
}

async function updateProject(
  client: PrismaClient,
  projectId: string,
  expectedVersion: number,
  projectName: string,
  barrier?: Barrier,
  updatedAt?: Date,
): Promise<VersionGuardResult> {
  return client.$transaction(async (transaction) =>
    updateWithExpectedVersion(
      (mutation) => executeProjectMutation(transaction, mutation, barrier),
      {
        where: { projectId },
        expectedVersion,
        data: { name: projectName },
        ...(updatedAt === undefined ? {} : { updatedAt }),
      },
    ),
  );
}

async function readProjectVersion(projectId: string): Promise<{
  version: number;
  name: string;
  updatedAt: Date;
}> {
  const [project] = await query<{
    version: number;
    name: string;
    updated_at: Date;
  }>(
    database(),
    "SELECT version, name, updated_at FROM projects WHERE project_id = $1",
    projectId,
  );
  assert.ok(project);
  assert.ok(project.updated_at instanceof Date);
  return {
    version: project.version,
    name: project.name,
    updatedAt: project.updated_at,
  };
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
  await Promise.all([database().$connect(), secondaryDatabase().$connect()]);
});

after(async () => {
  await Promise.all([primaryPrisma?.$disconnect(), secondaryPrisma?.$disconnect()]);
});

test(
  "two concurrent equal-version updates have one winner and one version increment",
  { skip: !integrationEnabled },
  async () => {
    const fixture = await createProjectFixture();
    try {
      const barrier = createBarrier(2);
      const attempts = await Promise.all([
        updateProject(
          database(),
          fixture.projectId,
          0,
          "first-winner-candidate",
          barrier,
        ),
        updateProject(
          secondaryDatabase(),
          fixture.projectId,
          0,
          "second-winner-candidate",
          barrier,
        ),
      ]);

      assert.equal(attempts.filter((result) => result.status === "updated").length, 1);
      assert.equal(attempts.filter((result) => result.status === "rejected").length, 1);

      const project = await readProjectVersion(fixture.projectId);
      assert.equal(project.version, 1);
    } finally {
      await deleteProjectFixture(fixture);
    }
  },
);

test(
  "stale and future versions reject without changing version or updated_at",
  { skip: !integrationEnabled },
  async () => {
    const fixture = await createProjectFixture();
    try {
      const firstTimestamp = new Date("2026-08-23T00:00:00.000Z");
      const firstUpdate = await updateProject(
        database(),
        fixture.projectId,
        0,
        "initial-update",
        undefined,
        firstTimestamp,
      );
      assert.equal(firstUpdate.status, "updated");

      const beforeRejections = await readProjectVersion(fixture.projectId);
      const stale = await updateProject(
        database(),
        fixture.projectId,
        0,
        "stale-update",
        undefined,
        new Date("2026-08-23T00:00:01.000Z"),
      );
      const future = await updateProject(
        database(),
        fixture.projectId,
        2,
        "future-update",
        undefined,
        new Date("2026-08-23T00:00:02.000Z"),
      );
      const missing = await updateProject(
        database(),
        `${fixture.projectId}-missing`,
        1,
        "missing-update",
        undefined,
        new Date("2026-08-23T00:00:03.000Z"),
      );

      const expectedConflict = {
        status: "rejected" as const,
        code: "VERSION_CONFLICT" as const,
      };
      assert.deepEqual(stale, expectedConflict);
      assert.deepEqual(future, expectedConflict);
      assert.deepEqual(missing, expectedConflict);

      const afterRejections = await readProjectVersion(fixture.projectId);
      assert.equal(afterRejections.version, beforeRejections.version);
      assert.equal(afterRejections.name, beforeRejections.name);
      assert.equal(afterRejections.updatedAt.getTime(), beforeRejections.updatedAt.getTime());
    } finally {
      await deleteProjectFixture(fixture);
    }
  },
);
