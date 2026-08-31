import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma, PrismaClient } from "@prisma/client";

import {
  authorizeProjectScope,
  createProjectScopePrincipal,
  type ProjectScopeDecision,
} from "@/src/control-server/authorization/project-scope.js";
import {
  createProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  type RepositoryRunnerBindingAuthorizeInput,
  type RepositoryRunnerBindingReadInput,
  type RepositoryRunnerBindingRevokeInput,
  RepositoryRunnerBindingRepository,
  RepositoryRunnerBindingRepositoryError,
  REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE,
  REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE,
  REPOSITORY_RUNNER_BINDING_UNAVAILABLE_CODE,
  REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE,
} from "@/src/control-server/persistence/repository-runner-binding.js";

const PROJECT_ID = "project-a";
const OTHER_PROJECT_ID = "project-b";
const REPOSITORY_ID = "repository-a";
const OTHER_REPOSITORY_ID = "repository-b";
const RUNNER_ID = "runner-a";
const OWNER_ID = "runner-owner";
const ADMIN_ID = "project-admin";
const OTHER_USER_ID = "other-user";
const FIXED_TIME = new Date("2026-08-30T00:00:00.000Z");

type ProjectRow = { projectId: string; version: number };
type UserRow = { userId: string; version: number };
type RepositoryRow = {
  repositoryId: string;
  projectId: string;
  status: string;
  version: number;
};
type RunnerRow = {
  runnerId: string;
  ownerUserId: string;
  status: string;
  version: number;
};
type RunnerBindingRow = {
  runnerBindingId: string;
  projectId: string;
  runnerId: string;
  status: string;
  version: number;
};
type RepositoryRunnerBindingRow = {
  repositoryRunnerBindingId: string;
  projectId: string;
  repositoryId: string;
  runnerId: string;
  status: string;
  authorizedByUserId: string;
  authorizedAt: Date;
  version: number;
  createdAt: Date;
  updatedAt: Date;
};

function copyRow<T extends object>(row: T): T {
  const copied = { ...row } as T & {
    authorizedAt?: Date;
    createdAt?: Date;
    updatedAt?: Date;
  };
  if (copied.authorizedAt instanceof Date) {
    copied.authorizedAt = new Date(copied.authorizedAt.getTime());
  }
  if (copied.createdAt instanceof Date) {
    copied.createdAt = new Date(copied.createdAt.getTime());
  }
  if (copied.updatedAt instanceof Date) {
    copied.updatedAt = new Date(copied.updatedAt.getTime());
  }
  return copied;
}

function bindingKey(
  projectId: string,
  repositoryId: string,
  runnerId: string,
): string {
  return `${projectId}\u0000${repositoryId}\u0000${runnerId}`;
}

function repositoryKey(projectId: string, repositoryId: string): string {
  return `${projectId}\u0000${repositoryId}`;
}

function runnerBindingKey(projectId: string, runnerId: string): string {
  return `${projectId}\u0000${runnerId}`;
}

class MemoryRepositoryRunnerBindingDatabase {
  readonly projects = new Map<string, ProjectRow>();
  readonly users = new Map<string, UserRow>();
  readonly repositories = new Map<string, RepositoryRow>();
  readonly runners = new Map<string, RunnerRow>();
  readonly runnerBindings = new Map<string, RunnerBindingRow>();
  readonly repositoryRunnerBindings = new Map<
    string,
    RepositoryRunnerBindingRow
  >();

  failCreate = false;
  failUpdateAfterMutation = false;
  createCalls = 0;
  updateCalls = 0;

