import assert from "node:assert/strict";
import test from "node:test";

import {
  ArtifactSecretCompositionAdapter,
} from "@/src/local-runner/artifact-secret-composition.js";
import {
  ArtifactSecretScannerBoundary,
  type ArtifactSecretDetector,
} from "@/src/local-runner/artifact-secret-scanner.js";
import {
  RunnerExecutionSlotsQueue,
} from "@/src/local-runner/execution-slots-queue.js";
import {
  RunnerTransportError,
  RunnerTransportSession,
  type RunnerTransportChannel,
  type RunnerTransportConnectRequest,
  type RunnerTransportConnectResponse,
  type RunnerTransportConnector,
  type RunnerTransportCredentialGate,
  type RunnerTransportProjectScopeAuthorizationPort,
} from "@/src/local-runner/transport-session.js";
import { computePayloadDigest } from "@/src/awop-protocol/operation-identity";
import {
  createEnvelope,
  parseRunnerId,
  type RunnerId,
} from "@/src/awop-protocol/contracts";

const PROJECT_ID = "project-composition-integration";
const REPOSITORY_ID = "repository-composition-integration";
const TASK_ID = "task-composition-integration";
const EXECUTION_ID = "execution-composition-integration";

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((promiseResolve) => {
    resolve = promiseResolve;
  });
  return { promise, resolve };
}

class IntegrationCredentialGate implements RunnerTransportCredentialGate {
  constructor(readonly runnerId: RunnerId) {}

  async inspect(): Promise<unknown> {
    return this.decision(true);
  }

  async authorizeOperation(operation: unknown): Promise<unknown> {
    assert.equal(operation, "ARTIFACT");
    return this.decision(true);
  }

  private decision(accepted: boolean): unknown {
    return {
      status: "AVAILABLE",
      accepted,
      runnerId: this.runnerId,
      reauthenticationRequired: false,
    };
  }
}

