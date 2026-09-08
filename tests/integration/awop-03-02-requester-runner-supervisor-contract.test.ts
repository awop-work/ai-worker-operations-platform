import assert from "node:assert/strict";
import test from "node:test";

import {
  createProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  createRequesterRunnerSupervisorResult,
  type RequesterRunnerSupervisorResult,
} from "@/src/control-server/request/supervisor/requester-runner-supervisor-contract.js";
import {
  MockRequesterRunnerSupervisor,
  RequesterRunnerSupervisor,
  type RequesterRunnerSupervisorAuthorizationInput,
  type RequesterRunnerSupervisorAuthorizationSnapshot,
} from "@/src/control-server/request/supervisor/requester-runner-supervisor.js";
import { computePayloadDigest } from "@/src/shared/operation-identity.js";

const PROJECT_ID = "project-awop-03-02-integration";
const REQUEST_ID = "request-awop-03-02-integration";
const OWNER_ID = "user-awop-03-02-integration";
const RUNNER_ID = "runner-awop-03-02-integration";
const CONTRACT_VERSION_ID = "contract-version-awop-03-02-integration";

function state(
  status: "AVAILABLE" | "OFFLINE" = "AVAILABLE",
  bindingStatus: "ACTIVE" | "REVOKED" = "ACTIVE",
): RequesterRunnerSupervisorAuthorizationSnapshot {
  return {
    request: {
      projectId: PROJECT_ID,
      requestId: REQUEST_ID,
      requesterUserId: OWNER_ID,
    },
    runner: {
      runnerId: RUNNER_ID,
      ownerUserId: OWNER_ID,
      status,
    },
    projectBinding: {
      projectId: PROJECT_ID,
      runnerId: RUNNER_ID,
      status: bindingStatus,
    },
    currentRestoreGeneration: 0,
  };
}

class IntegrationAuthorization {
  constructor(private readonly snapshot: RequesterRunnerSupervisorAuthorizationSnapshot) {}

  inspect(
    input: RequesterRunnerSupervisorAuthorizationInput,
  ): RequesterRunnerSupervisorAuthorizationSnapshot {
    assert.equal(input.projectId, PROJECT_ID);
    assert.equal(input.requesterUserId, OWNER_ID);
    assert.equal(input.runnerId, RUNNER_ID);
    return this.snapshot;
  }
}

function dispatchInput(projectContext: ProjectContext) {
  return {
    projectContext,
    projectId: PROJECT_ID,
    requestId: REQUEST_ID,
    requesterUserId: OWNER_ID,
    runnerId: RUNNER_ID,
    contractVersionId: CONTRACT_VERSION_ID,
    commandKind: "DRAFT" as const,
    restoreGeneration: 0,
  };
}

async function makeDraftResult(
  command: NonNullable<Awaited<ReturnType<RequesterRunnerSupervisor["issueCommand"]>>>,
): Promise<RequesterRunnerSupervisorResult> {
  const payload = {
    projectId: command.payload.projectId,
    requestId: command.payload.requestId,
    requesterUserId: command.payload.requesterUserId,
    runnerId: command.payload.runnerId,
    contractVersionId: command.payload.contractVersionId,
    resultKind: "DRAFT_PROPOSAL" as const,
    proposal: { draftId: "draft-awop-03-02-integration" },
  };
  return createRequesterRunnerSupervisorResult({
    operationId: command.operationId,
    resultId: "result-awop-03-02-integration",
    payloadDigest: await computePayloadDigest(payload),
    restoreGeneration: command.restoreGeneration,
    ...payload,
  });
}

test("integrates the server authorization snapshot, typed command, and Runner Result", async () => {
  const projectContext = createProjectContext(PROJECT_ID);
  const sender = new MockRequesterRunnerSupervisor();
  const supervisor = new RequesterRunnerSupervisor({
    authorization: new IntegrationAuthorization(state()),
    sender,
    operationIdFactory: () => "operation-awop-03-02-integration",
    commandIdFactory: () => "command-awop-03-02-integration",
  });

  const dispatched = await supervisor.dispatch(dispatchInput(projectContext));
  assert.equal(dispatched.outcome, "ISSUED");
  if (dispatched.outcome !== "ISSUED") return;
  assert.equal(sender.receivedCommands.length, 1);

  const accepted = await supervisor.acceptResult(
    await makeDraftResult(dispatched.command),
  );
  assert.equal(accepted.outcome, "ACCEPTED");
  if (accepted.outcome !== "ACCEPTED") return;
  assert.equal(accepted.result.payload.resultKind, "DRAFT_PROPOSAL");
  assert.equal(accepted.result.payload.runnerId, RUNNER_ID);
});

test("keeps a selected Runner binding in WAITING when the binding is unavailable", async () => {
  const projectContext = createProjectContext(PROJECT_ID);
  const sender = new MockRequesterRunnerSupervisor();
  const supervisor = new RequesterRunnerSupervisor({
    authorization: new IntegrationAuthorization(state("AVAILABLE", "REVOKED")),
    sender,
    operationIdFactory: () => "operation-awop-03-02-binding-wait",
    resultIdFactory: () => "result-awop-03-02-binding-wait",
  });

  const dispatched = await supervisor.dispatch(dispatchInput(projectContext));
  assert.equal(dispatched.outcome, "WAITING");
  if (dispatched.outcome !== "WAITING") return;
  assert.equal(dispatched.result.payload.resultKind, "WAITING");
  if (dispatched.result.payload.resultKind !== "WAITING") return;
  assert.equal(dispatched.result.payload.reason, "PROJECT_BINDING_UNAVAILABLE");
  assert.equal(dispatched.result.payload.requiredAction, "RESTORE_PROJECT_BINDING");
  assert.equal(dispatched.result.payload.runnerId, RUNNER_ID);
  assert.equal(sender.receivedCommands.length, 0);
});
