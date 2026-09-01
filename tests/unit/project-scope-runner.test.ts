import assert from "node:assert/strict";
import test from "node:test";

import * as projectScopeRunnerModule from "@/src/control-server/authorization/project-scope-runner.js";
import {
  RunnerProjectScopeAuthorization,
  type RunnerProjectScopePrincipal,
  type RunnerProjectScopePrincipalVerification,
  type RunnerProjectScopePrincipalVerifier,
} from "@/src/control-server/authorization/project-scope-runner.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import type { RepositoryRunnerBindingRecord } from "@/src/control-server/persistence/repository-runner-binding.js";
import type { PrismaClient } from "@prisma/client";

const PROJECT_ID = "project-a";
const OTHER_PROJECT_ID = "project-b";
const REPOSITORY_ID = "repository-a";
const RUNNER_ID = "runner-a";
const OWNER_ID = "owner-a";
const SESSION_ID = "runner-session-a";
const GENERATION = 4n;

const VERIFIED_CAPABILITY = Symbol("verified-runner-capability");

const verifiedPrincipal: RunnerProjectScopePrincipal = Object.freeze({
  runnerId: RUNNER_ID as RunnerProjectScopePrincipal["runnerId"],
  ownerUserId: OWNER_ID,
  runnerSessionId: SESSION_ID,
  restoreGeneration: GENERATION,
});

const otherOwnerPrincipal: RunnerProjectScopePrincipal = Object.freeze({
  ...verifiedPrincipal,
  ownerUserId: "other-owner",
});

class FakePrincipalVerifier implements RunnerProjectScopePrincipalVerifier {
  calls = 0;
  result: RunnerProjectScopePrincipalVerification = {
    outcome: "VERIFIED",
    principal: verifiedPrincipal,
  };

  verify(value: unknown): RunnerProjectScopePrincipalVerification {
    this.calls += 1;
    return value === VERIFIED_CAPABILITY
      ? this.result
      : { outcome: "DENIED" };
  }
}

function binding(
  overrides: Partial<RepositoryRunnerBindingRecord> = {},
): RepositoryRunnerBindingRecord {
  return {
    repositoryRunnerBindingId: "binding-a",
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    runnerId: RUNNER_ID,
    ownerUserId: OWNER_ID,
    authorizedByUserId: OWNER_ID,
    status: "ALLOWED",
    projectVersion: 0,
    repositoryStatus: "ACTIVE",
    repositoryVersion: 0,
    runnerStatus: "AVAILABLE",
    runnerVersion: 0,
    runnerBindingStatus: "ACTIVE",
    runnerBindingVersion: 0,
    ownerVersion: 0,
    version: 0,
    authorizedAt: new Date("2026-09-01T00:00:00.000Z"),
    createdAt: new Date("2026-09-01T00:00:00.000Z"),
    updatedAt: new Date("2026-09-01T00:00:00.000Z"),
    ...overrides,
  };
}

class FakeDatabase {
  serverReads = 0;
  runnerStatus = "AVAILABLE";
  sessionStatus = "CONNECTED";
  sessionGeneration = GENERATION;
  currentGeneration = GENERATION;
  membershipStatus = "ACTIVE";
  membershipProjectId = PROJECT_ID;
  membershipUserId = OWNER_ID;
  membershipRole = "MEMBER";
  bindingRecord: RepositoryRunnerBindingRecord | null = binding();
  permissionEnabled = true;
  permissionProjectId = PROJECT_ID;
  permissionOperation = "TASK_EXECUTE";

  readonly client = {
    runner: {
      findUnique: async () => {
        this.serverReads += 1;
        return {
          runnerId: RUNNER_ID,
          ownerUserId: OWNER_ID,
          status: this.runnerStatus,
        };
      },
    },
    runnerSession: {
      findUnique: async () => {
        this.serverReads += 1;
        return {
          runnerSessionId: SESSION_ID,
          runnerId: RUNNER_ID,
          restoreGeneration: this.sessionGeneration,
          status: this.sessionStatus,
          closedAt: null,
        };
      },
    },
    restoreGeneration: {
      findFirst: async () => {
        this.serverReads += 1;
        return { generation: this.currentGeneration };
      },
    },
    membership: {
      findUnique: async () => {
        this.serverReads += 1;
        return {
          projectId: this.membershipProjectId,
          userId: this.membershipUserId,
          roleKey: this.membershipRole,
          status: this.membershipStatus,
          leftAt: null,
        };
      },
    },
  } as unknown as PrismaClient;

  readonly bindingRead = {
    read: async () => this.bindingRecord,
  };

  readonly permissionRead = {
    read: async () => ({
      projectId: this.permissionProjectId,
      roleKey: this.membershipRole,
      operationKey: this.permissionOperation,
      enabled: this.permissionEnabled,
      version: 0,
    }),
  };
}

function request(overrides: Record<string, unknown> = {}): unknown {
  return {
    principal: VERIFIED_CAPABILITY,
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    operationKey: "TASK_EXECUTE",
    record: { projectId: PROJECT_ID, taskId: "task-a" },
    ...overrides,
  };
}

