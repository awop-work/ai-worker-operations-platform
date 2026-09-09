import { randomUUID } from "node:crypto";

import {
  parseServerIssuedRunnerBinding,
  type RunnerCredentialBinding,
} from "./credential-contract.js";
import type {
  CredentialAuthorityDecision,
  CredentialAuthorityInput,
  CredentialAuthorityReplacementInput,
  CredentialAuthorityRevocationFinalizeInput,
  CredentialAuthorityRotationTerminalInput,
  CredentialLifecycleAuthority,
  CredentialRotationPhase,
} from "./credential-lifecycle.js";
import {
  RunnerTransportError,
} from "./transport-session-contract.js";
import type {
  RunnerTransportAuthorityAdapterOptions,
  RunnerTransportAuthorityClient,
  RunnerTransportAuthorityOperation,
  RunnerTransportAuthorityRequest,
  RunnerTransportProtocol,
} from "./transport-session-contract.js";
import {
  InMemoryRunnerTransportRotationStore,
} from "./transport-session-rotation-store.js";
import type {
  RunnerTransportRotationRecord,
  RunnerTransportRotationStatus,
  RunnerTransportRotationStore,
} from "./transport-session-rotation-store.js";
import {
  parseRestoreGeneration,
  parseRunnerId,
  type RestoreGeneration,
  type RunnerId,
} from "@/src/awop-protocol/contracts";
import {
  hasOnlyKeys,
  hasOwnDataProperty,
  isPlainRecord,
  isSafeOpaqueString,
  parseOrigin,
  parseProtocol,
  readOwnValue,
  type InputRecord,
} from "./transport-session-protocol.js";

const AUTHORITY_STATUS_SET = new Set<string>([
  "CURRENT",
  "REVOKED",
  "RUNNER_DELETED",
  "PROJECT_PERMISSION_LOST",
  "GENERATION_MISMATCH",
]);
const ROTATION_PHASE_SET = new Set<string>([
  "PREPARED",
  "PENDING_FINALIZE",
]);
const ROTATION_STATUS_SET = new Set<string>([
  "ACTIVE",
  "FINALIZED",
  "ABORTED",
  "RESOLVED",
]);

function authorityUnavailable(): RunnerTransportError {
  return new RunnerTransportError("CREDENTIAL_UNAVAILABLE");
}

function invalidAuthorityInput(): never {
  throw new RunnerTransportError("INVALID_TRANSPORT_INPUT", "message");
}

function parseAuthorityBinding(value: unknown): RunnerCredentialBinding {
  if (!isPlainRecord(value)) {
    throw new RunnerTransportError("AUTHENTICATION_REJECTED");
  }

  const runnerId = readOwnValue(value, "runnerId");
  const ownerUserId = readOwnValue(value, "ownerUserId");
  const canonicalOrigin = readOwnValue(
    value,
    "canonicalControlServerOrigin",
  );
  const controlServerOrigin = readOwnValue(value, "controlServerOrigin");
  try {
    return parseServerIssuedRunnerBinding({
      status: "registered",
      runnerId,
      ownerUserId,
      controlServerOrigin:
        canonicalOrigin === undefined ? controlServerOrigin : canonicalOrigin,
    });
  } catch {
    throw new RunnerTransportError("AUTHENTICATION_REJECTED");
  }
}

function bindingsMatch(
  left: RunnerCredentialBinding,
  right: RunnerCredentialBinding,
): boolean {
  return (
    left.runnerId === right.runnerId &&
    left.ownerUserId === right.ownerUserId &&
    left.canonicalControlServerOrigin === right.canonicalControlServerOrigin
  );
}

function parseAuthorityInputRecord(
  value: unknown,
  fields: readonly string[],
): InputRecord {
  if (
    !isPlainRecord(value) ||
    !hasOnlyKeys(value, fields) ||
    fields.some((field) => !hasOwnDataProperty(value, field))
  ) {
    return invalidAuthorityInput();
  }
  return value;
}

function parseTransientCredential(
  value: unknown,
  required: boolean,
): string | undefined {
  if (value === undefined && !required) return undefined;
  if (typeof value !== "string" || value.length === 0) {
    return invalidAuthorityInput();
  }
  return value;
}

function parseAuthorityGeneration(value: unknown): RestoreGeneration {
  try {
    return parseRestoreGeneration(value);
  } catch {
    return invalidAuthorityInput();
  }
}