  private readonly transaction = {
    project: {
      findUnique: async (input: { where: { projectId: string } }) => {
        const row = this.projects.get(input.where.projectId);
        return row === undefined ? null : copyRow(row);
      },
    },
    user: {
      findUnique: async (input: { where: { userId: string } }) => {
        const row = this.users.get(input.where.userId);
        return row === undefined ? null : copyRow(row);
      },
    },
    repository: {
      findUnique: async (input: {
        where: {
          projectId_repositoryId: {
            projectId: string;
            repositoryId: string;
          };
        };
      }) => {
        const key = input.where.projectId_repositoryId;
        const row = this.repositories.get(
          repositoryKey(key.projectId, key.repositoryId),
        );
        return row === undefined ? null : copyRow(row);
      },
    },
    runner: {
      findUnique: async (input: { where: { runnerId: string } }) => {
        const row = this.runners.get(input.where.runnerId);
        return row === undefined ? null : copyRow(row);
      },
    },
    runnerBinding: {
      findUnique: async (input: {
        where: {
          projectId_runnerId: { projectId: string; runnerId: string };
        };
      }) => {
        const key = input.where.projectId_runnerId;
        const row = this.runnerBindings.get(
          runnerBindingKey(key.projectId, key.runnerId),
        );
        return row === undefined ? null : copyRow(row);
      },
    },
    repositoryRunnerBinding: {
      findUnique: async (input: {
        where: {
          projectId_repositoryId_runnerId: {
            projectId: string;
            repositoryId: string;
            runnerId: string;
          };
        };
      }) => {
        const key = input.where.projectId_repositoryId_runnerId;
        const row = this.repositoryRunnerBindings.get(
          bindingKey(key.projectId, key.repositoryId, key.runnerId),
        );
        return row === undefined ? null : copyRow(row);
      },
      create: async (input: {
        data: RepositoryRunnerBindingRow;
      }) => {
        this.createCalls += 1;
        if (this.failCreate) {
          throw new Error("synthetic create failure");
        }
        const row = copyRow(input.data);
        this.repositoryRunnerBindings.set(
          bindingKey(row.projectId, row.repositoryId, row.runnerId),
          row,
        );
        return copyRow(row);
      },
      updateMany: async (input: {
        where: {
          projectId: string;
          repositoryId: string;
          runnerId: string;
          status: string;
          version: number;
        };
        data: {
          status?: string;
          authorizedByUserId?: string;
          authorizedAt?: Date;
          version?: { increment: number };
          updatedAt?: Date;
        };
      }) => {
        this.updateCalls += 1;
        const rowKey = bindingKey(
          input.where.projectId,
          input.where.repositoryId,
          input.where.runnerId,
        );
        const row = this.repositoryRunnerBindings.get(rowKey);
        if (
          row === undefined ||
          row.status !== input.where.status ||
          row.version !== input.where.version
        ) {
          return { count: 0 };
        }

        if (input.data.status !== undefined) row.status = input.data.status;
        if (input.data.authorizedByUserId !== undefined) {
          row.authorizedByUserId = input.data.authorizedByUserId;
        }
        if (input.data.authorizedAt !== undefined) {
          row.authorizedAt = new Date(input.data.authorizedAt.getTime());
        }
        if (input.data.version !== undefined) {
          row.version += input.data.version.increment;
        }
        if (input.data.updatedAt !== undefined) {
          row.updatedAt = new Date(input.data.updatedAt.getTime());
        }
        if (this.failUpdateAfterMutation) {
          throw new Error("synthetic update failure after mutation");
        }
        return { count: 1 };
      },
    },
  };

  readonly client = {
    ...this.transaction,
    $transaction: async <T>(
      callback: (transaction: Prisma.TransactionClient) => Promise<T>,
      ..._options: unknown[]
    ): Promise<T> => {
      void _options;
      const snapshot = this.capture();
      try {
        return await callback(
          this.transaction as unknown as Prisma.TransactionClient,
        );
      } catch (error: unknown) {
        this.restore(snapshot);
        throw error;
      }
    },
  } as unknown as PrismaClient;

  addProject(projectId: string): void {
    this.projects.set(projectId, { projectId, version: 3 });
  }

  addUser(userId: string): void {
    this.users.set(userId, { userId, version: 2 });
  }

  addRepository(
    projectId: string,
    repositoryId: string,
    status = "ACTIVE",
  ): void {
    this.repositories.set(repositoryKey(projectId, repositoryId), {
      repositoryId,
      projectId,
      status,
      version: 4,
    });
  }

  addRunnerBinding(
    projectId: string,
    runnerId: string,
    status = "ACTIVE",
  ): void {
    this.runnerBindings.set(runnerBindingKey(projectId, runnerId), {
      runnerBindingId: `${projectId}-${runnerId}-binding`,
      projectId,
      runnerId,
      status,
      version: 5,
    });
  }

  binding(
    repositoryId = REPOSITORY_ID,
    projectId = PROJECT_ID,
  ): RepositoryRunnerBindingRow | undefined {
    return this.repositoryRunnerBindings.get(
      bindingKey(projectId, repositoryId, RUNNER_ID),
    );
  }

