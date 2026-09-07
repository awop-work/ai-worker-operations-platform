import assert from "node:assert/strict";
import test from "node:test";

import {
  ArtifactSecretScannerBoundary,
  type ArtifactSecretScannerQueue,
} from "@/src/local-runner/artifact-secret-scanner.js";
import { ArtifactSecretRedactionBoundary } from "@/src/local-runner/artifact-secret-redaction.js";
import {
  RunnerExecutionSlotsQueue,
  type RunnerExecutionScopeInput,
} from "@/src/local-runner/execution-slots-queue.js";
import type {
  RunnerTransportCredentialGate,
  RunnerTransportProjectScopeAuthorizationPort,
} from "@/src/local-runner/transport-session.js";
import {
  parseArtifactId,
  parseRunnerId,
  type RunnerId,
} from "@/src/shared/contracts.js";

const RUNNER_ID = parseRunnerId("runner-secret-redaction-integration");
const SCOPE: RunnerExecutionScopeInput = {
  projectId: "project-secret-redaction-integration",
  repositoryId: "repository-secret-redaction-integration",
  taskId: "task-secret-redaction-integration",
  executionId: "execution-secret-redaction-integration",
  record: { projectId: "project-secret-redaction-integration" },
};

class CredentialLifecycle implements RunnerTransportCredentialGate {
  readonly runnerId: RunnerId = RUNNER_ID;

  async inspect(): Promise<unknown> {
    return this.decision(false);
  }

  async authorizeOperation(): Promise<unknown> {
    return this.decision(true);
  }

  private decision(accepted: boolean): unknown {
    return {
      status: "AVAILABLE",
      accepted,
      runnerId: RUNNER_ID,
      renewalRequired: false,
      reauthenticationRequired: false,
    };
  }
}

class ProjectScope implements RunnerTransportProjectScopeAuthorizationPort {
  async authorize(value: unknown): Promise<unknown> {
    const request = value as { projectId: string; operationKey: string };
    return {
      outcome: "ALLOWED",
      recordProjectId: request.projectId,
      operationKey: request.operationKey,
      restoreGeneration: 0,
    };
  }
}

function createQueue(): RunnerExecutionSlotsQueue {
  return new RunnerExecutionSlotsQueue({
    credentialLifecycle: new CredentialLifecycle(),
    projectScopeAuthorization: new ProjectScope(),
    restoreGeneration: 0,
    principal: Symbol("authenticated-principal"),
    secretScannerConcurrency: 1,
  });
}

test("Preview path redacts the isolated body, then rescans the edited candidate on the Secret Scanner Queue", async () => {
  const queue = createQueue();
  const c0 = new ArtifactSecretScannerBoundary({
    queue: queue satisfies ArtifactSecretScannerQueue,
  });
  const boundary = new ArtifactSecretRedactionBoundary({ scanner: c0 });
  const source = {
    quarantineId: "quarantine-secret-redaction-integration",
    artifactId: parseArtifactId("artifact-secret-redaction-integration"),
    status: "DETECTED" as const,
    reason: "SECRET_DETECTED" as const,
    body: new TextEncoder().encode("token: " + "t".repeat(24)),
    metadata: JSON.stringify({ kind: "LOG_EXCERPT" }),
    findings: [
      {
        format: "GENERIC_CREDENTIAL_ASSIGNMENT" as const,
        location: "body" as const,
      },
    ],
    failureCode: undefined,
  };

  const preview = boundary.createPreview(source);
  assert.equal(preview.scanStatus, "UNSCANNED");
  assert.equal(preview.sendable, false);
  assert.doesNotMatch(preview.content as string, /t{24}/u);
  const edited = boundary.editCandidate(preview, {
    content: `${preview.content}\nreviewed`,
  });
  const rescanned = await boundary.rescan(SCOPE, edited);

  assert.equal(rescanned.source, "EDITED_REDACTED_CANDIDATE");
  assert.equal(rescanned.parentCandidateId, preview.candidateId);
  assert.equal(rescanned.scanStatus, "PASSED");
  assert.equal(rescanned.sendable, true);
  assert.equal(rescanned.sendableArtifact?.scanStatus, "PASSED");
  assert.equal(queue.heavyExecutionActive, false);
});

test("an edited candidate containing a Secret stays blocked and never becomes sendable", async () => {
  const queue = createQueue();
  const c0 = new ArtifactSecretScannerBoundary({
    queue: queue satisfies ArtifactSecretScannerQueue,
  });
  const boundary = new ArtifactSecretRedactionBoundary({ scanner: c0 });
  const source = {
    quarantineId: "quarantine-secret-redaction-blocked",
    artifactId: parseArtifactId("artifact-secret-redaction-blocked"),
    status: "DETECTED" as const,
    reason: "SECRET_DETECTED" as const,
    body: new TextEncoder().encode("token: " + "u".repeat(24)),
    metadata: undefined,
    findings: [
      {
        format: "GENERIC_CREDENTIAL_ASSIGNMENT" as const,
        location: "body" as const,
      },
    ],
    failureCode: undefined,
  };
  const preview = boundary.createPreview(source);
  const edited = boundary.editCandidate(preview, {
    content: "token: " + "v".repeat(24),
  });
  const rescanned = await boundary.rescan(SCOPE, edited);

  assert.equal(rescanned.scanStatus, "DETECTED");
  assert.equal(rescanned.sendable, false);
  assert.equal(rescanned.sendableArtifact, undefined);
  assert.equal(rescanned.findings[0]?.location, "body");
});