function parseInspectAuthorityInput(value: unknown): CredentialAuthorityInput {
  const record = parseAuthorityInputRecord(value, [
    "binding",
    "credential",
    "restoreGeneration",
  ]);
  return {
    binding: parseAuthorityBinding(readOwnValue(record, "binding")),
    credential: parseTransientCredential(
      readOwnValue(record, "credential"),
      false,
    ),
    restoreGeneration: parseAuthorityGeneration(
      readOwnValue(record, "restoreGeneration"),
    ),
  };
}

function parseReplacementAuthorityInput(
  value: unknown,
): CredentialAuthorityReplacementInput {
  const record = parseAuthorityInputRecord(value, [
    "binding",
    "currentCredential",
    "replacementCredential",
    "restoreGeneration",
  ]);
  return {
    binding: parseAuthorityBinding(readOwnValue(record, "binding")),
    currentCredential: parseTransientCredential(
      readOwnValue(record, "currentCredential"),
      false,
    ),
    replacementCredential: parseTransientCredential(
      readOwnValue(record, "replacementCredential"),
      true,
    ) as string,
    restoreGeneration: parseAuthorityGeneration(
      readOwnValue(record, "restoreGeneration"),
    ),
  };
}

function parseFinalizeAuthorityInput(
  value: unknown,
): CredentialAuthorityRevocationFinalizeInput {
  const record = parseAuthorityInputRecord(value, [
    "binding",
    "rotationHandle",
    "currentCredential",
    "restoreGeneration",
  ]);
  return {
    binding: parseAuthorityBinding(readOwnValue(record, "binding")),
    rotationHandle: parseRotationHandle(
      readOwnValue(record, "rotationHandle"),
    ),
    currentCredential: parseTransientCredential(
      readOwnValue(record, "currentCredential"),
      true,
    ) as string,
    restoreGeneration: parseAuthorityGeneration(
      readOwnValue(record, "restoreGeneration"),
    ),
  };
}

function parseTerminalAuthorityInput(
  value: unknown,
): CredentialAuthorityRotationTerminalInput {
  const record = parseAuthorityInputRecord(value, [
    "binding",
    "rotationHandle",
    "restoreGeneration",
  ]);
  return {
    binding: parseAuthorityBinding(readOwnValue(record, "binding")),
    rotationHandle: parseRotationHandle(
      readOwnValue(record, "rotationHandle"),
    ),
    restoreGeneration: parseAuthorityGeneration(
      readOwnValue(record, "restoreGeneration"),
    ),
  };
}

function parseRotationHandle(value: unknown): string {
  if (!isSafeOpaqueString(value)) return invalidAuthorityInput();
  return value;
}

function parseAuthorityDecision(
  value: unknown,
  operation: RunnerTransportAuthorityOperation,
  credentials: readonly (string | undefined)[],
): CredentialAuthorityDecision {
  if (!isPlainRecord(value)) throw authorityUnavailable();
  const fields = ["status", "metadata", "rotationHandle", "phase"];
  if (!hasOnlyKeys(value, fields) || !hasOwnDataProperty(value, "status")) {
    throw authorityUnavailable();
  }

  const status = readOwnValue(value, "status");
  if (typeof status !== "string" || !AUTHORITY_STATUS_SET.has(status)) {
    throw authorityUnavailable();
  }

  const rawHandle = readOwnValue(value, "rotationHandle");
  const rawPhase = readOwnValue(value, "phase");
  const hasHandle = hasOwnDataProperty(value, "rotationHandle");
  const hasPhase = hasOwnDataProperty(value, "phase");
  if (hasHandle !== hasPhase) throw authorityUnavailable();

  let rotationHandle: string | undefined;
  let phase: CredentialRotationPhase | undefined;
  if (hasHandle) {
    try {
      rotationHandle = parseRotationHandle(rawHandle);
    } catch {
      throw authorityUnavailable();
    }
    if (typeof rawPhase !== "string" || !ROTATION_PHASE_SET.has(rawPhase)) {
      throw authorityUnavailable();
    }
    phase = rawPhase as CredentialRotationPhase;
    if (credentials.some((credential) => credential === rotationHandle)) {
      throw authorityUnavailable();
    }
  }

  const hasMetadata = hasOwnDataProperty(value, "metadata");
  const metadata = hasMetadata ? readOwnValue(value, "metadata") : undefined;
  if (
    status === "CURRENT" &&
    (operation === "verifyReplacement" ||
      credentials.some((credential) => credential !== undefined)) &&
    metadata === undefined
  ) {
    throw authorityUnavailable();
  }
  if (
    operation === "verifyReplacement" &&
    status === "CURRENT" &&
    rotationHandle === undefined
  ) {
    throw authorityUnavailable();
  }

  return Object.freeze({
    status: status as CredentialAuthorityDecision["status"],
    ...(hasMetadata ? { metadata } : {}),
    ...(rotationHandle === undefined ? {} : { rotationHandle, phase }),
  });
}

