import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { PrismaClient, type Prisma } from "@prisma/client";
import { after, before, test } from "node:test";

import { assertStateMachineCases } from "../../src/shared/state-machine-test-harness.js";
import type {
  StateMachineAccepted,
  StateMachineHarnessOptions,
  StateMachineRejected,
  StateMachineTransition,
} from "../../src/shared/state-machine-test-harness.js";

type SqlClient = PrismaClient | Prisma.TransactionClient;
type DatabaseState = {
  version: number;
  lastSequence: number;
  seenInputIds: string[];
};
type DatabaseInput = {
  expectedVersion: number;
  sequence: number;
  inputId: string;
};
type DatabaseError =
  | "STALE_VERSION"
  | "VERSION_CONFLICT"
  | "DUPLICATE_INPUT"
  | "OUT_OF_ORDER_INPUT";

const integrationEnabled = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;

function database(): PrismaClient {
  if (prisma === undefined) throw new Error("database-not-connected");
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `state-harness-db-${process.pid}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return (
    BigInt(Date.now()) * 1000n +
    BigInt(process.pid % 1000) +
    BigInt(fixtureSequence)
  );
}

async function execute(
  client: SqlClient,
  statement: string,
  ...values: unknown[]
): Promise<number> {
  return client.$executeRawUnsafe(statement, ...values);
}

async function query<T = unknown>(
  client: SqlClient,
  statement: string,
  ...values: unknown[]
): Promise<T> {
  return client.$queryRawUnsafe(statement, ...values);
}

async function createProjectFixture(): Promise<{ projectId: string; userId: string }> {
  const userId = nextId("user");
  const projectId = nextId("project");

  await database().$transaction(async (transaction) => {
    await execute(
      transaction,
      `
        INSERT INTO users (user_id, github_numeric_id, github_account_name, updated_at)
        VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      `,
      userId,
      nextGithubId(),
      userId,
    );
    await execute(
      transaction,
      `
        INSERT INTO projects (project_id, name, created_by_user_id, updated_at)
        VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      `,
      projectId,
      projectId,
      userId,
    );
  });

  return { projectId, userId };
}

async function deleteProjectFixture({
  projectId,
  userId,
}: {
  projectId: string;
  userId: string;
}): Promise<void> {
  await database().$transaction(async (transaction) => {
    await execute(
      transaction,
      "DELETE FROM projects WHERE project_id = $1",
      projectId,
    );
    await execute(transaction, "DELETE FROM users WHERE user_id = $1", userId);
  });
}

function accepted<State>(state: State): StateMachineAccepted<State> {
  return { kind: "accepted", state };
}

function rejected<ErrorCode extends string>(
  error: ErrorCode,
): StateMachineRejected<ErrorCode> {
  return { kind: "rejected", error };
}

const transition: StateMachineTransition<
  DatabaseState,
  DatabaseInput,
  DatabaseError
> = (currentState, input) => {
  if (input.expectedVersion < currentState.version) {
    return rejected("STALE_VERSION");
  }

  if (input.expectedVersion > currentState.version) {
    return rejected("VERSION_CONFLICT");
  }

  if (currentState.seenInputIds.includes(input.inputId)) {
    return rejected("DUPLICATE_INPUT");
  }

  if (input.sequence <= currentState.lastSequence) {
    return rejected("OUT_OF_ORDER_INPUT");
  }

  return accepted({
    version: currentState.version + 1,
    lastSequence: input.sequence,
    seenInputIds: [...currentState.seenInputIds, input.inputId],
  });
};

const harnessOptions: StateMachineHarnessOptions<DatabaseState, DatabaseError> = {
  cloneState: structuredClone,
  areStatesEqual: isDeepStrictEqual,
};

before(async () => {
  if (!integrationEnabled) {
    return;
  }

  assert.ok(
    testDatabaseUrl,
    "TEST_DATABASE_URL is required for database integration tests.",
  );

  let parsedUrl;
  try {
    parsedUrl = new URL(testDatabaseUrl);
  } catch {
    throw new Error("TEST_DATABASE_URL must be a valid PostgreSQL URL.");
  }

  assert.ok(
    ["postgres:", "postgresql:"].includes(parsedUrl.protocol),
    "TEST_DATABASE_URL must use PostgreSQL.",
  );
  assert.ok(
    localHosts.has(parsedUrl.hostname),
    "TEST_DATABASE_URL must use a loopback host.",
  );
  assert.equal(
    parsedUrl.pathname.slice(1),
    "awop_test",
    "database integration tests must use the dedicated awop_test database.",
  );

  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  await prisma.$connect();
});

after(async () => {
  await prisma?.$disconnect();
});

test(
  "the shared state-machine harness runs inside a database transaction",
  { skip: !integrationEnabled },
  async () => {
    const fixture = await createProjectFixture();

    try {
      await database().$transaction(async (transaction) => {
        const [project] = await query<{ version: number }[]>(
          transaction,
          "SELECT version FROM projects WHERE project_id = $1",
          fixture.projectId,
        );
        assert.equal(project?.version, 0);

        const currentState = {
          version: project.version,
          lastSequence: 0,
          seenInputIds: [],
        };
        const stateAfterAllowed = {
          version: 1,
          lastSequence: 1,
          seenInputIds: ["input-1"],
        };

        const cases = [
          {
            name: "allowed optimistic transition",
            currentState,
            input: {
              expectedVersion: 0,
              sequence: 1,
              inputId: "input-1",
            },
            expectedState: stateAfterAllowed,
          },
          {
            name: "stale version",
            currentState: stateAfterAllowed,
            input: {
              expectedVersion: 0,
              sequence: 2,
              inputId: "input-2",
            },
            expectedError: "STALE_VERSION",
          },
          {
            name: "duplicate input",
            currentState: stateAfterAllowed,
            input: {
              expectedVersion: 1,
              sequence: 2,
              inputId: "input-1",
            },
            expectedError: "DUPLICATE_INPUT",
          },
          {
            name: "reverse input",
            currentState: stateAfterAllowed,
            input: {
              expectedVersion: 1,
              sequence: 0,
              inputId: "input-2",
            },
            expectedError: "OUT_OF_ORDER_INPUT",
          },
        ];

        assertStateMachineCases(transition, cases, harnessOptions);

        const affectedRows = await execute(
          transaction,
          `
            UPDATE projects
            SET version = version + 1, updated_at = CURRENT_TIMESTAMP
            WHERE project_id = $1 AND version = $2
          `,
          fixture.projectId,
          currentState.version,
        );
        assert.equal(affectedRows, 1);

        const [updatedProject] = await query<{ version: number }[]>(
          transaction,
          "SELECT version FROM projects WHERE project_id = $1",
          fixture.projectId,
        );
        assert.equal(updatedProject?.version, stateAfterAllowed.version);
      });
    } finally {
      await deleteProjectFixture(fixture);
    }
  },
);