function scope(
  database: FakeDatabase,
  principalVerifier: RunnerProjectScopePrincipalVerifier =
    new FakePrincipalVerifier(),
): RunnerProjectScopeAuthorization {
  return new RunnerProjectScopeAuthorization({
    client: database.client,
    principalVerifier,
    repositoryRunnerBindingRepository: database.bindingRead,
    rolePermissionRepository: database.permissionRead,
  });
}

test("connects current Runner scope reads to the common D0 ALLOWED result", async () => {
  const database = new FakeDatabase();
  const decision = await scope(database).authorize(request());

  assert.deepEqual(decision, {
    outcome: "ALLOWED",
    principal: { actorKind: "USER", actorId: OWNER_ID },
    projectContext: createProjectContext(PROJECT_ID),
    operationKey: "TASK_EXECUTE",
    recordProjectId: PROJECT_ID,
    restoreGeneration: Number(GENERATION),
  });
});

test("rejects stale, revoked, cross-owner, cross-project, and disabled permission reads", async () => {
  const database = new FakeDatabase();
  const runnerScope = scope(database);

  database.runnerStatus = "REVOKED";
  assert.deepEqual(await runnerScope.authorize(request()), { outcome: "DENIED" });
  database.runnerStatus = "AVAILABLE";

  database.sessionStatus = "CLOSED";
  assert.deepEqual(await runnerScope.authorize(request()), { outcome: "DENIED" });
  database.sessionStatus = "OFFLINE";
  assert.deepEqual(await runnerScope.authorize(request()), { outcome: "DENIED" });
  database.sessionStatus = "CONNECTED";
  database.currentGeneration = GENERATION + 1n;
  assert.deepEqual(await runnerScope.authorize(request()), { outcome: "DENIED" });
  database.currentGeneration = GENERATION;

  database.bindingRecord = binding({ ownerUserId: "other-owner" });
  assert.deepEqual(await runnerScope.authorize(request()), { outcome: "DENIED" });
  database.bindingRecord = binding({ projectId: OTHER_PROJECT_ID });
  assert.deepEqual(await runnerScope.authorize(request()), { outcome: "DENIED" });
  database.bindingRecord = binding();

  database.membershipStatus = "LEFT";
  assert.deepEqual(await runnerScope.authorize(request()), { outcome: "DENIED" });
  database.membershipStatus = "ACTIVE";
  database.permissionEnabled = false;
  assert.deepEqual(await runnerScope.authorize(request()), { outcome: "DENIED" });
});

test("rejects forged capability, operation, record, and credential-bearing inputs without reading", async () => {
  const database = new FakeDatabase();
  const verifier = new FakePrincipalVerifier();
  const runnerScope = scope(database, verifier);

  assert.deepEqual(
    await runnerScope.authorize(
      request({ principal: { ...verifiedPrincipal, ownerUserId: "other-owner" } }),
    ),
    { outcome: "DENIED" },
  );
  assert.deepEqual(
    await runnerScope.authorize(
      request({ principal: { ...verifiedPrincipal, credential: "must-not-be-accepted" } }),
    ),
    { outcome: "DENIED" },
  );
  assert.deepEqual(
    await runnerScope.authorize(request({ operationKey: "UNKNOWN" })),
    { outcome: "DENIED" },
  );
  assert.deepEqual(
    await runnerScope.authorize(
      request({ record: { projectId: OTHER_PROJECT_ID, taskId: "task-b" } }),
    ),
    { outcome: "DENIED" },
  );
  assert.deepEqual(
    await runnerScope.authorize(request({ credential: "must-not-be-accepted" })),
    { outcome: "DENIED" },
  );
  assert.equal(verifier.calls, 2);
  assert.equal(database.serverReads, 0);
});

test("rejects a verified cross-owner projection before any Project read can authorize it", async () => {
  const database = new FakeDatabase();
  const verifier = new FakePrincipalVerifier();
  verifier.result = { outcome: "VERIFIED", principal: otherOwnerPrincipal };

  assert.deepEqual(await scope(database, verifier).authorize(request()), {
    outcome: "DENIED",
  });
  assert.equal(database.serverReads, 3);
});

test("rejects credential-bearing verifier results and exposes no Principal minting factory", async () => {
  const database = new FakeDatabase();
  const malformedVerifier: RunnerProjectScopePrincipalVerifier = {
    verify: () => ({
      outcome: "VERIFIED",
      principal: {
        ...verifiedPrincipal,
        credential: "must-not-cross-the-boundary",
      },
    } as unknown as RunnerProjectScopePrincipalVerification),
  };

  assert.deepEqual(await scope(database, malformedVerifier).authorize(request()), {
    outcome: "DENIED",
  });
  assert.equal(database.serverReads, 0);
  assert.equal("createRunnerProjectScopePrincipal" in projectScopeRunnerModule, false);
});

test("does not reuse an existing capability after the 05-side verifier revokes it", async () => {
  const database = new FakeDatabase();
  const verifier = new FakePrincipalVerifier();
  const runnerScope = scope(database, verifier);

  assert.equal((await runnerScope.authorize(request())).outcome, "ALLOWED");
  verifier.result = { outcome: "DENIED" };
  assert.deepEqual(await runnerScope.authorize(request()), { outcome: "DENIED" });
});