function parseRotationRecord(value: unknown): RunnerTransportRotationRecord {
  if (!isPlainRecord(value)) throw authorityUnavailable();
  const fields = [
    "runnerId",
    "controlServerOrigin",
    "rotationHandle",
    "phase",
    "restoreGeneration",
    "status",
    "verifyRequestId",
    "finalizeRequestId",
    "abortRequestId",
    "resolveRequestId",
  ];
  if (
    !hasOnlyKeys(value, fields) ||
    fields.some((field) => !hasOwnDataProperty(value, field))
  ) {
    throw authorityUnavailable();
  }

  let runnerId: RunnerId;
  try {
    runnerId = parseRunnerId(readOwnValue(value, "runnerId"));
  } catch {
    throw authorityUnavailable();
  }
  const controlServerOrigin = readOwnValue(value, "controlServerOrigin");
  const rotationHandle = readOwnValue(value, "rotationHandle");
  const phase = readOwnValue(value, "phase");
  const status = readOwnValue(value, "status");
  if (
    typeof controlServerOrigin !== "string" ||
    typeof rotationHandle !== "string" ||
    !isSafeOpaqueString(rotationHandle) ||
    typeof phase !== "string" ||
    !ROTATION_PHASE_SET.has(phase) ||
    typeof status !== "string" ||
    !ROTATION_STATUS_SET.has(status)
  ) {
    throw authorityUnavailable();
  }
  let canonicalOrigin: string;
  let restoreGeneration: RestoreGeneration;
  try {
    canonicalOrigin = parseOrigin(controlServerOrigin);
    restoreGeneration = parseRestoreGeneration(
      readOwnValue(value, "restoreGeneration"),
    );
  } catch {
    throw authorityUnavailable();
  }

  const replayIds: Record<string, string> = {};
  for (const field of [
    "verifyRequestId",
    "finalizeRequestId",
    "abortRequestId",
    "resolveRequestId",
  ]) {
    const requestId = readOwnValue(value, field);
    if (!isSafeOpaqueString(requestId, 256)) throw authorityUnavailable();
    replayIds[field] = requestId;
  }

  return Object.freeze({
    runnerId,
    controlServerOrigin: canonicalOrigin,
    rotationHandle,
    phase: phase as CredentialRotationPhase,
    restoreGeneration,
    status: status as RunnerTransportRotationStatus,
    verifyRequestId: replayIds.verifyRequestId as string,
    finalizeRequestId: replayIds.finalizeRequestId as string,
    abortRequestId: replayIds.abortRequestId as string,
    resolveRequestId: replayIds.resolveRequestId as string,
  });
}

function parseAuthorityDeadline(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value <= 0
  ) {
    throw new RunnerTransportError("INVALID_TRANSPORT_INPUT");
  }
  return value;
}

function isAuthorityClient(
  value: unknown,
): value is RunnerTransportAuthorityClient {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "request") === "function";
  } catch {
    return false;
  }
}

function isRotationStore(
  value: unknown,
): value is RunnerTransportRotationStore {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return (
      typeof Reflect.get(value, "readActive") === "function" &&
      typeof Reflect.get(value, "read") === "function" &&
      typeof Reflect.get(value, "write") === "function"
    );
  } catch {
    return false;
  }
}

function parseAuthorityMutationResult(value: unknown): boolean {
  if (value === true || value === false) return value;
  throw authorityUnavailable();
}

type ParsedAuthorityRotation = Readonly<{
  rotationHandle: string;
  phase: CredentialRotationPhase;
}>;

function readDecisionRotation(
  decision: CredentialAuthorityDecision,
): ParsedAuthorityRotation | undefined {
  if (decision.rotationHandle === undefined && decision.phase === undefined) {
    return undefined;
  }
  if (
    typeof decision.rotationHandle !== "string" ||
    (decision.phase !== "PREPARED" && decision.phase !== "PENDING_FINALIZE")
  ) {
    throw authorityUnavailable();
  }
  return {
    rotationHandle: decision.rotationHandle,
    phase: decision.phase,
  };
}

