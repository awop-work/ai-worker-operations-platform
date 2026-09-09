import assert from "node:assert/strict";
import test from "node:test";

import {
  createProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE,
  REQUESTER_RUNNER_SUPERVISOR_RESULT_DUPLICATE_CODE,
  REQUESTER_RUNNER_SUPERVISOR_RESULT_PAYLOAD_MISMATCH_CODE,
  REQUESTER_RUNNER_SUPERVISOR_RESULT_STALE_CODE,
  RequesterRunnerSupervisorContractError,
  createRequesterRunnerSupervisorResult,
  parseRequesterRunnerSupervisorCommand,
} from "@/src/control-server/request/supervisor/requester-runner-supervisor-contract.js";
import {
  MockRequesterRunnerSupervisor,
  RequesterRunnerSupervisor,
  type RequesterRunnerSupervisorAuthorizationInput,
  type RequesterRunnerSupervisorAuthorizationSnapshot,
  type RequesterRunnerSupervisorCommand,
  type RequesterRunnerSupervisorDispatchInput,
} from "@/src/control-server/request/supervisor/requester-runner-supervisor.js";
import { computePayloadDigest } from "@/src/shared/operation-identity.js";

const PROJECT_ID = "project-awop-03-02";
const REQUEST_ID = "request-awop-03-02";
const OWNER_ID = "user-awop-03-02";
const RUNNER_ID = "runner-awop-03-02";
const CONTRACT_VERSION_ID = "contract-version-awop-03-02";

type MutableAuthorizationState = {
  request: {
    projectId: unknown;
    requestId: unknown;
    requesterUserId: unknown;
  };
  runner: {
    runnerId: unknown;
    ownerUserId: unknown;
    status: unknown;
  };
  projectBinding: {
    projectId: unknown;
    runnerId: unknown;
    status: unknown;
  };
  currentRestoreGeneration: unknown;
};

function input(
  projectContext: ProjectContext,
  overrides: Readonly<Record<string, unknown>> = {},
): RequesterRunnerSupervisorDispatchInput {
  return {
    projectContext,
    projectId: PROJECT_ID,
    requestId: REQUEST_ID,
    requesterUserId: OWNER_ID,
    runnerId: RUNNER_ID,
    contractVersionId: CONTRACT_VERSION_ID,
    commandKind: "CLARIFY",
    restoreGeneration: 0,
    ...overrides,
  };
}

function authorizationState(
  overrides: Readonly<Record<string, unknown>> = {},
): MutableAuthorizationState {
  return {
    request: {
      projectId: PROJECT_ID,
      requestId: REQUEST_ID,
      requesterUserId: OWNER_ID,
    },
    runner: {
      runnerId: RUNNER_ID,
      ownerUserId: OWNER_ID,
      status: "AVAILABLE",
    },
    projectBinding: {
      projectId: PROJECT_ID,
      runnerId: RUNNER_ID,
      status: "ACTIVE",
    },
    currentRestoreGeneration: 0,
    ...overrides,
  };
}

class FakeAuthorization {
  readonly calls: RequesterRunnerSupervisorAuthorizationInput[] = [];
  state: RequesterRunnerSupervisorAuthorizationSnapshot;

  constructor(state: RequesterRunnerSupervisorAuthorizationSnapshot) {
    this.state = state;
  }

  inspect(
    request: RequesterRunnerSupervisorAuthorizationInput,
  ): RequesterRunnerSupervisorAuthorizationSnapshot {
    this.calls.push(request);
    return this.state;
  }
}

async function resultFor(
  command: RequesterRunnerSupervisorCommand,
  payloadOverrides: Readonly<Record<string, unknown>> = {},
  envelopeOverrides: Readonly<Record<string, unknown>> = {},
) {
  const payload = {
    projectId: command.payload.projectId,
    requestId: command.payload.requestId,
    requesterUserId: command.payload.requesterUserId,
    runnerId: command.payload.runnerId,
    contractVersionId: command.payload.contractVersionId,
    resultKind: "CLARIFYING_PROPOSAL" as const,
    proposal: { question: "Which repository should be changed?" },
    ...payloadOverrides,
  };
  const payloadDigest = await computePayloadDigest(payload);
  return createRequesterRunnerSupervisorResult({
    operationId: command.operationId,
    resultId: "result-awop-03-02",
    payloadDigest,
    restoreGeneration: command.restoreGeneration,
    projectId: payload.projectId,
    runnerId: payload.runnerId,
    requestId: payload.requestId,
    requesterUserId: payload.requesterUserId,
    contractVersionId: payload.contractVersionId,
    resultKind: payload.resultKind,
    proposal: payload.proposal,
    ...envelopeOverrides,
  });
}

