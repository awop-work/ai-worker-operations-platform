import assert from "node:assert/strict";
import test from "node:test";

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

const RUNNER_ID = parseRunnerId("runner-automatic-snapshot-unit");
const PROJECT_ID = "project-automatic-snapshot-unit";
const REPOSITORY_ID = "repository-automatic-snapshot-unit";
const TASK_ID = "task-automatic-snapshot-unit";
const ARTIFACT_ID = "artifact-automatic-snapshot-unit";

type UnitCredentialInspection = Readonly<{
  status: "AVAILABLE";
  runnerId: RunnerId;
  reauthenticationRequired: false;
}>;

type UnitCredentialAuthorization = UnitCredentialInspection &
  Readonly<{
    accepted: true;
  }>;

type UnitProjectScopeRequest = Readonly<{
  projectId: string;
  operationKey: string;
}>;

type UnitProjectScopeAuthorization = Readonly<{
  outcome: "ALLOWED";
  recordProjectId: string;
  operationKey: string;
  restoreGeneration: number;
}>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isUnitProjectScopeRequest(
  value: unknown,
): value is UnitProjectScopeRequest {
  return (
    isRecord(value) &&
    typeof value.projectId === "string" &&
    typeof value.operationKey === "string"
  );
}

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((promiseResolve) => {
    resolve = promiseResolve;
  });
  return { promise, resolve };
}

class UnitCredentialGate implements RunnerTransportCredentialGate {
  constructor(readonly runnerId: RunnerId) {}

  async inspect(): Promise<UnitCredentialInspection> {
    return this.decision();
  }

  async authorizeOperation(
    operation: unknown,
  ): Promise<UnitCredentialAuthorization> {
    assert.equal(operation, "ARTIFACT");
    return { ...this.decision(), accepted: true };
  }

  private decision(): UnitCredentialInspection {
    return {
      status: "AVAILABLE",
      runnerId: this.runnerId,
      reauthenticationRequired: false,
    };
  }
}

class UnitProjectScope
  implements RunnerTransportProjectScopeAuthorizationPort
{
  async authorize(value: unknown): Promise<UnitProjectScopeAuthorization> {
    assert.ok(isUnitProjectScopeRequest(value));
    return {
      outcome: "ALLOWED",
      recordProjectId: value.projectId,
      operationKey: value.operationKey,
      restoreGeneration: 0,
    };
  }
}

class UnitChannel implements RunnerTransportChannel {
  readonly sent: ArtifactWireFrame[] = [];

  send(message: unknown): void {
    assert.ok(isArtifactWireFrame(message));
    this.sent.push(message);
  }

  close(): void {}
}

class UnitConnector implements RunnerTransportConnector {
  readonly channel = new UnitChannel();

  async connect(
    _input: RunnerTransportConnectRequest,
  ): Promise<RunnerTransportConnectResponse> {
    void _input;
    return {
      channel: this.channel,
      schemaVersion: 1,
      principal: Symbol("automatic-snapshot-unit-principal"),
    };
  }
}

type ArtifactCompositionInput = {
  artifactId: string;
  body: Uint8Array;
  metadata?: unknown;
};

function isArtifactCompositionInput(
  value: unknown,
): value is ArtifactCompositionInput {
  return (
    isRecord(value) &&
    typeof value.artifactId === "string" &&
    value.body instanceof Uint8Array
  );
}

type ArtifactWireFrame = {
  envelope: {
    payloadDigest: string;
    payload: {
      body: Uint8Array;
      metadata: unknown;
    };
  };
};

function isArtifactWireFrame(value: unknown): value is ArtifactWireFrame {
  if (!isRecord(value) || !isRecord(value.envelope)) return false;
  const envelope = value.envelope;
  if (typeof envelope.payloadDigest !== "string") return false;
  if (!isRecord(envelope.payload)) return false;
  return (
    envelope.payload.body instanceof Uint8Array &&
    Object.hasOwn(envelope.payload, "metadata")
  );
}

class BarrierComposition {
  readonly started = deferred<void>();
  readonly inputs: ArtifactCompositionInput[] = [];
  calls = 0;

  constructor(
    private readonly barrier: Promise<void>,
    private readonly blocked = false,
  ) {}

  async sendArtifact(
    _scope: unknown,
    input: unknown,
    send: (value: unknown) => unknown | PromiseLike<unknown>,
  ): Promise<unknown> {
    this.calls += 1;
    assert.ok(isArtifactCompositionInput(input));
    this.inputs.push(input);
    this.started.resolve();
    if (this.blocked) {
      return {
        status: "BLOCKED",
        sent: false,
        requiredArtifactComplete: false,
        completionAllowed: false,
      };
    }

    await this.barrier;
    await send({
      artifactId: input.artifactId,
      body: new Uint8Array(input.body),
      metadata:
        typeof input.metadata === "string"
          ? input.metadata
          : JSON.stringify(input.metadata),
      scanStatus: "PASSED",
    });
    return {
      status: "SENT",
      sent: true,
      requiredArtifactComplete: true,
      completionAllowed: true,
    };
  }
}

