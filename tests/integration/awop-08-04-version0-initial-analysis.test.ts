import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma, PrismaClient } from "@prisma/client";

import {
  createInitialAnalysis,
  INITIAL_ANALYSIS_PROJECT_OPERATION,
  INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
  INITIAL_ANALYSIS_RUNNER_OPERATION,
} from "@/src/control-server/analysis/initial-analysis.js";
import {
  ProjectRepository,
  type ProjectCreateInput,
} from "@/src/control-server/persistence/project-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const CREATED_AT = new Date("2026-09-03T00:00:00.000Z");

class ProjectCreationIntegrationDatabase {
  readonly mapRoots: Array<Record<string, unknown>> = [];
  readonly projects = new Set<string>();

  readonly project = {
    create: async (args: { data: Record<string, unknown> }) => {
      const projectId = args.data.projectId;
      assert.equal(typeof projectId, "string");
      assert.equal(this.projects.has(projectId), false);
      this.projects.add(projectId);

      const mapRoots = args.data.mapRoots as {
        create: Record<string, unknown>;
      };
      this.mapRoots.push(mapRoots.create);

      return {
        projectId,
        name: args.data.name,
        createdByUserId: args.data.createdByUserId,
        version: 0,
        createdAt: new Date(CREATED_AT.getTime()),
        updatedAt: new Date(CREATED_AT.getTime()),
      };
    },
  };

  readonly membership = {
    create: async (args: { data: Record<string, unknown> }) => ({
      projectId: args.data.projectId,
      userId: args.data.userId,
      roleKey: args.data.roleKey,
      status: args.data.status,
      joinedAt: new Date(CREATED_AT.getTime()),
      leftAt: null,
      changedByUserId: null,
      version: 0,
      createdAt: new Date(CREATED_AT.getTime()),
      updatedAt: new Date(CREATED_AT.getTime()),
    }),
  };

  readonly restoreGeneration = {
    findFirst: async () => ({ generation: 0n }),
  };

  async $transaction<T>(
    callback: (transaction: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return callback(this as unknown as Prisma.TransactionClient);
  }

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }
}
class NoopAuditAppendPort {
  append(): void {}
}

class ProjectAuthorizationStub {
  readonly calls: unknown[] = [];
  allowed = true;

  async authorize(input: unknown): Promise<unknown> {
    this.calls.push(input);
    return this.allowed
      ? {
          outcome: "ALLOWED",
          projectId: "project-a",
          roleKey: "PROJECT_ADMIN",
          operationKey: INITIAL_ANALYSIS_PROJECT_OPERATION,
          projectContext: { projectId: "project-a" },
        }
      : { outcome: "DENIED" };
  }
}

class RunnerAuthorizationStub {
  readonly calls: unknown[] = [];
  allowed = true;

  async authorize(input: unknown): Promise<unknown> {
    this.calls.push(input);
    return this.allowed
      ? {
          outcome: "ALLOWED",
          runnerId: "runner-a",
          operationKey: INITIAL_ANALYSIS_RUNNER_OPERATION,
          recordProjectId: "project-a",
          projectContext: { projectId: "project-a" },
        }
      : { outcome: "DENIED" };
  }
}

class RunnerDelegationStub {
  readonly calls: unknown[] = [];

  async delegate(input: unknown): Promise<void> {
    this.calls.push(input);
  }
}

function projectInput(): ProjectCreateInput {
  return {
    projectContext: createProjectContext("project-a"),
    actorKind: "USER",
    actorId: "user-a",
    restoreGeneration: 0,
    createdAt: CREATED_AT,
    name: "Project A",
  };
}

function startInput(): Record<string, unknown> {
  return {
    session: { applicationSessionId: "session-a" },
    projectId: "project-a",
    repositoryId: "repository-a",
    runnerId: "runner-a",
    runnerPrincipal: { opaque: true },
  };
}

test("Project creation creates exactly one empty Project-owned Version 0 root", async () => {
  const database = new ProjectCreationIntegrationDatabase();
  const repository = new ProjectRepository(
    database.asPrismaClient(),
    new NoopAuditAppendPort(),
  );

  const result = await repository.create(projectInput());

  assert.equal(result.repository, null);
  assert.equal(database.projects.size, 1);
  assert.equal(database.mapRoots.length, 1);
  assert.equal(database.mapRoots[0]?.versionNumber, 0);
  assert.equal(database.mapRoots[0]?.status, "CURRENT");
  assert.equal(typeof database.mapRoots[0]?.mapRootId, "string");
  assert.equal("repositoryId" in (database.mapRoots[0] ?? {}), false);
  assert.equal("baseCommitSha" in (database.mapRoots[0] ?? {}), false);
});

test("initial analysis starts only after Project Admin authorization and delegates a read-only grant", async () => {
  const projectAuthorization = new ProjectAuthorizationStub();
  const runnerAuthorization = new RunnerAuthorizationStub();
  const runnerDelegation = new RunnerDelegationStub();
  const initialAnalysis = createInitialAnalysis({
    projectAuthorization,
    runnerAuthorization,
    runnerDelegation,
  });

  assert.equal(projectAuthorization.calls.length, 0);
  assert.equal(runnerAuthorization.calls.length, 0);
  assert.equal(runnerDelegation.calls.length, 0);

  const result = await initialAnalysis.start(startInput());

  assert.equal(result.outcome, "STARTED");
  assert.equal(projectAuthorization.calls.length, 1);
  assert.equal(runnerAuthorization.calls.length, 1);
  assert.equal(runnerDelegation.calls.length, 1);

  const projectRequest = projectAuthorization.calls[0] as Record<string, unknown>;
  assert.equal(projectRequest.operationKey, INITIAL_ANALYSIS_PROJECT_OPERATION);
  const runnerRequest = runnerAuthorization.calls[0] as Record<string, unknown>;
  assert.equal(runnerRequest.operationKey, INITIAL_ANALYSIS_RUNNER_OPERATION);

  const delegation = runnerDelegation.calls[0] as Record<string, unknown>;
  assert.equal(delegation.analysisMode, "INITIAL");
  assert.deepEqual(delegation.capabilities, INITIAL_ANALYSIS_RUNNER_CAPABILITIES);
  assert.equal(Object.isFrozen(delegation), true);
  assert.equal(Object.isFrozen(delegation.capabilities), true);
  assert.deepEqual(Object.keys(delegation), [
    "projectId",
    "repositoryId",
    "runnerId",
    "analysisMode",
    "capabilities",
  ]);
});

test("non-Project-Admin authorization cannot start initial analysis", async () => {
  const projectAuthorization = new ProjectAuthorizationStub();
  projectAuthorization.allowed = false;
  const runnerAuthorization = new RunnerAuthorizationStub();
  const runnerDelegation = new RunnerDelegationStub();
  const initialAnalysis = createInitialAnalysis({
    projectAuthorization,
    runnerAuthorization,
    runnerDelegation,
  });

  const result = await initialAnalysis.start(startInput());

  assert.deepEqual(result, { outcome: "DENIED" });
  assert.equal(runnerAuthorization.calls.length, 0);
  assert.equal(runnerDelegation.calls.length, 0);
});
