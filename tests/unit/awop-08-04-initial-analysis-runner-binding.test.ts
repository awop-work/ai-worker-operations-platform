import assert from "node:assert/strict";
import test from "node:test";

import {
  createInitialAnalysis,
  INITIAL_ANALYSIS_PROJECT_OPERATION,
  INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
  INITIAL_ANALYSIS_RUNNER_OPERATION,
  type InitialAnalysisStartInput,
} from "@/src/control-server/analysis/initial-analysis.js";

const PROJECT_ID = "project-a";
const REPOSITORY_ID = "repository-a";
const RUNNER_A = "runner-a";
const RUNNER_B = "runner-b";

class ProjectAuthorizationStub {
  allowed: unknown = {
    outcome: "ALLOWED",
    projectId: PROJECT_ID,
    roleKey: "PROJECT_ADMIN",
    operationKey: INITIAL_ANALYSIS_PROJECT_OPERATION,
    projectContext: { projectId: PROJECT_ID },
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
    runnerId: RUNNER_A,
    operationKey: INITIAL_ANALYSIS_RUNNER_OPERATION,
    recordProjectId: PROJECT_ID,
    projectContext: { projectId: PROJECT_ID },
  };
  readonly calls: unknown[] = [];

  async authorize(input: unknown): Promise<unknown> {
    this.calls.push(input);
    return this.allowed;
  }
}

class RunnerDelegationStub {
  readonly calls: unknown[] = [];

  async delegate(input: unknown): Promise<void> {
    this.calls.push(input);
  }
}

function startInput(runnerId: string): InitialAnalysisStartInput {
  return {
    session: { applicationSessionId: "session-a" },
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    runnerId,
    runnerPrincipal: { opaque: true },
  };
}

function fixture(): {
  projectAuthorization: ProjectAuthorizationStub;
  runnerAuthorization: RunnerAuthorizationStub;
  runnerDelegation: RunnerDelegationStub;
  initialAnalysis: ReturnType<typeof createInitialAnalysis>;
} {
  const projectAuthorization = new ProjectAuthorizationStub();
  const runnerAuthorization = new RunnerAuthorizationStub();
  const runnerDelegation = new RunnerDelegationStub();
  return {
    projectAuthorization,
    runnerAuthorization,
    runnerDelegation,
    initialAnalysis: createInitialAnalysis({
      projectAuthorization,
      runnerAuthorization,
      runnerDelegation,
    }),
  };
}

test("delegates only to the runner returned by the server-owned authorization decision", async () => {
  const { initialAnalysis, runnerDelegation } = fixture();

  const result = await initialAnalysis.start(startInput(RUNNER_A));

  assert.deepEqual(result, {
    outcome: "STARTED",
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    runnerId: RUNNER_A,
    analysisMode: "INITIAL",
    capabilities: INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
  });
  assert.equal(runnerDelegation.calls.length, 1);
  assert.deepEqual(runnerDelegation.calls[0], {
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    runnerId: RUNNER_A,
    analysisMode: "INITIAL",
    capabilities: INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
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
      projectContext: { projectId: PROJECT_ID },
    },
    {
      outcome: "ALLOWED",
      runnerId: "runner with whitespace",
      operationKey: INITIAL_ANALYSIS_RUNNER_OPERATION,
      recordProjectId: PROJECT_ID,
      projectContext: { projectId: PROJECT_ID },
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