async function createSession(composition: BarrierComposition) {
  const credential = new UnitCredentialGate(RUNNER_ID);
  const connector = new UnitConnector();
  const session = new RunnerTransportSession({
    controlServerOrigin: "https://automatic-snapshot.unit.test",
    protocol: "wss",
    restoreGeneration: 0,
    credentialLifecycle: credential,
    projectScopeAuthorization: new UnitProjectScope(),
    connector,
    artifactSecretComposition: composition,
    createSessionId: () => "session-automatic-snapshot-unit",
  });
  await session.connect();
  return { session, channel: connector.channel };
}

async function artifactMessage(
  body: Uint8Array,
  metadata: unknown,
  payloadDigest?: string,
): Promise<{
  sessionId: string;
  kind: "artifact";
  envelope: ReturnType<typeof createEnvelope<{
    body: Uint8Array;
    metadata: unknown;
  }>>;
  scope: {
    projectId: string;
    repositoryId: string;
    operationKey: string;
    record: { projectId: string; taskId: string };
  };
}> {
  const payload = { body, metadata };
  const digest = payloadDigest ?? (await computePayloadDigest(payload));
  const envelope = createEnvelope({
    operationId: "operation-automatic-snapshot-unit",
    payloadDigest: digest,
    restoreGeneration: 0,
    runnerId: RUNNER_ID,
    projectId: PROJECT_ID,
    taskId: TASK_ID,
    artifactId: ARTIFACT_ID,
    payload,
  });
  return {
    sessionId: "session-automatic-snapshot-unit",
    kind: "artifact",
    envelope,
    scope: {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      operationKey: "TASK_EXECUTE",
      record: { projectId: PROJECT_ID, taskId: TASK_ID },
    },
  };
}

test("automatic send uses one deep snapshot for scan input, wire payload, and digest", async () => {
  const scanBarrier = deferred<void>();
  const composition = new BarrierComposition(scanBarrier.promise);
  const environment = await createSession(composition);
  const body = new TextEncoder().encode("body before mutation");
  const metadata = {
    artifactKind: "LOG_EXCERPT",
    details: { selected: true },
  };
  const message = await artifactMessage(body, metadata);

  const send = environment.session.sendArtifact(message);
  await composition.started.promise;
  body[0] = new TextEncoder().encode("X")[0] ?? 0;
  metadata.details.selected = false;
  scanBarrier.resolve();
  await send;

  assert.equal(composition.calls, 1);
  const scanned = composition.inputs[0];
  assert.ok(scanned);
  assert.equal(new TextDecoder().decode(scanned.body), "body before mutation");
  assert.deepEqual(scanned.metadata, {
    artifactKind: "LOG_EXCERPT",
    details: { selected: true },
  });

  assert.equal(environment.channel.sent.length, 1);
  const frame = environment.channel.sent[0];
  assert.ok(frame);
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
});

test("payload digest mismatch is fail-closed before the composition or channel", async () => {
  const composition = new BarrierComposition(Promise.resolve());
  const environment = await createSession(composition);
  const message = await artifactMessage(
    new TextEncoder().encode("safe body"),
    { artifactKind: "LOG_EXCERPT" },
    `sha256:${"0".repeat(64)}`,
  );

  await assert.rejects(
    () => environment.session.sendArtifact(message),
    (error: unknown) =>
      error instanceof RunnerTransportError && error.code === "INVALID_ENVELOPE",
  );
  assert.equal(composition.calls, 0);
  assert.equal(environment.channel.sent.length, 0);
});

test("an unsupported snapshot value is fail-closed before the composition or channel", async () => {
  const composition = new BarrierComposition(Promise.resolve());
  const environment = await createSession(composition);
  const message = await artifactMessage(
    new TextEncoder().encode("safe body"),
    {
      artifactKind: "LOG_EXCERPT",
      unsupported: () => "not sent",
    },
  );

  await assert.rejects(
    () => environment.session.sendArtifact(message),
    (error: unknown) =>
      error instanceof RunnerTransportError &&
      error.code === "ARTIFACT_SECRET_SCAN_REQUIRED",
  );
  assert.equal(composition.calls, 0);
  assert.equal(environment.channel.sent.length, 0);
});

test("a blocked scanner result never reaches the channel", async () => {
  const composition = new BarrierComposition(Promise.resolve(), true);
  const environment = await createSession(composition);
  const message = await artifactMessage(
    new TextEncoder().encode("safe body"),
    { artifactKind: "LOG_EXCERPT" },
  );

  await assert.rejects(
    () => environment.session.sendArtifact(message),
    (error: unknown) =>
      error instanceof RunnerTransportError &&
      error.code === "ARTIFACT_SECRET_SCAN_REQUIRED",
  );
  assert.equal(composition.calls, 1);
  assert.equal(environment.channel.sent.length, 0);
});