function createSupervisor(
  state: MutableAuthorizationState,
  sender: MockRequesterRunnerSupervisor,
  options: Readonly<Record<string, unknown>> = {},
): RequesterRunnerSupervisor {
  const authorization = new FakeAuthorization(
    state as RequesterRunnerSupervisorAuthorizationSnapshot,
  );
  return new RequesterRunnerSupervisor({
    authorization,
    sender,
    operationIdFactory: () => "operation-awop-03-02",
    commandIdFactory: () => "command-awop-03-02",
    resultIdFactory: () => "waiting-result-awop-03-02",
    ...options,
  });
}

test("issues a typed command only to the selected requester-owned Runner", async () => {
  const projectContext = createProjectContext(PROJECT_ID);
  const sender = new MockRequesterRunnerSupervisor();
  const authorization = new FakeAuthorization(
    authorizationState() as RequesterRunnerSupervisorAuthorizationSnapshot,
  );
  const supervisor = new RequesterRunnerSupervisor({
    authorization,
    sender,
    operationIdFactory: () => "operation-awop-03-02",
    commandIdFactory: () => "command-awop-03-02",
  });

  const dispatched = await supervisor.dispatch(input(projectContext));

  assert.equal(dispatched.outcome, "ISSUED");
  if (dispatched.outcome !== "ISSUED") return;
  assert.equal(sender.receivedCommands.length, 1);
  assert.equal(sender.receivedCommands[0], dispatched.command);
  assert.equal(dispatched.command.projectId, PROJECT_ID);
  assert.equal(dispatched.command.runnerId, RUNNER_ID);
  assert.equal(dispatched.command.payload.requesterUserId, OWNER_ID);
  assert.equal(dispatched.command.payload.contractVersionId, CONTRACT_VERSION_ID);
  assert.equal(dispatched.command.schemaVersion, 1);
  assert.equal(dispatched.command.restoreGeneration, 0);
  assert.equal(authorization.calls.length, 1);
  assert.equal(authorization.calls[0].projectContext, projectContext);
  assert.equal("forwardedRunnerId" in dispatched.command, false);
});

test("rejects an owner mismatch before sending a command", async () => {
  const projectContext = createProjectContext(PROJECT_ID);
  const sender = new MockRequesterRunnerSupervisor();
  const supervisor = createSupervisor(
    authorizationState({
      runner: {
        runnerId: RUNNER_ID,
        ownerUserId: "another-user",
        status: "AVAILABLE",
      },
    }),
    sender,
  );

  const dispatched = await supervisor.dispatch(input(projectContext));

  assert.deepEqual(dispatched, {
    outcome: "REJECTED",
    code: REQUESTER_RUNNER_SUPERVISOR_AUTHORIZATION_DENIED_CODE,
  });
  assert.equal(sender.receivedCommands.length, 0);
});

test("returns a WAITING result for an offline Runner without selecting another Runner", async () => {
  const projectContext = createProjectContext(PROJECT_ID);
  const sender = new MockRequesterRunnerSupervisor();
  const supervisor = createSupervisor(
    authorizationState({
      runner: {
        runnerId: RUNNER_ID,
        ownerUserId: OWNER_ID,
        status: "OFFLINE",
      },
    }),
    sender,
  );

  const dispatched = await supervisor.dispatch(input(projectContext));

  assert.equal(dispatched.outcome, "WAITING");
  if (dispatched.outcome !== "WAITING") return;
  assert.equal(dispatched.result.payload.resultKind, "WAITING");
  if (dispatched.result.payload.resultKind !== "WAITING") return;
  assert.equal(dispatched.result.payload.reason, "RUNNER_OFFLINE");
  assert.equal(dispatched.result.payload.requiredAction, "RECONNECT_RUNNER");
  assert.equal(dispatched.result.payload.runnerId, RUNNER_ID);
  assert.equal("forwardedRunnerId" in dispatched.result.payload, false);
  assert.equal(sender.receivedCommands.length, 0);
});

