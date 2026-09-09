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
} from "@/src/awop-protocol/contracts";

const RUNNER_ID = parseRunnerId("runner-secret-redaction-integration");
const SCOPE: RunnerExecutionScopeInput = {
  projectId: "project-secret-redaction-integration",
  repositoryId: "repository-secret-redaction-integration",
  taskId: "task-secret-redaction-integration",
  executionId: "execution-secret-redaction-integration",
  record: { projectId: "project-secret-redaction-integration" },
};

const PEM_PAYLOAD = [
  "QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVo=",
  "YWJjZGVmZ2hpamtsbW5vcHFyc3R1dnd4eXo=",
].join("\n");
const PEM_BLOCK = [
  "-----BEGIN EC PRIVATE KEY-----",
  PEM_PAYLOAD,
  "-----END EC PRIVATE KEY-----",
].join("\n");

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

test("redacts a complete multiline PEM block in body and metadata before Queue rescan", async () => {
  const queue = createQueue();
  const c0 = new ArtifactSecretScannerBoundary({
    queue: queue satisfies ArtifactSecretScannerQueue,
  });
  const boundary = new ArtifactSecretRedactionBoundary({ scanner: c0 });
  const body = `before\n${PEM_BLOCK}\nafter`;
  const metadata = JSON.stringify({ kind: "LOG_EXCERPT", excerpt: body });
  const preview = boundary.createPreview({
    quarantineId: "quarantine-secret-redaction-integration-pem",
    artifactId: parseArtifactId("artifact-secret-redaction-integration-pem"),
    status: "DETECTED",
    reason: "SECRET_DETECTED",
    body: new TextEncoder().encode(body),
    metadata,
    findings: [
      { format: "PEM_PRIVATE_KEY", location: "body" },
      { format: "PEM_PRIVATE_KEY", location: "metadata" },
    ],
    failureCode: undefined,
  });
  const previewBody = new TextDecoder().decode(preview.body);
  const previewContent =
    typeof preview.content === "string"
      ? preview.content
      : new TextDecoder().decode(preview.content);

  for (const value of [previewBody, previewContent, preview.metadata ?? ""]) {
    assert.doesNotMatch(value, /-----BEGIN|-----END|QUJDREVGR0hJSktM/u);
  }

  const rescanned = await boundary.rescan(SCOPE, preview);
  assert.equal(rescanned.scanStatus, "PASSED");
  assert.equal(rescanned.sendable, true);
  assert.ok(rescanned.sendableArtifact);
  const sentBody = new TextDecoder().decode(rescanned.sendableArtifact.body);
  for (const value of [
    sentBody,
    rescanned.sendableArtifact.metadata ?? "",
  ]) {
    assert.doesNotMatch(value, /-----BEGIN|-----END|QUJDREVGR0hJSktM/u);
  }
  queue.close();
});

test("rejects malformed PEM blocks before they can enter the Scanner Queue", () => {
  const malformedBodies = [
    `-----BEGIN EC PRIVATE KEY-----\n${PEM_PAYLOAD}`,
    [
      "-----BEGIN EC PRIVATE KEY-----",
      PEM_PAYLOAD,
      "-----END RSA PRIVATE KEY-----",
    ].join("\n"),
    [
      PEM_BLOCK,
      "-----BEGIN RSA PRIVATE KEY-----",
      PEM_PAYLOAD,
    ].join("\n"),
  ];

  for (const body of malformedBodies) {
    const queue = createQueue();
    const c0 = new ArtifactSecretScannerBoundary({
      queue: queue satisfies ArtifactSecretScannerQueue,
    });
    const boundary = new ArtifactSecretRedactionBoundary({ scanner: c0 });
    assert.throws(
      () =>
        boundary.createPreview({
          quarantineId: "quarantine-secret-redaction-integration-invalid-pem",
          artifactId: parseArtifactId(
            "artifact-secret-redaction-integration-invalid-pem",
          ),
          status: "DETECTED",
          reason: "SECRET_DETECTED",
          body: new TextEncoder().encode(body),
          metadata: undefined,
          findings: [{ format: "PEM_PRIVATE_KEY", location: "body" }],
          failureCode: undefined,
        }),
      (error: unknown) =>
        error instanceof Error &&
        error.message === "The quarantined Artifact cannot be safely redacted." &&
        !error.message.includes("QUJDREVGR0hJSktM") &&
        !error.message.includes("-----BEGIN") &&
        !error.message.includes("-----END"),
    );
    assert.equal(queue.activeSecretScannerCount, 0);
    queue.close();
  }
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
