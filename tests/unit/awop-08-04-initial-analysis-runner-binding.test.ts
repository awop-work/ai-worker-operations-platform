import assert from "node:assert/strict";
import test from "node:test";

import {
  createInitialAnalysis,
  INITIAL_ANALYSIS_BINDING_CLAIMED_STATUS,
  INITIAL_ANALYSIS_PROJECT_OPERATION,
  INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
  INITIAL_ANALYSIS_RUNNER_OPERATION,
  type InitialAnalysisBindingRecord,
  type InitialAnalysisStartInput,
} from "@/src/control-server/analysis/initial-analysis.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  parseProjectId,
  parseRunnerId,
  parseTaskId,
} from "@/src/awop-protocol/contracts";

const PROJECT_ID = "project-a";
const REPOSITORY_ID = "repository-a";
const TASK_ID = "task-a";
const RUNNER_A = "runner-a";
const RUNNER_B = "runner-b";
const ANALYST_A = "analyst-a";
const ANALYSIS_BINDING_ID = "analysis-binding-a";
const projectContext = createProjectContext(PROJECT_ID);
const parsedProjectId = parseProjectId(PROJECT_ID);
const parsedRunnerA = parseRunnerId(RUNNER_A);
const parsedTaskId = parseTaskId(TASK_ID);
const issuedAt = new Date("2026-09-03T00:00:00.000Z");
const expiresAt = new Date("2026-09-03T00:30:00.000Z");

class ProjectAuthorizationStub {
  allowed: unknown = {
    outcome: "ALLOWED",
    projectId: parsedProjectId,
    roleKey: "PROJECT_ADMIN",
    operationKey: INITIAL_ANALYSIS_PROJECT_OPERATION,
    projectContext,
    userId: "admin-a",
  };
  readonly calls: unknown[] = [];

  async authorize(input: unknown): Promise<unknown> {
    this.calls.push(input);
    return this.allowed;
  }
}

class RunnerAuthorizationStub {
  allowed: unknown = {
    outcome: "ALLOWED",
    runnerId: parsedRunnerA,
    operationKey: INITIAL_ANALYSIS_RUNNER_OPERATION,
    recordProjectId: PROJECT_ID,
    projectContext,
    analystUserId: ANALYST_A,
  };
  readonly calls: unknown[] = [];

  async authorize(input: unknown): Promise<unknown> {
    this.calls.push(input);
    return this.allowed;
  }
}

class RunnerDelegationStub {
  readonly calls: unknown[] = [];
  fail = false;

  async delegate(input: unknown): Promise<void> {
    if (this.fail) throw new Error("delegation failed");
    this.calls.push(input);
  }
}

class AnalysisBindingStub {
  readonly calls: unknown[] = [];
  readonly invalidateCalls: unknown[] = [];
  binding: unknown = {
    analysisBindingId: ANALYSIS_BINDING_ID,
    projectId: parsedProjectId,
    repositoryId: REPOSITORY_ID,
    taskId: parsedTaskId,
    runnerId: parsedRunnerA,
    analystUserId: ANALYST_A,
    analysisMode: "INITIAL",
    capabilities: INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
    baseCommitSha: "commit-a",
    baseMapVersionId: null,
    baseMapRootVersion: 0,
    baseSourceDigest: null,
    status: "ACTIVE",
    issuedAt,
    expiresAt,
    version: 0,
    createdAt: issuedAt,
    updatedAt: issuedAt,
  } satisfies InitialAnalysisBindingRecord;

  async issue(input: unknown): Promise<unknown> {
    this.calls.push(input);
    return this.binding;
  }

  async invalidate(input: unknown): Promise<void> {
    this.invalidateCalls.push(input);
  }
}

function startInput(runnerId: string): InitialAnalysisStartInput {
  return {
    session: { applicationSessionId: "session-a" },
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    taskId: TASK_ID,
    runnerId,
    runnerPrincipal: { opaque: true },
  };
}

function fixture(): {
  projectAuthorization: ProjectAuthorizationStub;
  runnerAuthorization: RunnerAuthorizationStub;
  runnerDelegation: RunnerDelegationStub;
  analysisBinding: AnalysisBindingStub;
  initialAnalysis: ReturnType<typeof createInitialAnalysis>;
} {
  const projectAuthorization = new ProjectAuthorizationStub();
  const runnerAuthorization = new RunnerAuthorizationStub();
  const runnerDelegation = new RunnerDelegationStub();
  const analysisBinding = new AnalysisBindingStub();
  return {
    projectAuthorization,
    runnerAuthorization,
    runnerDelegation,
    analysisBinding,
    initialAnalysis: createInitialAnalysis({
      projectAuthorization,
      runnerAuthorization,
      runnerDelegation,
      analysisBinding,
    }),
  };
}