/**
 * Adapter from the D2 CredentialLifecycleAuthority Port to the authenticated
 * Runner transport. The injected client is the only concrete wire boundary;
 * every call is async and bounded, while the journal retains only the
 * non-secret transaction identity needed for replay.
 */
export class RunnerTransportAuthorityAdapter
  implements CredentialLifecycleAuthority
{
  readonly #controlServerOrigin: string;
  readonly #protocol: RunnerTransportProtocol;
  readonly #binding: RunnerCredentialBinding;
  readonly #client: RunnerTransportAuthorityClient;
  readonly #networkDeadlineMs: number;
  readonly #rotationStore: RunnerTransportRotationStore;
  readonly #verifyFlights = new Map<
    RunnerId,
    Promise<CredentialAuthorityDecision>
  >();
  #operationTail: Promise<void> = Promise.resolve();

  constructor(options: RunnerTransportAuthorityAdapterOptions) {
    if (!isPlainRecord(options)) {
      throw new RunnerTransportError("INVALID_TRANSPORT_INPUT");
    }

    this.#controlServerOrigin = parseOrigin(
      readOwnValue(options, "controlServerOrigin"),
    );
    this.#protocol = parseProtocol(readOwnValue(options, "protocol"));

    const binding = parseAuthorityBinding(readOwnValue(options, "binding"));
    if (binding.canonicalControlServerOrigin !== this.#controlServerOrigin) {
      throw new RunnerTransportError("AUTHENTICATION_REJECTED");
    }
    this.#binding = Object.freeze({ ...binding });

    const client =
      readOwnValue(options, "client") ??
      readOwnValue(options, "authorityClient");
    if (!isAuthorityClient(client)) {
      throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
    }
    this.#client = client;

    const deadline =
      readOwnValue(options, "networkDeadlineMs") ??
      readOwnValue(options, "authorityDeadlineMs") ??
      readOwnValue(options, "timeoutMs");
    this.#networkDeadlineMs = parseAuthorityDeadline(deadline);

    const rotationStore =
      readOwnValue(options, "rotationStore") ??
      readOwnValue(options, "rotationJournal");
    if (rotationStore === undefined) {
      this.#rotationStore = new InMemoryRunnerTransportRotationStore();
    } else if (isRotationStore(rotationStore)) {
      this.#rotationStore = rotationStore;
    } else {
      throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
    }
  }

  get runnerId(): RunnerId {
    return this.#binding.runnerId;
  }

  /** The journal projection is intentionally non-secret. */
  get activeRotation(): RunnerTransportRotationRecord | undefined {
    return this.readActiveRotation();
  }

  private runExclusive<T>(operation: () => Promise<T>): Promise<T> {
    const previous = this.#operationTail;

    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.#operationTail = previous.then(() => next);

    return previous
      .then(operation)
      .finally(() => {
        release();
      });
  }

  private nextRequestId(): string {
    let requestId: string;
    try {
      requestId = randomUUID();
    } catch {
      throw authorityUnavailable();
    }
    if (!isSafeOpaqueString(requestId, 256)) {
      throw authorityUnavailable();
    }
    return requestId;
  }

  private assertBinding(binding: RunnerCredentialBinding): void {
    if (!bindingsMatch(binding, this.#binding)) {
      throw new RunnerTransportError("AUTHENTICATION_REJECTED");
    }
  }

  private readActiveRotation(): RunnerTransportRotationRecord | undefined {
    let raw: RunnerTransportRotationRecord | undefined;
    try {
      raw = this.#rotationStore.readActive(this.#binding.runnerId);
    } catch {
      throw authorityUnavailable();
    }
    if (raw === undefined) return undefined;
    const record = parseRotationRecord(raw);
    if (
      record.runnerId !== this.#binding.runnerId ||
      record.controlServerOrigin !== this.#controlServerOrigin
    ) {
      throw authorityUnavailable();
    }
    return record.status === "ACTIVE" ? record : undefined;
  }

  private readRotation(
    rotationHandle: string,
  ): RunnerTransportRotationRecord | undefined {
    let raw: RunnerTransportRotationRecord | undefined;
    try {
      raw = this.#rotationStore.read(
        this.#binding.runnerId,
        rotationHandle,
      );
    } catch {
      throw authorityUnavailable();
    }
    if (raw === undefined) return undefined;
    const record = parseRotationRecord(raw);
    if (
      record.runnerId !== this.#binding.runnerId ||
      record.controlServerOrigin !== this.#controlServerOrigin ||
      record.rotationHandle !== rotationHandle
    ) {
      throw authorityUnavailable();
    }
    return record;
  }

  private writeRotation(record: RunnerTransportRotationRecord): void {
    try {
      this.#rotationStore.write(record);
    } catch {
      throw authorityUnavailable();
    }
  }

  private createRotationRecord(
    rotation: ParsedAuthorityRotation,
    restoreGeneration: RestoreGeneration,
    verifyRequestId: string,
  ): RunnerTransportRotationRecord {
    const active = this.readActiveRotation();
    if (
      active !== undefined &&
      active.rotationHandle !== rotation.rotationHandle
    ) {
      throw authorityUnavailable();
    }

    if (
      active?.phase === "PENDING_FINALIZE" &&
      rotation.phase !== "PENDING_FINALIZE"
    ) {
      // A server response must not move a saved replacement back to PREPARED.
      throw authorityUnavailable();
    }

    const existing = this.readRotation(rotation.rotationHandle);
    if (existing !== undefined && existing.status !== "ACTIVE") {
      // A terminal handle cannot be resurrected by a later authority result.
      throw authorityUnavailable();
    }
    const base = existing ?? active;
    return Object.freeze({
      runnerId: this.#binding.runnerId,
      controlServerOrigin: this.#controlServerOrigin,
      rotationHandle: rotation.rotationHandle,
      phase: rotation.phase,
      restoreGeneration,
      status: "ACTIVE" as const,
      verifyRequestId: base?.verifyRequestId ?? verifyRequestId,
      finalizeRequestId: base?.finalizeRequestId ?? this.nextRequestId(),
      abortRequestId: base?.abortRequestId ?? this.nextRequestId(),
      resolveRequestId: base?.resolveRequestId ?? this.nextRequestId(),
    });
  }

  private async requestAuthority(
    operation: RunnerTransportAuthorityOperation,
    input: unknown,
    requestId: string,
  ): Promise<unknown> {
    const request: RunnerTransportAuthorityRequest = Object.freeze({
      protocol: this.#protocol,
      controlServerOrigin: this.#controlServerOrigin,
      runnerId: this.#binding.runnerId,
      operation,
      requestId,
      input,
    });

    let controller: AbortController;
    try {
      controller = new AbortController();
    } catch {
      throw authorityUnavailable();
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await new Promise<unknown>((resolve, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(authorityUnavailable());
        }, this.#networkDeadlineMs);

        Promise.resolve()
          .then(() => this.#client.request(request, controller.signal))
          .then(resolve, () => reject(authorityUnavailable()));
      });
    } catch {
      // Network errors, cancellation, and timeout all use the stable D2 code.
      throw authorityUnavailable();
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }

  private async requestInspectDecision(
    input: CredentialAuthorityInput,
    requestId: string,
  ): Promise<CredentialAuthorityDecision> {
    const raw = await this.requestAuthority("inspect", input, requestId);
    return parseAuthorityDecision(raw, "inspect", [input.credential]);
  }

  private async requestReplacementDecision(
    input: CredentialAuthorityReplacementInput,
    requestId: string,
  ): Promise<CredentialAuthorityDecision> {
    const raw = await this.requestAuthority(
      "verifyReplacement",
      input,
      requestId,
    );
    return parseAuthorityDecision(
      raw,
      "verifyReplacement",
      [input.currentCredential, input.replacementCredential],
    );
  }

  private reconcileInspection(
    input: CredentialAuthorityInput,
    decision: CredentialAuthorityDecision,
    requestId: string,
  ): CredentialAuthorityDecision {
    const rotation = readDecisionRotation(decision);
    if (rotation !== undefined) {
      const record = this.createRotationRecord(
        rotation,
        input.restoreGeneration,
        requestId,
      );
      this.writeRotation(record);
      return decision;
    }

    const active = this.readActiveRotation();
    if (active === undefined) return decision;

    // Preserve the handle locally when a completed server mutation lost its
    // ACK. D2 can retry the same idempotent Finalize before opening a Session.
    return Object.freeze({
      ...decision,
      rotationHandle: active.rotationHandle,
      phase: active.phase,
    });
  }

  async inspect(input: CredentialAuthorityInput): Promise<CredentialAuthorityDecision> {
    const parsed = parseInspectAuthorityInput(input);
    this.assertBinding(parsed.binding);
    return await this.runExclusive(async () => {
      const requestId = this.nextRequestId();
      const decision = await this.requestInspectDecision(parsed, requestId);
      return this.reconcileInspection(parsed, decision, requestId);
    });
  }

  async verifyReplacement(
    input: CredentialAuthorityReplacementInput,
  ): Promise<CredentialAuthorityDecision> {
    const parsed = parseReplacementAuthorityInput(input);
    this.assertBinding(parsed.binding);

    const activeFlight = this.#verifyFlights.get(this.#binding.runnerId);
    if (activeFlight !== undefined) return await activeFlight;

    const flight = this.runExclusive(async () => {
      const active = this.readActiveRotation();
      const requestId = active?.verifyRequestId ?? this.nextRequestId();
      const decision = await this.requestReplacementDecision(parsed, requestId);
      const rotation = readDecisionRotation(decision);
      if (decision.status !== "CURRENT") return decision;
      if (rotation === undefined) throw authorityUnavailable();
      if (active === undefined && rotation.phase !== "PREPARED") {
        throw authorityUnavailable();
      }
      if (
        active !== undefined &&
        active.rotationHandle !== rotation.rotationHandle
      ) {
        throw authorityUnavailable();
      }
      this.writeRotation(
        this.createRotationRecord(
          rotation,
          parsed.restoreGeneration,
          requestId,
        ),
      );
      return decision;
    });
    this.#verifyFlights.set(this.#binding.runnerId, flight);
    try {
      return await flight;
    } finally {
      if (this.#verifyFlights.get(this.#binding.runnerId) === flight) {
        this.#verifyFlights.delete(this.#binding.runnerId);
      }
    }
  }

  private async mutation(
    operation:
      | "finalizeCredentialRevocation"
      | "abortCredentialRotation"
      | "resolveCredentialRotation",
    input:
      | CredentialAuthorityRevocationFinalizeInput
      | CredentialAuthorityRotationTerminalInput,
    rotationHandle: string,
    requestId: string,
    allowedPhases: readonly CredentialRotationPhase[],
    terminalStatus: Exclude<RunnerTransportRotationStatus, "ACTIVE">,
  ): Promise<boolean> {
    const record = this.readRotation(rotationHandle);
    if (record === undefined) return false;
    if (record.status === terminalStatus) return true;
    if (record.status !== "ACTIVE" || !allowedPhases.includes(record.phase)) {
      return false;
    }

    const raw = await this.requestAuthority(operation, input, requestId);
    const accepted = parseAuthorityMutationResult(raw);
    if (!accepted) return false;

    this.writeRotation(
      Object.freeze({
        ...record,
        restoreGeneration: input.restoreGeneration,
        status: terminalStatus,
      }),
    );
    return true;
  }

  async finalizeCredentialRevocation(
    input: CredentialAuthorityRevocationFinalizeInput,
  ): Promise<boolean> {
    const parsed = parseFinalizeAuthorityInput(input);
    this.assertBinding(parsed.binding);
    return await this.runExclusive(() =>
      this.mutation(
        "finalizeCredentialRevocation",
        parsed,
        parsed.rotationHandle,
        this.readRotation(parsed.rotationHandle)?.finalizeRequestId ??
          this.nextRequestId(),
        ["PREPARED", "PENDING_FINALIZE"],
        "FINALIZED",
      ),
    );
  }

  async abortCredentialRotation(
    input: CredentialAuthorityRotationTerminalInput,
  ): Promise<boolean> {
    const parsed = parseTerminalAuthorityInput(input);
    this.assertBinding(parsed.binding);
    return await this.runExclusive(() =>
      this.mutation(
        "abortCredentialRotation",
        parsed,
        parsed.rotationHandle,
        this.readRotation(parsed.rotationHandle)?.abortRequestId ??
          this.nextRequestId(),
        ["PREPARED"],
        "ABORTED",
      ),
    );
  }

  async resolveCredentialRotation(
    input: CredentialAuthorityRotationTerminalInput,
  ): Promise<boolean> {
    const parsed = parseTerminalAuthorityInput(input);
    this.assertBinding(parsed.binding);
    return await this.runExclusive(() =>
      this.mutation(
        "resolveCredentialRotation",
        parsed,
        parsed.rotationHandle,
        this.readRotation(parsed.rotationHandle)?.resolveRequestId ??
          this.nextRequestId(),
        ["PENDING_FINALIZE"],
        "RESOLVED",
      ),
    );
  }
}

export const RunnerCredentialAuthorityAdapter =
  RunnerTransportAuthorityAdapter;
export const createRunnerTransportAuthorityAdapter = (
  options: RunnerTransportAuthorityAdapterOptions,
): RunnerTransportAuthorityAdapter =>
  new RunnerTransportAuthorityAdapter(options);