  private capture() {
    return {
      projects: new Map(
        [...this.projects].map(([key, row]) => [key, copyRow(row)]),
      ),
      users: new Map(
        [...this.users].map(([key, row]) => [key, copyRow(row)]),
      ),
      repositories: new Map(
        [...this.repositories].map(([key, row]) => [key, copyRow(row)]),
      ),
      runners: new Map(
        [...this.runners].map(([key, row]) => [key, copyRow(row)]),
      ),
      runnerBindings: new Map(
        [...this.runnerBindings].map(([key, row]) => [key, copyRow(row)]),
      ),
      repositoryRunnerBindings: new Map(
        [...this.repositoryRunnerBindings].map(([key, row]) => [
          key,
          copyRow(row),
        ]),
      ),
    };
  }

  private restore(snapshot: ReturnType<MemoryRepositoryRunnerBindingDatabase["capture"]>): void {
    this.projects.clear();
    for (const [key, row] of snapshot.projects) this.projects.set(key, row);
    this.users.clear();
    for (const [key, row] of snapshot.users) this.users.set(key, row);
    this.repositories.clear();
    for (const [key, row] of snapshot.repositories) this.repositories.set(key, row);
    this.runners.clear();
    for (const [key, row] of snapshot.runners) this.runners.set(key, row);
    this.runnerBindings.clear();
    for (const [key, row] of snapshot.runnerBindings) this.runnerBindings.set(key, row);
    this.repositoryRunnerBindings.clear();
    for (const [key, row] of snapshot.repositoryRunnerBindings) {
      this.repositoryRunnerBindings.set(key, row);
    }
  }
}

function fixture(): {
  database: MemoryRepositoryRunnerBindingDatabase;
  repository: RepositoryRunnerBindingRepository;
  projectContext: ReturnType<typeof createProjectContext>;
} {
  const database = new MemoryRepositoryRunnerBindingDatabase();
  database.addProject(PROJECT_ID);
  database.addProject(OTHER_PROJECT_ID);
  database.addUser(OWNER_ID);
  database.addUser(ADMIN_ID);
  database.addUser(OTHER_USER_ID);
  database.runners.set(RUNNER_ID, {
    runnerId: RUNNER_ID,
    ownerUserId: OWNER_ID,
    status: "PAUSED",
    version: 1,
  });
  database.addRepository(PROJECT_ID, REPOSITORY_ID);
  database.addRepository(OTHER_PROJECT_ID, OTHER_REPOSITORY_ID);
  database.addRunnerBinding(PROJECT_ID, RUNNER_ID);
  database.addRunnerBinding(OTHER_PROJECT_ID, RUNNER_ID);

  let bindingSequence = 0;
  const repository = new RepositoryRunnerBindingRepository({
    client: database.client,
    bindingIdFactory: () => {
      bindingSequence += 1;
      return `repository-runner-binding-${bindingSequence}`;
    },
    now: () => new Date(FIXED_TIME.getTime()),
  });

  return {
    database,
    repository,
    projectContext: createProjectContext(PROJECT_ID),
  };
}

type AllowedProjectScopeDecision = Extract<
  ProjectScopeDecision,
  { outcome: "ALLOWED" }
>;

function authorizationFor(
  projectContext: ReturnType<typeof createProjectContext>,
  actorId: string,
): AllowedProjectScopeDecision {
  const decision = authorizeProjectScope({
    principal: createProjectScopePrincipal({
      actorKind: "USER",
      actorId,
    }),
    projectContext,
    operationKey: "TASK_EXECUTE",
    record: { projectId: projectContext.projectId },
    restoreGeneration: 0,
    currentRestoreGeneration: 0,
  });
  if (decision.outcome !== "ALLOWED") {
    throw new Error("Test authorization fixture was denied.");
  }
  return decision;
}

function forgedAuthorizationFor(
  projectContext: ReturnType<typeof createProjectContext>,
  actorId: string,
): unknown {
  return {
    outcome: "ALLOWED",
    principal: { actorKind: "USER", actorId },
    projectContext,
    operationKey: "TASK_EXECUTE",
    recordProjectId: projectContext.projectId,
    restoreGeneration: 0,
  };
}

function authorizeInput(
  authorization: unknown,
  overrides: Record<string, unknown> = {},
): RepositoryRunnerBindingAuthorizeInput {
  return {
    authorization,
    repositoryId: REPOSITORY_ID,
    runnerId: RUNNER_ID,
    ...overrides,
  } as RepositoryRunnerBindingAuthorizeInput;
}

function readInput(
  projectContext: unknown,
  overrides: Record<string, unknown> = {},
): RepositoryRunnerBindingReadInput {
  return {
    projectContext,
    repositoryId: REPOSITORY_ID,
    runnerId: RUNNER_ID,
    ...overrides,
  } as RepositoryRunnerBindingReadInput;
}