test("delegates through one server-owned binding with its fixed snapshot", async () => {
  const { initialAnalysis, runnerDelegation, analysisBinding } = fixture();

  const result = await initialAnalysis.start(startInput(RUNNER_A));

  assert.deepEqual(result, {
    outcome: "STARTED",
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    taskId: TASK_ID,
    runnerId: RUNNER_A,
    analystUserId: ANALYST_A,
    analysisBindingId: ANALYSIS_BINDING_ID,
    analysisMode: "INITIAL",
    capabilities: INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
    baseCommitSha: "commit-a",
    baseMapVersionId: null,
    baseMapRootVersion: 0,
    baseSourceDigest: null,
    expiresAt,
  });
  assert.deepEqual(analysisBinding.calls[0], {
    projectContext,
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    taskId: TASK_ID,
    runnerId: RUNNER_A,
    analystUserId: ANALYST_A,
    analysisMode: "INITIAL",
    capabilities: INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
  });
  assert.equal(runnerDelegation.calls.length, 1);
  assert.deepEqual(runnerDelegation.calls[0], {
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    taskId: TASK_ID,
    runnerId: RUNNER_A,
    analystUserId: ANALYST_A,
    analysisBindingId: ANALYSIS_BINDING_ID,
    analysisMode: "INITIAL",
    capabilities: INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
    baseCommitSha: "commit-a",
    baseMapVersionId: null,
    baseMapRootVersion: 0,
    baseSourceDigest: null,
    expiresAt,
  });
});

test("rejects Runner A authorization with a Runner B input without delegation", async () => {
  const { initialAnalysis, runnerAuthorization, runnerDelegation } = fixture();

  const result = await initialAnalysis.start(startInput(RUNNER_B));

  assert.deepEqual(result, { outcome: "DENIED" });
  assert.equal(runnerAuthorization.calls.length, 1);
  assert.equal(runnerDelegation.calls.length, 0);
});

test("rejects a missing or malformed server-owned runner binding", async () => {
  for (const allowed of [
    {
      outcome: "ALLOWED",
      operationKey: INITIAL_ANALYSIS_RUNNER_OPERATION,
      recordProjectId: PROJECT_ID,
      projectContext,
      analystUserId: ANALYST_A,
    },
    {
      outcome: "ALLOWED",
      runnerId: "runner with whitespace",
      operationKey: INITIAL_ANALYSIS_RUNNER_OPERATION,
      recordProjectId: PROJECT_ID,
      projectContext,
      analystUserId: ANALYST_A,
    },
  ]) {
    const { initialAnalysis, runnerAuthorization, runnerDelegation } = fixture();
    runnerAuthorization.allowed = allowed;

    assert.deepEqual(await initialAnalysis.start(startInput(RUNNER_A)), {
      outcome: "DENIED",
    });
    assert.equal(runnerDelegation.calls.length, 0);
  }
});

test("rejects a missing or mismatched binding without delegation", async () => {
  for (const binding of [
    undefined,
    {
      ...(new AnalysisBindingStub().binding as Record<string, unknown>),
      repositoryId: "repository-b",
    },
    {
      ...(new AnalysisBindingStub().binding as Record<string, unknown>),
      taskId: parseTaskId("task-b"),
    },
    {
      ...(new AnalysisBindingStub().binding as Record<string, unknown>),
      status: INITIAL_ANALYSIS_BINDING_CLAIMED_STATUS,
    },
  ]) {
    const { initialAnalysis, analysisBinding, runnerDelegation } = fixture();
    analysisBinding.binding = binding;

    assert.deepEqual(await initialAnalysis.start(startInput(RUNNER_A)), {
      outcome: "DENIED",
    });
    assert.equal(runnerDelegation.calls.length, 0);
  }
});

test("revokes the active binding when delegation fails", async () => {
  const { initialAnalysis, runnerDelegation, analysisBinding } = fixture();
  runnerDelegation.fail = true;

  assert.deepEqual(await initialAnalysis.start(startInput(RUNNER_A)), {
    outcome: "DENIED",
  });
  assert.equal(analysisBinding.invalidateCalls.length, 1);
  assert.deepEqual(analysisBinding.invalidateCalls[0], {
    projectContext,
    analysisBindingId: ANALYSIS_BINDING_ID,
  });
});

test("keeps Project Admin and read-only capability boundaries in the positive path", async () => {
  const { initialAnalysis, projectAuthorization, runnerDelegation } = fixture();

  assert.equal(projectAuthorization.calls.length, 0);
  const result = await initialAnalysis.start(startInput(RUNNER_A));

  assert.equal(result.outcome, "STARTED");
  assert.equal(projectAuthorization.calls.length, 1);
  assert.deepEqual(projectAuthorization.calls[0], {
    session: { applicationSessionId: "session-a" },
    projectId: PROJECT_ID,
    operationKey: INITIAL_ANALYSIS_PROJECT_OPERATION,
  });
  assert.equal(runnerDelegation.calls.length, 1);
  const delegation = runnerDelegation.calls[0] as Record<string, unknown>;
  assert.deepEqual(delegation.capabilities, [
    "REPOSITORY_READ",
    "MAP_DRAFT_SUBMIT",
  ]);
  assert.equal("TASK_EXECUTE" in delegation, false);
  assert.equal("BASELINE_MAP_CONFIRM" in delegation, false);
});