test("accepts a new Result, replays the same identity, and rejects changed content", async () => {
  const projectContext = createProjectContext(PROJECT_ID);
  const sender = new MockRequesterRunnerSupervisor();
  const supervisor = createSupervisor(
    authorizationState(),
    sender,
    { currentRestoreGeneration: 0 },
  );
  const dispatched = await supervisor.dispatch(input(projectContext));
  assert.equal(dispatched.outcome, "ISSUED");
  if (dispatched.outcome !== "ISSUED") return;

  const result = await resultFor(dispatched.command);
  const accepted = await supervisor.acceptResult(result);
  assert.equal(accepted.outcome, "ACCEPTED");

  const replay = await supervisor.acceptResult(result);
  assert.equal(replay.outcome, "REPLAY");

  const duplicateId = await resultFor(dispatched.command, {
    proposal: { question: "Same result ID, different content" },
  });
  const duplicate = await supervisor.acceptResult(duplicateId);
  assert.deepEqual(duplicate, {
    outcome: "REJECTED",
    code: REQUESTER_RUNNER_SUPERVISOR_RESULT_DUPLICATE_CODE,
  });

  const changed = await resultFor(
    dispatched.command,
    { proposal: { question: "A different question" } },
    { resultId: "result-awop-03-02-changed" },
  );
  const mismatched = await supervisor.acceptResult(changed);
  assert.deepEqual(mismatched, {
    outcome: "REJECTED",
    code: REQUESTER_RUNNER_SUPERVISOR_RESULT_PAYLOAD_MISMATCH_CODE,
  });
});

test("rejects a Result from an old restore generation", async () => {
  const projectContext = createProjectContext(PROJECT_ID);
  const sender = new MockRequesterRunnerSupervisor();
  const supervisor = createSupervisor(
    authorizationState({ currentRestoreGeneration: 2 }),
    sender,
    { currentRestoreGeneration: 2 },
  );
  const dispatched = await supervisor.dispatch(
    input(projectContext, { restoreGeneration: 2 }),
  );
  assert.equal(dispatched.outcome, "ISSUED");
  if (dispatched.outcome !== "ISSUED") return;

  const stale = await resultFor(
    dispatched.command,
    {},
    { restoreGeneration: 1 },
  );
  const rejected = await supervisor.acceptResult(stale);

  assert.deepEqual(rejected, {
    outcome: "REJECTED",
    code: REQUESTER_RUNNER_SUPERVISOR_RESULT_STALE_CODE,
  });
});

test("does not replay an accepted Result after the restore generation advances", async () => {
  const projectContext = createProjectContext(PROJECT_ID);
  const sender = new MockRequesterRunnerSupervisor();
  let currentRestoreGeneration = 0;
  const supervisor = createSupervisor(
    authorizationState(),
    sender,
    {
      currentRestoreGeneration: () => currentRestoreGeneration,
    },
  );
  const dispatched = await supervisor.dispatch(input(projectContext));
  assert.equal(dispatched.outcome, "ISSUED");
  if (dispatched.outcome !== "ISSUED") return;

  const result = await resultFor(dispatched.command);
  const accepted = await supervisor.acceptResult(result);
  assert.equal(accepted.outcome, "ACCEPTED");

  currentRestoreGeneration = 1;
  const replay = await supervisor.acceptResult(result);

  assert.deepEqual(replay, {
    outcome: "REJECTED",
    code: REQUESTER_RUNNER_SUPERVISOR_RESULT_STALE_CODE,
  });
});

test("uses the closed payload contract and rejects an unexpected forwarding field", async () => {
  const projectContext = createProjectContext(PROJECT_ID);
  const sender = new MockRequesterRunnerSupervisor();
  const supervisor = createSupervisor(authorizationState(), sender);
  const dispatched = await supervisor.dispatch(input(projectContext));
  assert.equal(dispatched.outcome, "ISSUED");
  if (dispatched.outcome !== "ISSUED") return;

  const payload = {
    ...dispatched.command.payload,
    forwardedRunnerId: "another-runner",
  };
  const invalid = {
    ...dispatched.command,
    payload,
  };

  assert.throws(
    () => parseRequesterRunnerSupervisorCommand(invalid),
    (error: unknown) =>
      error instanceof RequesterRunnerSupervisorContractError &&
      error.code === "REQUESTER_RUNNER_SUPERVISOR_INPUT_INVALID",
  );
});