function revokeInput(
  authorization: unknown,
  expectedVersion: unknown,
  overrides: Record<string, unknown> = {},
): RepositoryRunnerBindingRevokeInput {
  return {
    authorization,
    repositoryId: REPOSITORY_ID,
    runnerId: RUNNER_ID,
    expectedVersion,
    ...overrides,
  } as RepositoryRunnerBindingRevokeInput;
}

function errorWithCode(
  code: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof RepositoryRunnerBindingRepositoryError);
    assert.equal(error.code, code);
    assert.doesNotMatch(error.message, /token|credential|secret|path|repository-a/iu);
    return true;
  };
}

test("authorizes one same-Project Repository Runner Binding and exposes the current read snapshot", async () => {
  const { database, repository, projectContext } = fixture();
  const authorization = authorizationFor(projectContext, OWNER_ID);

  const result = await repository.authorize(authorizeInput(authorization));

  assert.equal(result.projectId, PROJECT_ID);
  assert.equal(result.repositoryId, REPOSITORY_ID);
  assert.equal(result.runnerId, RUNNER_ID);
  assert.equal(result.ownerUserId, OWNER_ID);
  assert.equal(result.authorizedByUserId, OWNER_ID);
  assert.equal(result.status, "ALLOWED");
  assert.equal(result.projectVersion, 3);
  assert.equal(result.repositoryStatus, "ACTIVE");
  assert.equal(result.repositoryVersion, 4);
  assert.equal(result.runnerStatus, "PAUSED");
  assert.equal(result.runnerVersion, 1);
  assert.equal(result.runnerBindingStatus, "ACTIVE");
  assert.equal(result.runnerBindingVersion, 5);
  assert.equal(result.ownerVersion, 2);
  assert.equal(result.version, 0);
  assert.deepEqual(await repository.read(readInput(projectContext)), result);
  assert.equal(database.repositories.size, 2);
  assert.equal(database.repositoryRunnerBindings.size, 1);
  assert.equal(database.binding()?.authorizedByUserId, OWNER_ID);
});

test("re-authorizes and revokes with an atomic expected-version transition", async () => {
  const { database, repository, projectContext } = fixture();
  const authorization = authorizationFor(projectContext, OWNER_ID);

  await repository.authorize(authorizeInput(authorization));
  const revoked = await repository.revoke(revokeInput(authorization, 0));
  assert.equal(revoked.status, "REVOKED");
  assert.equal(revoked.version, 1);

  const reauthorized = await repository.authorize(
    authorizeInput(authorization, { expectedVersion: 1 }),
  );
  assert.equal(reauthorized.status, "ALLOWED");
  assert.equal(reauthorized.version, 2);

  await assert.rejects(
    repository.revoke(revokeInput(authorization, 1)),
    errorWithCode(REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE),
  );
  assert.equal(database.binding()?.status, "ALLOWED");
  assert.equal(database.binding()?.version, 2);
});