class IntegrationProjectScope
  implements RunnerTransportProjectScopeAuthorizationPort
{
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

class IntegrationChannel implements RunnerTransportChannel {
  readonly sent: unknown[] = [];
  closed = false;

  async send(message: unknown): Promise<void> {
    this.sent.push(message);
  }

  close(): void {
    this.closed = true;
  }
}

class IntegrationConnector implements RunnerTransportConnector {
  readonly channel = new IntegrationChannel();

  async connect(
    _input: RunnerTransportConnectRequest,
  ): Promise<RunnerTransportConnectResponse> {
    void _input;
    return {
      channel: this.channel,
      schemaVersion: 1,
      principal: Symbol("composition-principal"),
    };
  }
}

async function artifactMessage(
  sessionId: string,
  runnerId: RunnerId,
  body: string,
): Promise<unknown> {
  const payload = {
    body: new TextEncoder().encode(body),
    metadata: { artifactKind: "LOG_EXCERPT", selected: true },
  };
  const envelope = createEnvelope({
    operationId: `operation-${body === "safe automatic body" ? "safe" : "blocked"}`,
    payloadDigest: await computePayloadDigest(payload),
    restoreGeneration: 0,
    runnerId,
    projectId: PROJECT_ID,
    taskId: TASK_ID,
    executionId: EXECUTION_ID,
    artifactId: body === "safe automatic body"
      ? "artifact-composition-integration-safe"
      : "artifact-composition-integration-blocked",
    payload,
  });
  return {
    sessionId,
    kind: "artifact",
    envelope,
    scope: {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      operationKey: "TASK_EXECUTE",
      record: {
        projectId: PROJECT_ID,
        repositoryId: REPOSITORY_ID,
        taskId: TASK_ID,
        executionId: EXECUTION_ID,
      },
    },
  };
}

async function mutableArtifactMessage(
  sessionId: string,
  runnerId: RunnerId,
): Promise<{
  message: unknown;
  body: Uint8Array;
  metadata: { artifactKind: string; details: { selected: boolean } };
}> {
  const body = new TextEncoder().encode("body before mutation");
  const metadata = {
    artifactKind: "LOG_EXCERPT",
    details: { selected: true },
  };
  const payload = { body, metadata };
  const envelope = createEnvelope({
    operationId: "operation-composition-snapshot",
    payloadDigest: await computePayloadDigest(payload),
    restoreGeneration: 0,
    runnerId,
    projectId: PROJECT_ID,
    taskId: TASK_ID,
    executionId: EXECUTION_ID,
    artifactId: "artifact-composition-snapshot",
    payload,
  });
  return {
    message: {
      sessionId,
      kind: "artifact",
      envelope,
      scope: {
        projectId: PROJECT_ID,
        repositoryId: REPOSITORY_ID,
        operationKey: "TASK_EXECUTE",
        record: {
          projectId: PROJECT_ID,
          repositoryId: REPOSITORY_ID,
          taskId: TASK_ID,
          executionId: EXECUTION_ID,
        },
      },
    },
    body,
    metadata,
  };
}

type SentArtifactFrame = {
  envelope: {
    payloadDigest: string;
    payload: {
      body: Uint8Array;
      metadata: unknown;
    };
  };
};

async function createEnvironment(
  suffix: string,
  detector: ArtifactSecretDetector,
  closeQueue = false,
): Promise<{
  session: RunnerTransportSession;
  channel: IntegrationChannel;
  queue: RunnerExecutionSlotsQueue;
  runnerId: RunnerId;
}> {
  const runnerId = parseRunnerId(`runner-composition-${suffix}`);
  const credential = new IntegrationCredentialGate(runnerId);
  const projectScope = new IntegrationProjectScope();
  const queue = new RunnerExecutionSlotsQueue({
    credentialLifecycle: credential,
    projectScopeAuthorization: projectScope,
    restoreGeneration: 0,
    principal: Symbol(`composition-principal-${suffix}`),
    secretScannerConcurrency: 1,
  });
  if (closeQueue) queue.close();
  const scanner = new ArtifactSecretScannerBoundary({ queue, detector });
  const composition = new ArtifactSecretCompositionAdapter({ scanner });
  const connector = new IntegrationConnector();
  const session = new RunnerTransportSession({
    controlServerOrigin: "https://composition.integration.test",
    protocol: "wss",
    restoreGeneration: 0,
    credentialLifecycle: credential,
    projectScopeAuthorization: projectScope,
    connector,
    artifactSecretComposition: composition,
    createSessionId: () => `session-composition-${suffix}`,
  });
  await session.connect();
  return { session, channel: connector.channel, queue, runnerId };
}

test("automatic Artifact send entry scans exact body/metadata before the channel", async () => {
  const scanned: { body: string; metadata: string | undefined }[] = [];
  const environment = await createEnvironment("safe", (input) => {
    scanned.push({
      body: new TextDecoder().decode(input.body),
      metadata: input.metadata,
    });
    return [];
  });

  await environment.session.sendArtifact(
    await artifactMessage(
      "session-composition-safe",
      environment.runnerId,
      "safe automatic body",
    ),
  );

  assert.deepEqual(scanned, [
    {
      body: "safe automatic body",
      metadata: '{"artifactKind":"LOG_EXCERPT","selected":true}',
    },
  ]);
  assert.equal(environment.channel.sent.length, 1);
  assert.equal(environment.queue.activeSecretScannerCount, 0);
  environment.queue.close();
});

test("automatic DETECTED Artifact never reaches the channel", async () => {
  const environment = await createEnvironment("detected", () => [
    { format: "BEARER_TOKEN", location: "body" },
  ]);

  await assert.rejects(
    async () =>
      environment.session.sendArtifact(
        await artifactMessage(
          "session-composition-detected",
          environment.runnerId,
          "blocked automatic body",
        ),
      ),
    (error: unknown) =>
      error instanceof RunnerTransportError &&
      error.code === "ARTIFACT_SECRET_SCAN_REQUIRED",
  );
  assert.equal(environment.channel.sent.length, 0);
  environment.queue.close();
});

test("automatic Queue failure is fail-closed at the real send entry", async () => {
  const environment = await createEnvironment(
    "queue-failure",
    () => [],
    true,
  );

  await assert.rejects(
    async () =>
      environment.session.sendArtifact(
        await artifactMessage(
          "session-composition-queue-failure",
          environment.runnerId,
          "blocked automatic body",
        ),
      ),
    (error: unknown) =>
      error instanceof RunnerTransportError &&
      error.code === "ARTIFACT_SECRET_SCAN_REQUIRED",
  );
  assert.equal(environment.channel.sent.length, 0);
});

test("automatic body mutation during the Scanner barrier cannot change the wire payload", async () => {
  const scannerStarted = deferred<void>();
  const scannerBarrier = deferred<void>();
  const scannedBodies: string[] = [];
  const environment = await createEnvironment(
    "snapshot-body",
    async (input) => {
      scannedBodies.push(new TextDecoder().decode(input.body));
      scannerStarted.resolve();
      await scannerBarrier.promise;
      return [];
    },
  );
  const fixture = await mutableArtifactMessage(
    "session-composition-snapshot-body",
    environment.runnerId,
  );

  const send = environment.session.sendArtifact(fixture.message);
  await scannerStarted.promise;
  fixture.body[0] = new TextEncoder().encode("X")[0] ?? 0;
  scannerBarrier.resolve();
  await send;

  assert.deepEqual(scannedBodies, ["body before mutation"]);
  assert.equal(environment.channel.sent.length, 1);
  const frame = environment.channel.sent[0] as SentArtifactFrame;
  assert.equal(
    new TextDecoder().decode(frame.envelope.payload.body),
    "body before mutation",
  );
  assert.deepEqual(frame.envelope.payload.metadata, {
    artifactKind: "LOG_EXCERPT",
    details: { selected: true },
  });
  assert.equal(
    await computePayloadDigest(frame.envelope.payload),
    frame.envelope.payloadDigest,
  );
  environment.queue.close();
});

test("automatic metadata mutation during the Scanner barrier cannot change inspected or wire metadata", async () => {
  const scannerStarted = deferred<void>();
  const scannerBarrier = deferred<void>();
  const scannedMetadata: string[] = [];
  const environment = await createEnvironment(
    "snapshot-metadata",
    async (input) => {
      scannedMetadata.push(input.metadata ?? "");
      scannerStarted.resolve();
      await scannerBarrier.promise;
      return [];
    },
  );
  const fixture = await mutableArtifactMessage(
    "session-composition-snapshot-metadata",
    environment.runnerId,
  );

  const send = environment.session.sendArtifact(fixture.message);
  await scannerStarted.promise;
  fixture.metadata.details.selected = false;
  scannerBarrier.resolve();
  await send;

  assert.deepEqual(scannedMetadata, [
    '{"artifactKind":"LOG_EXCERPT","details":{"selected":true}}',
  ]);
  assert.equal(environment.channel.sent.length, 1);
  const frame = environment.channel.sent[0] as SentArtifactFrame;
  assert.deepEqual(frame.envelope.payload.metadata, {
    artifactKind: "LOG_EXCERPT",
    details: { selected: true },
  });
  assert.equal(
    await computePayloadDigest(frame.envelope.payload),
    frame.envelope.payloadDigest,
  );
  environment.queue.close();
});