test("rejects a forged same-Project Owner decision before authorize or revoke side effects", async () => {
  const { database, repository, projectContext } = fixture();
  const forgedAuthorization = forgedAuthorizationFor(projectContext, OWNER_ID);

  await assert.rejects(
    repository.authorize(authorizeInput(forgedAuthorization)),
    errorWithCode(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
  );
  assert.equal(database.createCalls, 0);
  assert.equal(database.repositoryRunnerBindings.size, 0);

  const allowed = await repository.authorize(
    authorizeInput(authorizationFor(projectContext, OWNER_ID)),
  );
  const beforeForgedRevoke = copyRow(database.binding()!);
  await assert.rejects(
    repository.revoke(revokeInput(forgedAuthorization, allowed.version)),
    errorWithCode(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
  );
  assert.equal(database.updateCalls, 0);
  assert.deepEqual(database.binding(), beforeForgedRevoke);
});

test("rejects another user, another Project, and disabled parent records without a binding side effect", async () => {
  const { database, repository, projectContext } = fixture();
  const ownerAuthorization = authorizationFor(projectContext, OWNER_ID);
  const adminAuthorization = authorizationFor(projectContext, ADMIN_ID);
  const otherUserAuthorization = authorizationFor(projectContext, OTHER_USER_ID);

  await assert.rejects(
    repository.authorize(authorizeInput(adminAuthorization)),
    errorWithCode(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
  );
  await assert.rejects(
    repository.authorize(authorizeInput(otherUserAuthorization)),
    errorWithCode(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
  );
  await assert.rejects(
    repository.authorize(
      authorizeInput(adminAuthorization, { ownerUserId: OWNER_ID }),
    ),
    errorWithCode(REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE),
  );
  await assert.rejects(
    repository.authorize(
      authorizeInput(otherUserAuthorization, { ownerUserId: OWNER_ID }),
    ),
    errorWithCode(REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE),
  );
  await assert.rejects(
    repository.authorize(
      authorizeInput(ownerAuthorization, { repositoryId: OTHER_REPOSITORY_ID }),
    ),
    errorWithCode(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
  );
  await assert.rejects(
    repository.authorize(
      authorizeInput(authorizationFor(createProjectContext(OTHER_PROJECT_ID), OWNER_ID), {
        repositoryId: REPOSITORY_ID,
      }),
    ),
    errorWithCode(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
  );

  database.repositories.get(repositoryKey(PROJECT_ID, REPOSITORY_ID))!.status =
    "DISABLED";
  await assert.rejects(
    repository.authorize(authorizeInput(ownerAuthorization)),
    errorWithCode(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
  );
  database.repositories.get(repositoryKey(PROJECT_ID, REPOSITORY_ID))!.status =
    "ACTIVE";
  database.runnerBindings.get(runnerBindingKey(PROJECT_ID, RUNNER_ID))!.status =
    "REVOKED";
  await assert.rejects(
    repository.authorize(authorizeInput(ownerAuthorization)),
    errorWithCode(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
  );
  database.runnerBindings.get(runnerBindingKey(PROJECT_ID, RUNNER_ID))!.status =
    "ACTIVE";

  const allowed = await repository.authorize(
    authorizeInput(ownerAuthorization),
  );
  const beforeUnauthorizedRevokes = copyRow(database.binding()!);
  await assert.rejects(
    repository.revoke(revokeInput(adminAuthorization, allowed.version)),
    errorWithCode(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
  );
  await assert.rejects(
    repository.revoke(revokeInput(otherUserAuthorization, allowed.version)),
    errorWithCode(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
  );
  assert.deepEqual(database.binding(), beforeUnauthorizedRevokes);

  assert.equal(database.repositoryRunnerBindings.size, 1);
});

test("rechecks a revoked Runner and hides an owner mismatch on Read", async () => {
  const { database, repository, projectContext } = fixture();
  const authorization = authorizationFor(projectContext, OWNER_ID);

  database.runners.get(RUNNER_ID)!.status = "REVOKED";
  await assert.rejects(
    repository.authorize(authorizeInput(authorization)),
    errorWithCode(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
  );

  database.runners.get(RUNNER_ID)!.status = "PAUSED";
  await repository.authorize(authorizeInput(authorization));
  assert.equal(
    await repository.read(readInput(projectContext, { ownerUserId: ADMIN_ID })),
    null,
  );
  const current = await repository.read(
    readInput(projectContext, { ownerUserId: OWNER_ID }),
  );
  assert.equal(current?.ownerUserId, OWNER_ID);
});

test("rejects untrusted scope, non-finite versions, unsafe fields, and unsafe identifiers", async () => {
  const { database, repository, projectContext } = fixture();
  const authorization = authorizationFor(projectContext, OWNER_ID);

  await assert.rejects(
    repository.authorize(
      authorizeInput({ projectId: PROJECT_ID }, { token: "secret-value" }),
    ),
    errorWithCode(REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE),
  );
  for (const expectedVersion of [
    Number.NaN,
    Number.POSITIVE_INFINITY,
    -1,
    1.5,
    "0",
  ]) {
    await assert.rejects(
      repository.authorize(authorizeInput(authorization, { expectedVersion })),
      errorWithCode(REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE),
    );
  }
  await assert.rejects(
    repository.authorize(
      authorizeInput(authorization, { repositoryId: "/tmp/private" }),
    ),
    errorWithCode(REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE),
  );
  await assert.rejects(
    repository.read(readInput(projectContext, { path: "/tmp/private" })),
    errorWithCode(REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE),
  );
  assert.equal(database.repositoryRunnerBindings.size, 0);
});

test("rolls back an update that fails after changing the in-memory row", async () => {
  const { database, repository, projectContext } = fixture();
  const authorization = authorizationFor(projectContext, OWNER_ID);

  await repository.authorize(authorizeInput(authorization));
  database.failUpdateAfterMutation = true;

  await assert.rejects(
    repository.revoke(revokeInput(authorization, 0)),
    errorWithCode(REPOSITORY_RUNNER_BINDING_UNAVAILABLE_CODE),
  );
  assert.equal(database.binding()?.status, "ALLOWED");
  assert.equal(database.binding()?.version, 0);
  assert.equal(database.updateCalls, 1);
});
