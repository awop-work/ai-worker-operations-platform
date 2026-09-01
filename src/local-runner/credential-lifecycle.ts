import {
  createKeychainItemIdentity,
  parseDeviceCredential,
  parseDeviceCredentialMetadata,
  parseServerIssuedRunnerBinding,
  DEVICE_CREDENTIAL_RENEWAL_WINDOW_MS,
  type CredentialReasonCode,
  type DeviceCredential,
  type RunnerCredentialBinding,
} from "./credential-contract.js";
import type {
  KeychainStoreGetResult,
  KeychainStoreOperationResult,
} from "./keychain-credential-store.js";
import {
  parseRestoreGeneration,
  type RestoreGeneration,
  type RunnerId,
} from "@/src/shared/contracts.js";

export const CREDENTIAL_LIFECYCLE_OPERATIONS = [
  "TASK",
  "RESULT",
  "EVENT",
  "ARTIFACT",
  "GIT_OPERATION_REPORT",
] as const;

export type CredentialLifecycleOperation =
  (typeof CREDENTIAL_LIFECYCLE_OPERATIONS)[number];

export type CredentialAuthorityStatus =
  | "CURRENT"
  | "REVOKED"
  | "RUNNER_DELETED"
  | "PROJECT_PERMISSION_LOST"
  | "GENERATION_MISMATCH";

export type CredentialAuthorityInput = Readonly<{
  binding: RunnerCredentialBinding;
  credential: string | undefined;
  restoreGeneration: RestoreGeneration;
}>;

/** Opaque, non-secret identifier for a server-persisted credential rotation. */
export type CredentialRotationHandle = string;

export const CREDENTIAL_ROTATION_PHASES = [
  "PREPARED",
  "PENDING_FINALIZE",
] as const;

export type CredentialRotationPhase =
  (typeof CREDENTIAL_ROTATION_PHASES)[number];

/**
 * C0 or the server supplies this authority. D2 never authenticates a
 * binding, a credential, a Project, or a Restore Generation itself. C0
 * adapters must settle every Authority promise within their finite deadline,
 * including timeout and cancellation rejection; D2 translates a rejection
 * to a stable reason code and does not add a network timer here.
 */
export interface CredentialLifecycleAuthority {
  inspect(input: CredentialAuthorityInput): Promise<CredentialAuthorityDecision>;
  verifyReplacement(
    input: CredentialAuthorityReplacementInput,
  ): Promise<CredentialAuthorityDecision>;
  /**
   * Finalizes invalidation of the credential replaced by a successful
   * renewal. The server owns the rotation transaction addressed by the
   * opaque handle, so the local lifecycle never needs to retain the old
   * credential. The authority adapter normalizes a completed or already
   * completed request to true; every other result is treated as retryable
   * failure by the local lifecycle.
   */
  finalizeCredentialRevocation(
    input: CredentialAuthorityRevocationFinalizeInput,
  ): Promise<boolean>;
  /** Aborts a rotation before the replacement is confirmed in Keychain. */
  abortCredentialRotation(
    input: CredentialAuthorityRotationTerminalInput,
  ): Promise<boolean>;
  /** Resolves an unfinished rotation without relying on a local credential. */
  resolveCredentialRotation(
    input: CredentialAuthorityRotationTerminalInput,
  ): Promise<boolean>;
}

export type CredentialAuthorityReplacementInput = Readonly<{
  binding: RunnerCredentialBinding;
  currentCredential: string | undefined;
  replacementCredential: string;
  restoreGeneration: RestoreGeneration;
}>;

export type CredentialAuthorityRevocationFinalizeInput = Readonly<{
  binding: RunnerCredentialBinding;
  rotationHandle: CredentialRotationHandle;
  /** The credential currently held in Keychain (the replacement). */
  currentCredential: string;
  restoreGeneration: RestoreGeneration;
}>;

export type CredentialAuthorityRotationTerminalInput = Readonly<{
  binding: RunnerCredentialBinding;
  rotationHandle: CredentialRotationHandle;
  restoreGeneration: RestoreGeneration;
}>;

export type CredentialAuthorityDecision = Readonly<{
  status: CredentialAuthorityStatus;
  metadata?: unknown;
  /** Present only when the server has a durable, unfinished rotation. */
  rotationHandle?: unknown;
  /** Present with rotationHandle and identifies the durable rotation phase. */
  phase?: unknown;
}>;

export interface CredentialLifecycleStore {
  get(identity: unknown): KeychainStoreGetResult;
  save(identity: unknown, credential: unknown): KeychainStoreOperationResult;
  update(identity: unknown, credential: unknown): KeychainStoreOperationResult;
}

export type CredentialLifecycleState = "AVAILABLE" | "PAUSED";

export type CredentialLifecycleDecision = Readonly<{
  status: CredentialLifecycleState;
  runnerId: RunnerId;
  reasonCode?: CredentialReasonCode;
  renewalRequired: boolean;
  reauthenticationRequired: boolean;
}>;

export type CredentialOperationDecision = Readonly<
  | ({
      accepted: true;
      operation: CredentialLifecycleOperation;
    } & CredentialLifecycleDecision)
  | ({
      accepted: false;
      operation: CredentialLifecycleOperation;
    } & CredentialLifecycleDecision)
>;

export type CredentialRenewalResult = Readonly<
  | ({ outcome: "RENEWED"; automaticResume: false } & CredentialLifecycleDecision)
  | ({ outcome: "NOT_RENEWED" } & CredentialLifecycleDecision)
>;

export type CredentialReauthenticationResult = Readonly<{
  outcome: "REAUTHENTICATED" | "REAUTHENTICATION_REJECTED";
  runnerId: RunnerId;
  status: CredentialLifecycleState;
  reasonCode?: CredentialReasonCode;
  automaticResume: false;
  automaticRunnerMigration: false;
}>;

export type CredentialLifecycleOptions = Readonly<{
  binding: unknown;
  store: unknown;
  authority: unknown;
  now?: () => Date;
}>;

const PROTECTED_OPERATION_SET = new Set<string>(
  CREDENTIAL_LIFECYCLE_OPERATIONS,
);

function isAuthority(value: unknown): value is CredentialLifecycleAuthority {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  try {
    return (
      typeof Reflect.get(value, "inspect") === "function" &&
      typeof Reflect.get(value, "verifyReplacement") === "function" &&
      typeof Reflect.get(value, "finalizeCredentialRevocation") === "function" &&
      typeof Reflect.get(value, "abortCredentialRotation") === "function" &&
      typeof Reflect.get(value, "resolveCredentialRotation") === "function"
    );
  } catch {
    return false;
  }
}

function isStore(value: unknown): value is CredentialLifecycleStore {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  try {
    return (
      typeof Reflect.get(value, "get") === "function" &&
      typeof Reflect.get(value, "save") === "function" &&
      typeof Reflect.get(value, "update") === "function"
    );
  } catch {
    return false;
  }
}

function safeNow(now: () => Date): Date | undefined {
  try {
    const value = now();
    const timestamp = Date.prototype.getTime.call(value);
    return Number.isFinite(timestamp) ? new Date(timestamp) : undefined;
  } catch {
    return undefined;
  }
}

function isCredentialOperation(value: unknown): value is CredentialLifecycleOperation {
  return typeof value === "string" && PROTECTED_OPERATION_SET.has(value);
}

function parseBinding(value: unknown): RunnerCredentialBinding {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return parseServerIssuedRunnerBinding(value);
  }
  return parseServerIssuedRunnerBinding({
    status: "registered",
    runnerId: Reflect.get(value, "runnerId"),
    ownerUserId: Reflect.get(value, "ownerUserId"),
    controlServerOrigin: Reflect.get(value, "canonicalControlServerOrigin"),
  });
}

function isAuthorityDecision(value: unknown): value is CredentialAuthorityDecision {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    const status = Reflect.get(value, "status");
    return (
      status === "CURRENT" ||
      status === "REVOKED" ||
      status === "RUNNER_DELETED" ||
      status === "PROJECT_PERMISSION_LOST" ||
      status === "GENERATION_MISMATCH"
    );
  } catch {
    return false;
  }
}

function isSuccessfulStoreResult(
  value: unknown,
): value is Readonly<{ ok: true }> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return Reflect.get(value, "ok") === true;
  } catch {
    return false;
  }
}

function hasOnlyOwnKeys(
  value: object,
  keys: readonly string[],
): boolean {
  try {
    const ownKeys = Reflect.ownKeys(value);
    return (
      ownKeys.length === keys.length &&
      ownKeys.every(
        (key) => typeof key === "string" && keys.includes(key),
      )
    );
  } catch {
    return false;
  }
}

function readOwnValue(value: object, key: string): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

type OptionalOwnValue =
  | { present: false }
  | { present: true; value: unknown };

function readOptionalOwnValue(value: object, key: string): OptionalOwnValue {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (descriptor === undefined) {
      return { present: false };
    }
    return {
      present: true,
      value: "value" in descriptor ? descriptor.value : undefined,
    };
  } catch {
    return { present: true, value: undefined };
  }
}

function isSafeRotationHandle(value: unknown): value is CredentialRotationHandle {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value) &&
    !/[\\/]/u.test(value)
  );
}

function isRotationPhase(value: unknown): value is CredentialRotationPhase {
  return (
    value === "PREPARED" ||
    value === "PENDING_FINALIZE"
  );
}

type ParsedRotation =
  | { kind: "ABSENT" }
  | {
      kind: "PRESENT";
      rotationHandle: CredentialRotationHandle;
      phase: CredentialRotationPhase;
    }
  | { kind: "INVALID"; reasonCode: CredentialReasonCode };

function parseAuthorityRotation(
  decision: CredentialAuthorityDecision,
  disallowedCredentials: readonly string[] = [],
): ParsedRotation {
  const rawHandle = readOptionalOwnValue(decision, "rotationHandle");
  const rawPhase = readOptionalOwnValue(decision, "phase");
  if (!rawHandle.present && !rawPhase.present) {
    return { kind: "ABSENT" };
  }
  if (
    !rawHandle.present ||
    !rawPhase.present ||
    !isSafeRotationHandle(rawHandle.value) ||
    disallowedCredentials.includes(rawHandle.value) ||
    !isRotationPhase(rawPhase.value)
  ) {
    return { kind: "INVALID", reasonCode: reasonForError() };
  }
  return {
    kind: "PRESENT",
    rotationHandle: rawHandle.value,
    phase: rawPhase.value,
  };
}

function reasonForAuthorityStatus(
  status: CredentialAuthorityStatus,
): CredentialReasonCode {
  switch (status) {
    case "CURRENT":
      throw new Error("Current authority status has no failure reason.");
    case "GENERATION_MISMATCH":
    case "PROJECT_PERMISSION_LOST":
    case "REVOKED":
    case "RUNNER_DELETED":
      return "CREDENTIAL_REVOKED";
  }
}

function reasonForStoreResult(
  result: KeychainStoreGetResult | KeychainStoreOperationResult,
): CredentialReasonCode {
  if (result.ok) {
    throw new Error("Successful Keychain result has no failure reason.");
  }
  return result.reasonCode;
}

function reasonForError(): CredentialReasonCode {
  return "CREDENTIAL_UNAVAILABLE";
}

function isTransientCredentialFailure(
  reasonCode: CredentialReasonCode,
): boolean {
  return (
    reasonCode === "CREDENTIAL_ACCESS_DENIED" ||
    reasonCode === "CREDENTIAL_UNAVAILABLE"
  );
}

function isWithinRenewalWindow(
  metadata: DeviceCredential,
  now: Date,
): boolean {
  return (
    now.getTime() >=
    metadata.expiresAt.getTime() -
      DEVICE_CREDENTIAL_RENEWAL_WINDOW_MS
  );
}

function metadataFailureReason(
  metadata: DeviceCredential,
  now: Date,
): CredentialReasonCode | undefined {
  if (now.getTime() >= metadata.expiresAt.getTime()) {
    return "CREDENTIAL_EXPIRED";
  }
  if (now.getTime() < metadata.issuedAt.getTime()) {
    return reasonForError();
  }
  return undefined;
}

function parseAuthorityMetadata(
  decision: CredentialAuthorityDecision,
): DeviceCredential | CredentialReasonCode {
  const rawMetadata = readOptionalOwnValue(decision, "metadata");
  if (!rawMetadata.present || rawMetadata.value === undefined) {
    return reasonForError();
  }

  try {
    return parseDeviceCredentialMetadata(rawMetadata.value);
  } catch {
    return reasonForError();
  }
}

function parseAuthorityReplacementMetadata(
  decision: CredentialAuthorityDecision,
  replacementCredential: string,
): DeviceCredential | CredentialReasonCode {
  const metadata = parseAuthorityMetadata(decision);
  if (typeof metadata === "string") {
    return metadata;
  }
  return metadata.value === replacementCredential
    ? metadata
    : "CREDENTIAL_REVOKED";
}

type PendingCredentialRotationOperation =
  | "ABORT"
  | "FINALIZE"
  | "RESOLVE";

type PendingCredentialRotation = Readonly<{
  rotationHandle: CredentialRotationHandle;
  phase: CredentialRotationPhase;
  restoreGeneration: RestoreGeneration;
  operation: PendingCredentialRotationOperation;
  terminalReasonCode?: CredentialReasonCode;
}>;

export class CredentialLifecycle {
  readonly #binding: RunnerCredentialBinding;
  readonly #identity: ReturnType<typeof createKeychainItemIdentity>;
  readonly #store: CredentialLifecycleStore;
  readonly #authority: CredentialLifecycleAuthority;
  readonly #now: () => Date;
  #state: CredentialLifecycleState = "PAUSED";
  #reasonCode: CredentialReasonCode = "CREDENTIAL_NOT_FOUND";
  #renewalRequired = false;
  #reauthenticationRequired = false;
  #pendingRotation: PendingCredentialRotation | undefined;
  #operationTail: Promise<void> = Promise.resolve();
  #operationQueueDepth = 0;
  #renewalPromise: Promise<CredentialRenewalResult> | undefined;

  constructor(options: CredentialLifecycleOptions) {
    if (!isStore(options.store) || !isAuthority(options.authority)) {
      throw new TypeError("Credential lifecycle dependencies are unavailable.");
    }
    if (options.now !== undefined && typeof options.now !== "function") {
      throw new TypeError("Credential lifecycle clock is invalid.");
    }

    const binding = parseBinding(options.binding);
    this.#binding = Object.freeze({ ...binding });
    this.#identity = createKeychainItemIdentity(this.#binding);
    this.#store = options.store;
    this.#authority = options.authority;
    this.#now = options.now ?? (() => new Date());
  }

  get runnerId(): RunnerId {
    return this.#binding.runnerId;
  }

  get state(): CredentialLifecycleState {
    return this.#state;
  }

  get reasonCode(): CredentialReasonCode | undefined {
    return this.#state === "PAUSED" ? this.#reasonCode : undefined;
  }

  /**
   * Lifecycle state and Keychain side effects are local to this instance.
   * C0 owns the bounded settlement of each Authority promise; this queue only
   * prevents another lifecycle entry from observing or committing halfway
   * through the current entry.
   */
  private runExclusive<T>(
    operation: (queuedBehindExistingOperation: boolean) => Promise<T>,
  ): Promise<T> {
    const previous = this.#operationTail;
    const queuedBehindExistingOperation = this.#operationQueueDepth > 0;
    this.#operationQueueDepth += 1;

    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.#operationTail = previous.then(() => next);

    return previous
      .then(() => operation(queuedBehindExistingOperation))
      .finally(() => {
        this.#operationQueueDepth -= 1;
        release();
      });
  }

  private paused(reasonCode: CredentialReasonCode): CredentialLifecycleDecision {
    const preserveReauthenticationReason =
      this.#reauthenticationRequired &&
      isTransientCredentialFailure(reasonCode);
    const reauthenticationRequired =
      this.#reauthenticationRequired ||
      (this.#pendingRotation === undefined &&
        !isTransientCredentialFailure(reasonCode));
    this.#state = "PAUSED";
    if (!preserveReauthenticationReason) {
      this.#reasonCode = reasonCode;
    }
    this.#renewalRequired = false;
    this.#reauthenticationRequired = reauthenticationRequired;
    return Object.freeze({
      status: "PAUSED" as const,
      runnerId: this.#binding.runnerId,
      reasonCode: this.#reasonCode,
      renewalRequired: false,
      reauthenticationRequired,
    });
  }

  private available(renewalRequired: boolean): CredentialLifecycleDecision {
    this.#pendingRotation = undefined;
    this.#state = "AVAILABLE";
    this.#renewalRequired = renewalRequired;
    this.#reauthenticationRequired = false;
    return this.availableDecision(renewalRequired);
  }

  private availableDecision(
    renewalRequired: boolean,
  ): CredentialLifecycleDecision {
    return Object.freeze({
      status: "AVAILABLE" as const,
      runnerId: this.#binding.runnerId,
      renewalRequired,
      reauthenticationRequired: false,
    });
  }

  private readStoredCredential():
    | { credential: string }
    | { failure: CredentialReasonCode } {
    let result: KeychainStoreGetResult;
    try {
      result = this.#store.get(this.#identity);
    } catch {
      return { failure: reasonForError() };
    }
    if (!result.ok) {
      return { failure: reasonForStoreResult(result) };
    }
    try {
      return { credential: parseDeviceCredential(result.value) };
    } catch {
      return { failure: reasonForError() };
    }
  }

  private async inspectAuthority(
    credential: string | undefined,
    restoreGeneration: unknown,
    replacementCredential?: string,
  ): Promise<CredentialAuthorityDecision | CredentialReasonCode> {
    let generation: RestoreGeneration;
    try {
      generation = parseRestoreGeneration(restoreGeneration);
    } catch {
      return reasonForError();
    }

    let decision: unknown;
    try {
      decision = replacementCredential === undefined
        ? await this.#authority.inspect({
            binding: this.#binding,
            credential,
            restoreGeneration: generation,
          })
        : await this.#authority.verifyReplacement({
            binding: this.#binding,
            currentCredential: credential,
            replacementCredential,
            restoreGeneration: generation,
          });
    } catch {
      return reasonForError();
    }
    if (!isAuthorityDecision(decision)) {
      return reasonForError();
    }
    return decision;
  }

  /**
   * Reads the D1 Keychain item and asks the injected authority for the
   * authenticated currentness, permission, and generation decision.
   */
  async inspect(
    restoreGeneration: unknown,
  ): Promise<CredentialLifecycleDecision> {
    return await this.runExclusive(() => this.inspectImpl(restoreGeneration));
  }

  private async inspectImpl(
    restoreGeneration: unknown,
  ): Promise<CredentialLifecycleDecision> {
    if (this.#pendingRotation?.operation === "ABORT") {
      return await this.retryPreparedAbort(restoreGeneration);
    }
    if (this.#pendingRotation?.operation === "RESOLVE") {
      return await this.retryTerminalResolution();
    }
    if (this.#pendingRotation?.operation === "FINALIZE") {
      return await this.inspectPendingFinalizationAfterFailure(
        this.#pendingRotation,
        restoreGeneration,
      );
    }
    if (this.#pendingRotation !== undefined || this.#reauthenticationRequired) {
      return this.paused(this.#reasonCode);
    }
    const stored = this.readStoredCredential();
    if ("failure" in stored) {
      if (stored.failure === "CREDENTIAL_NOT_FOUND") {
        return this.inspectWithoutStoredCredential(restoreGeneration);
      }
      return this.paused(stored.failure);
    }

    return this.inspectStoredCredential(stored.credential, restoreGeneration);
  }

  private createPendingRotation(
    rotation: Extract<ParsedRotation, { kind: "PRESENT" }>,
    restoreGeneration: RestoreGeneration,
    operation: PendingCredentialRotationOperation,
    terminalReasonCode?: CredentialReasonCode,
  ): PendingCredentialRotation {
    return Object.freeze({
      rotationHandle: rotation.rotationHandle,
      phase: rotation.phase,
      restoreGeneration,
      operation,
      ...(terminalReasonCode === undefined ? {} : { terminalReasonCode }),
    });
  }

  private withPendingOperation(
    pending: PendingCredentialRotation,
    operation: PendingCredentialRotationOperation,
    terminalReasonCode?: CredentialReasonCode,
  ): PendingCredentialRotation {
    return Object.freeze({
      rotationHandle: pending.rotationHandle,
      phase: pending.phase,
      restoreGeneration: pending.restoreGeneration,
      operation,
      ...(terminalReasonCode === undefined ? {} : { terminalReasonCode }),
    });
  }

  private async inspectWithoutStoredCredential(
    restoreGeneration: unknown,
  ): Promise<CredentialLifecycleDecision> {
    const authority = await this.inspectAuthority(undefined, restoreGeneration);
    if (typeof authority === "string") {
      return this.paused(authority);
    }

    const parsedRotation = parseAuthorityRotation(authority);
    if (parsedRotation.kind === "INVALID") {
      return this.paused(parsedRotation.reasonCode);
    }

    if (parsedRotation.kind !== "ABSENT") {
      let generation: RestoreGeneration;
      try {
        generation = parseRestoreGeneration(restoreGeneration);
      } catch {
        return this.paused(reasonForError());
      }
      const pending = this.createPendingRotation(
        parsedRotation,
        generation,
        parsedRotation.phase === "PREPARED" ? "ABORT" : "RESOLVE",
        parsedRotation.phase === "PENDING_FINALIZE"
          ? authority.status === "CURRENT"
            ? "CREDENTIAL_NOT_FOUND"
            : "CREDENTIAL_REVOKED"
          : undefined,
      );
      this.#pendingRotation = pending;

      if (parsedRotation.phase === "PREPARED") {
        const abortFailure = await this.abortCredentialRotation(pending);
        if (abortFailure !== undefined) {
          return this.paused(abortFailure);
        }
        this.#pendingRotation = undefined;
        return authority.status === "CURRENT"
          ? this.paused("CREDENTIAL_NOT_FOUND")
          : this.paused(reasonForAuthorityStatus(authority.status));
      }

      return this.resolveTerminalRotation(
        pending,
        pending.terminalReasonCode ?? "CREDENTIAL_REVOKED",
      );
    }

    if (authority.status !== "CURRENT") {
      return this.paused(reasonForAuthorityStatus(authority.status));
    }
    return this.paused("CREDENTIAL_NOT_FOUND");
  }

  private async inspectStoredCredential(
    credential: string,
    restoreGeneration: unknown,
    expectedPendingRotation?: PendingCredentialRotation,
    commitAvailable = true,
  ): Promise<CredentialLifecycleDecision> {
    const authority = await this.inspectAuthority(credential, restoreGeneration);
    if (typeof authority === "string") {
      return this.paused(authority);
    }

    const parsedRotation = parseAuthorityRotation(authority, [
      credential,
    ]);
    if (parsedRotation.kind === "INVALID") {
      return this.paused(parsedRotation.reasonCode);
    }

    if (expectedPendingRotation !== undefined) {
      if (parsedRotation.kind === "ABSENT") {
        return this.inspectCompletedFinalizationAfterAckLoss(
          credential,
          authority,
          expectedPendingRotation,
        );
      }
      if (
        parsedRotation.rotationHandle !== expectedPendingRotation.rotationHandle
      ) {
        return this.paused("CREDENTIAL_POLICY_REJECTED");
      }
      if (parsedRotation.phase !== "PENDING_FINALIZE") {
        return this.resolveTerminalRotation(
          expectedPendingRotation,
          "CREDENTIAL_POLICY_REJECTED",
        );
      }
      return this.inspectPendingFinalization(
        credential,
        authority,
        this.createPendingRotation(
          parsedRotation,
          expectedPendingRotation.restoreGeneration,
          "FINALIZE",
        ),
      );
    }

    if (parsedRotation.kind !== "ABSENT") {
      let generation: RestoreGeneration;
      try {
        generation = parseRestoreGeneration(restoreGeneration);
      } catch {
        return this.paused(reasonForError());
      }
      const pendingRotation = this.createPendingRotation(
        parsedRotation,
        generation,
        parsedRotation.phase === "PREPARED" ? "ABORT" : "FINALIZE",
      );
      if (parsedRotation.phase === "PREPARED") {
        const preparedMetadata = parseAuthorityMetadata(authority);
        if (typeof preparedMetadata === "string") {
          return this.paused(preparedMetadata);
        }
        if (preparedMetadata.value === credential) {
          return this.inspectPendingFinalization(
            credential,
            authority,
            this.createPendingRotation(
              parsedRotation,
              generation,
              "FINALIZE",
            ),
          );
        }

        const abortFailure = await this.abortPreparedRotation(pendingRotation);
        if (abortFailure !== undefined) {
          return this.paused(abortFailure);
        }
        if (authority.status !== "CURRENT") {
          return this.paused(reasonForAuthorityStatus(authority.status));
        }
        return this.inspectAfterPreparedAbort(
          credential,
          generation,
          commitAvailable,
        );
      } else {
        return this.inspectPendingFinalization(
          credential,
          authority,
          pendingRotation,
        );
      }
    }

    return this.inspectCurrentCredential(credential, authority, commitAvailable);
  }

  private async inspectAfterPreparedAbort(
    credential: string,
    restoreGeneration: RestoreGeneration,
    commitAvailable = true,
  ): Promise<CredentialLifecycleDecision> {
    const authority = await this.inspectAuthority(credential, restoreGeneration);
    if (typeof authority === "string") {
      return this.paused(authority);
    }
    const parsedRotation = parseAuthorityRotation(authority, [credential]);
    if (parsedRotation.kind === "INVALID") {
      return this.paused(parsedRotation.reasonCode);
    }
    if (parsedRotation.kind === "ABSENT") {
      return this.inspectCurrentCredential(credential, authority, commitAvailable);
    }
    const pending = this.createPendingRotation(
      parsedRotation,
      restoreGeneration,
      "RESOLVE",
      "CREDENTIAL_POLICY_REJECTED",
    );
    return this.resolveTerminalRotation(
      pending,
      "CREDENTIAL_POLICY_REJECTED",
    );
  }

  private inspectCurrentCredential(
    credential: string,
    authority: CredentialAuthorityDecision,
    commitAvailable = true,
  ): CredentialLifecycleDecision {
    if (authority.status !== "CURRENT") {
      return this.paused(reasonForAuthorityStatus(authority.status));
    }
    const rawMetadata = readOptionalOwnValue(authority, "metadata");
    if (!rawMetadata.present || rawMetadata.value === undefined) {
      return this.paused(reasonForError());
    }

    const now = safeNow(this.#now);
    if (now === undefined) {
      return this.paused(reasonForError());
    }

    let metadata: DeviceCredential;
    try {
      metadata = parseDeviceCredentialMetadata(rawMetadata.value);
    } catch {
      return this.paused(reasonForError());
    }
    if (metadata.value !== credential) {
      return this.paused("CREDENTIAL_REVOKED");
    }
    const metadataReason = metadataFailureReason(metadata, now);
    if (metadataReason !== undefined) {
      return this.paused(metadataReason);
    }
    const renewalRequired = isWithinRenewalWindow(metadata, now);
    return commitAvailable
      ? this.available(renewalRequired)
      : this.availableDecision(renewalRequired);
  }

  private async inspectPendingFinalization(
    credential: string,
    authority: CredentialAuthorityDecision,
    pending: PendingCredentialRotation,
  ): Promise<CredentialLifecycleDecision> {
    this.#pendingRotation = pending;
    if (authority.status !== "CURRENT") {
      return this.resolveTerminalRotation(pending, "CREDENTIAL_REVOKED");
    }
    const rawMetadata = readOptionalOwnValue(authority, "metadata");
    if (!rawMetadata.present || rawMetadata.value === undefined) {
      return this.resolveTerminalRotation(pending, reasonForError());
    }

    const now = safeNow(this.#now);
    if (now === undefined) {
      return this.paused(reasonForError());
    }

    let metadata: DeviceCredential;
    try {
      metadata = parseDeviceCredentialMetadata(rawMetadata.value);
    } catch {
      return this.resolveTerminalRotation(pending, reasonForError());
    }
    if (metadata.value !== credential) {
      return this.resolveTerminalRotation(pending, "CREDENTIAL_REVOKED");
    }
    const metadataReason = metadataFailureReason(metadata, now);
    if (metadataReason !== undefined) {
      return this.resolveTerminalRotation(
        pending,
        metadataReason === "CREDENTIAL_EXPIRED"
          ? metadataReason
          : "CREDENTIAL_REVOKED",
      );
    }

    return this.finalizeVerifiedPendingRotation(
      pending,
      credential,
      metadata,
      now,
    );
  }

  private async finalizeVerifiedPendingRotation(
    pending: PendingCredentialRotation,
    credential: string,
    metadata: DeviceCredential,
    now: Date,
  ): Promise<CredentialLifecycleDecision> {
    const finalizationFailure = await this.finalizeCredentialRevocation(
      pending,
      credential,
    );
    if (finalizationFailure !== undefined) {
      return this.paused(finalizationFailure);
    }
    return this.available(isWithinRenewalWindow(metadata, now));
  }

  private async inspectCompletedFinalizationAfterAckLoss(
    credential: string,
    authority: CredentialAuthorityDecision,
    pending: PendingCredentialRotation,
  ): Promise<CredentialLifecycleDecision> {
    if (authority.status !== "CURRENT") {
      return this.resolveTerminalRotation(pending, "CREDENTIAL_REVOKED");
    }

    const metadata = parseAuthorityMetadata(authority);
    if (typeof metadata === "string") {
      return this.resolveTerminalRotation(pending, metadata);
    }
    if (metadata.value !== credential) {
      return this.resolveTerminalRotation(pending, "CREDENTIAL_REVOKED");
    }

    const now = safeNow(this.#now);
    if (now === undefined) {
      return this.paused(reasonForError());
    }
    const metadataReason = metadataFailureReason(metadata, now);
    if (metadataReason !== undefined) {
      return this.resolveTerminalRotation(
        pending,
        metadataReason === "CREDENTIAL_EXPIRED"
          ? metadataReason
          : "CREDENTIAL_REVOKED",
      );
    }

    return this.finalizeVerifiedPendingRotation(
      pending,
      credential,
      metadata,
      now,
    );
  }

  private async inspectPendingFinalizationAfterFailure(
    pending: PendingCredentialRotation,
    restoreGeneration: unknown,
  ): Promise<CredentialLifecycleDecision> {
    let generation: RestoreGeneration;
    try {
      generation = parseRestoreGeneration(restoreGeneration);
    } catch {
      return this.paused(reasonForError());
    }
    if (generation !== pending.restoreGeneration) {
      return this.resolveTerminalRotation(pending, "CREDENTIAL_REVOKED");
    }

    const stored = this.readStoredCredential();
    if ("failure" in stored) {
      if (stored.failure === "CREDENTIAL_NOT_FOUND") {
        return this.inspectMissingPendingRotation(pending);
      }
      return this.paused(stored.failure);
    }

    const authority = await this.inspectAuthority(stored.credential, generation);
    if (typeof authority === "string") {
      return this.paused(authority);
    }
    if (authority.status !== "CURRENT") {
      return this.resolveTerminalRotation(pending, "CREDENTIAL_REVOKED");
    }

    const parsedRotation = parseAuthorityRotation(authority, [
      stored.credential,
    ]);
    if (parsedRotation.kind === "INVALID") {
      return this.paused(parsedRotation.reasonCode);
    }
    if (parsedRotation.kind === "ABSENT") {
      return this.inspectCompletedFinalizationAfterAckLoss(
        stored.credential,
        authority,
        pending,
      );
    }
    if (parsedRotation.rotationHandle !== pending.rotationHandle) {
      return this.paused("CREDENTIAL_POLICY_REJECTED");
    }
    if (parsedRotation.phase !== "PENDING_FINALIZE") {
      return this.resolveTerminalRotation(
        pending,
        "CREDENTIAL_POLICY_REJECTED",
      );
    }
    const rawMetadata = readOptionalOwnValue(authority, "metadata");
    if (!rawMetadata.present || rawMetadata.value === undefined) {
      return this.resolveTerminalRotation(pending, reasonForError());
    }

    const now = safeNow(this.#now);
    if (now === undefined) {
      return this.paused(reasonForError());
    }
    let metadata: DeviceCredential;
    try {
      metadata = parseDeviceCredentialMetadata(rawMetadata.value);
    } catch {
      return this.resolveTerminalRotation(pending, reasonForError());
    }
    if (metadata.value !== stored.credential) {
      return this.resolveTerminalRotation(pending, "CREDENTIAL_REVOKED");
    }
    const metadataReason = metadataFailureReason(metadata, now);
    if (metadataReason !== undefined) {
      return this.resolveTerminalRotation(
        pending,
        metadataReason === "CREDENTIAL_EXPIRED"
          ? metadataReason
          : "CREDENTIAL_REVOKED",
      );
    }

    // A transient Finalize failure is retried by renew(), while inspect()
    // only observes the still-pending safe boundary.
    return this.paused(this.#reasonCode);
  }

  private async finalizeCredentialRevocation(
    pending: PendingCredentialRotation,
    currentCredential: string,
  ): Promise<CredentialReasonCode | undefined> {
    let accepted: unknown;
    try {
      accepted = await this.#authority.finalizeCredentialRevocation({
        binding: this.#binding,
        rotationHandle: pending.rotationHandle,
        currentCredential,
        restoreGeneration: pending.restoreGeneration,
      });
    } catch {
      return reasonForError();
    }

    if (accepted !== true) {
      return reasonForError();
    }
    return undefined;
  }

  private async abortCredentialRotation(
    pending: PendingCredentialRotation,
  ): Promise<CredentialReasonCode | undefined> {
    let accepted: unknown;
    try {
      accepted = await this.#authority.abortCredentialRotation({
        binding: this.#binding,
        rotationHandle: pending.rotationHandle,
        restoreGeneration: pending.restoreGeneration,
      });
    } catch {
      return reasonForError();
    }
    return accepted === true ? undefined : reasonForError();
  }

  private async resolveCredentialRotation(
    pending: PendingCredentialRotation,
  ): Promise<CredentialReasonCode | undefined> {
    let accepted: unknown;
    try {
      accepted = await this.#authority.resolveCredentialRotation({
        binding: this.#binding,
        rotationHandle: pending.rotationHandle,
        restoreGeneration: pending.restoreGeneration,
      });
    } catch {
      return reasonForError();
    }
    return accepted === true ? undefined : reasonForError();
  }

  private async abortPreparedRotation(
    pending: PendingCredentialRotation,
  ): Promise<CredentialReasonCode | undefined> {
    this.#pendingRotation = pending;
    const failure = await this.abortCredentialRotation(pending);
    if (failure !== undefined) {
      return failure;
    }
    this.#pendingRotation = undefined;
    return undefined;
  }

  private async resolveTerminalRotation(
    pending: PendingCredentialRotation,
    reasonCode: CredentialReasonCode,
  ): Promise<CredentialLifecycleDecision> {
    const failure = await this.resolveCredentialRotation(pending);
    if (failure !== undefined) {
      this.#pendingRotation = this.withPendingOperation(
        pending,
        "RESOLVE",
        reasonCode,
      );
      return this.paused(failure);
    }
    this.#pendingRotation = undefined;
    return this.paused(reasonCode);
  }

  private async retryPreparedAbort(
    restoreGeneration: unknown,
  ): Promise<CredentialLifecycleDecision> {
    const pending = this.#pendingRotation;
    if (pending === undefined) {
      throw new Error("Pending credential rotation is unavailable.");
    }

    let generation: RestoreGeneration;
    try {
      generation = parseRestoreGeneration(restoreGeneration);
    } catch {
      return this.paused(reasonForError());
    }
    if (generation !== pending.restoreGeneration) {
      return this.paused("CREDENTIAL_POLICY_REJECTED");
    }

    const failure = await this.abortCredentialRotation(pending);
    if (failure !== undefined) {
      return this.paused(failure);
    }
    this.#pendingRotation = undefined;
    return this.inspectImpl(restoreGeneration);
  }

  private async retryTerminalResolution(): Promise<CredentialLifecycleDecision> {
    const pending = this.#pendingRotation;
    if (pending === undefined) {
      throw new Error("Pending credential rotation is unavailable.");
    }
    const failure = await this.resolveCredentialRotation(pending);
    if (failure !== undefined) {
      return this.paused(failure);
    }
    this.#pendingRotation = undefined;
    return this.paused(
      pending.terminalReasonCode ?? "CREDENTIAL_REVOKED",
    );
  }

  private async inspectMissingPendingRotation(
    pending: PendingCredentialRotation,
  ): Promise<CredentialLifecycleDecision> {
    const authority = await this.inspectAuthority(
      undefined,
      pending.restoreGeneration,
    );
    if (typeof authority === "string") {
      return this.paused(authority);
    }

    const parsedRotation = parseAuthorityRotation(authority);
    if (parsedRotation.kind === "INVALID") {
      return this.paused(parsedRotation.reasonCode);
    }
    if (parsedRotation.kind === "ABSENT") {
      return this.paused(reasonForError());
    }
    if (parsedRotation.rotationHandle !== pending.rotationHandle) {
      return this.paused("CREDENTIAL_POLICY_REJECTED");
    }
    if (parsedRotation.phase !== "PENDING_FINALIZE") {
      return this.resolveTerminalRotation(
        pending,
        "CREDENTIAL_POLICY_REJECTED",
      );
    }
    return this.resolveTerminalRotation(
      pending,
      authority.status === "CURRENT"
        ? "CREDENTIAL_NOT_FOUND"
        : "CREDENTIAL_REVOKED",
    );
  }

  private async retryPendingFinalization(
    prepared:
      | Readonly<{
          replacementCredential: string;
          restoreGeneration: RestoreGeneration;
        }>
      | undefined,
  ): Promise<CredentialRenewalResult> {
    const pending = this.#pendingRotation;
    if (pending === undefined) {
      throw new Error("Pending credential rotation is unavailable.");
    }

    if (
      prepared !== undefined &&
      prepared.restoreGeneration !== pending.restoreGeneration
    ) {
      const decision = await this.resolveTerminalRotation(
        pending,
        "CREDENTIAL_REVOKED",
      );
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    const current = this.readStoredCredential();
    if ("failure" in current) {
      if (current.failure === "CREDENTIAL_NOT_FOUND") {
        const decision = await this.inspectMissingPendingRotation(pending);
        return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
      }
      const decision = this.paused(current.failure);
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    const decision = await this.inspectStoredCredential(
      current.credential,
      pending.restoreGeneration,
      pending,
    );
    if (decision.status !== "AVAILABLE") {
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }
    const completed = this.available(false);
    return Object.freeze({
      outcome: "RENEWED" as const,
      automaticResume: false as const,
      ...completed,
    });
  }

  private async abortPreparedRenewalFailure(
    rotation: Extract<ParsedRotation, { kind: "PRESENT" }>,
    restoreGeneration: RestoreGeneration,
    reasonCode: CredentialReasonCode,
  ): Promise<CredentialRenewalResult> {
    const pending = this.createPendingRotation(
      rotation,
      restoreGeneration,
      "ABORT",
    );
    this.#pendingRotation = pending;
    const abortFailure = await this.abortCredentialRotation(pending);
    if (abortFailure === undefined) {
      this.#pendingRotation = undefined;
    }
    const decision = this.paused(abortFailure ?? reasonCode);
    return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
  }

  /**
   * A single gate for Task, Result, Event, Artifact and Git reports. It has
   * no side effect and cannot authorize a transport or a Project operation.
   */
  async authorizeOperation(
    operation: unknown,
    restoreGeneration: unknown,
  ): Promise<CredentialOperationDecision> {
    return await this.runExclusive(() =>
      this.authorizeOperationImpl(operation, restoreGeneration),
    );
  }

  private async authorizeOperationImpl(
    operation: unknown,
    restoreGeneration: unknown,
  ): Promise<CredentialOperationDecision> {
    if (!isCredentialOperation(operation)) {
      const decision = this.paused("CREDENTIAL_POLICY_REJECTED");
      return Object.freeze({
        accepted: false as const,
        operation: "TASK" as const,
        ...decision,
      });
    }
    const decision = await this.inspectImpl(restoreGeneration);
    return Object.freeze({
      accepted: decision.status === "AVAILABLE",
      operation,
      ...decision,
    });
  }

  checkOperation = this.authorizeOperation.bind(this);

  /**
   * Replaces the Keychain value only when the server/C0 authority confirms
   * the replacement. The result deliberately forbids automatic resume and
   * migration; Session issuance remains outside D2.
   */
  async renew(
    input: unknown,
  ): Promise<CredentialRenewalResult> {
    if (this.#renewalPromise !== undefined) {
      return await this.#renewalPromise;
    }

    const renewalPromise = this.runExclusive((queuedBehindExistingOperation) =>
      this.renewImpl(input, queuedBehindExistingOperation),
    );
    this.#renewalPromise = renewalPromise;
    void renewalPromise.then(
      () => {
        if (this.#renewalPromise === renewalPromise) {
          this.#renewalPromise = undefined;
        }
      },
      () => {
        if (this.#renewalPromise === renewalPromise) {
          this.#renewalPromise = undefined;
        }
      },
    );
    return await renewalPromise;
  }

  private async renewImpl(
    input: unknown,
    queuedBehindExistingOperation: boolean,
  ): Promise<CredentialRenewalResult> {
    if (this.#state === "PAUSED" && this.#reauthenticationRequired) {
      const decision = this.paused(this.#reasonCode);
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    const prepared = this.parseReplacementInput(input);
    if (
      queuedBehindExistingOperation &&
      prepared !== undefined &&
      this.#pendingRotation === undefined &&
      this.#state === "AVAILABLE" &&
      !this.#renewalRequired
    ) {
      const decision = this.availableDecision(false);
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    if (this.#pendingRotation !== undefined) {
      if (this.#pendingRotation.operation === "ABORT") {
        const decision = await this.retryPreparedAbort(
          prepared?.restoreGeneration ?? this.#pendingRotation.restoreGeneration,
        );
        if (decision.status !== "AVAILABLE" || prepared === undefined) {
          return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
        }
        return await this.renewPrepared(prepared);
      }
      if (this.#pendingRotation.operation === "RESOLVE") {
        const decision = await this.retryTerminalResolution();
        return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
      }
      return await this.retryPendingFinalization(prepared);
    }

    if (prepared === undefined) {
      const decision = this.paused(reasonForError());
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    return await this.renewPrepared(prepared);
  }

  private async renewPrepared(
    prepared: Readonly<{
      replacementCredential: string;
      restoreGeneration: RestoreGeneration;
    }>,
  ): Promise<CredentialRenewalResult> {

    const current = this.readStoredCredential();
    if ("failure" in current) {
      const decision = this.paused(current.failure);
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }
    const currentDecision = await this.inspectStoredCredential(
      current.credential,
      prepared.restoreGeneration,
      undefined,
      false,
    );
    if (currentDecision.status !== "AVAILABLE") {
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...currentDecision });
    }
    if (!currentDecision.renewalRequired) {
      const decision = this.available(false);
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    const authority = await this.inspectAuthority(
      current.credential,
      prepared.restoreGeneration,
      prepared.replacementCredential,
    );
    if (typeof authority === "string") {
      const decision = this.paused(authority);
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    const parsedRotation = parseAuthorityRotation(authority, [
      current.credential,
      prepared.replacementCredential,
    ]);
    if (parsedRotation.kind === "INVALID") {
      const decision = this.paused(parsedRotation.reasonCode);
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }
    if (parsedRotation.kind === "ABSENT") {
      const decision = this.paused(reasonForError());
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }
    if (parsedRotation.phase !== "PREPARED") {
      const pending = this.createPendingRotation(
        parsedRotation,
        prepared.restoreGeneration,
        "RESOLVE",
        "CREDENTIAL_POLICY_REJECTED",
      );
      const decision = await this.resolveTerminalRotation(
        pending,
        "CREDENTIAL_POLICY_REJECTED",
      );
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }
    if (authority.status !== "CURRENT") {
      const abortFailure = await this.abortPreparedRotation(
        this.createPendingRotation(
          parsedRotation,
          prepared.restoreGeneration,
          "ABORT",
        ),
      );
      const decision = this.paused(
        abortFailure ?? reasonForAuthorityStatus(authority.status),
      );
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    const replacementMetadata = parseAuthorityReplacementMetadata(
      authority,
      prepared.replacementCredential,
    );
    if (typeof replacementMetadata === "string") {
      return await this.abortPreparedRenewalFailure(
        parsedRotation,
        prepared.restoreGeneration,
        replacementMetadata,
      );
    }

    const now = safeNow(this.#now);
    if (now === undefined) {
      return await this.abortPreparedRenewalFailure(
        parsedRotation,
        prepared.restoreGeneration,
        reasonForError(),
      );
    }
    const replacementReason = metadataFailureReason(replacementMetadata, now);
    if (replacementReason !== undefined) {
      return await this.abortPreparedRenewalFailure(
        parsedRotation,
        prepared.restoreGeneration,
        replacementReason,
      );
    }

    let result: KeychainStoreOperationResult;
    try {
      result = this.#store.update(this.#identity, replacementMetadata.value);
    } catch {
      result = { ok: false, status: "PAUSED", reasonCode: reasonForError() };
    }
    if (!isSuccessfulStoreResult(result)) {
      return await this.abortPreparedRenewalFailure(
        parsedRotation,
        prepared.restoreGeneration,
        reasonForStoreResult(result),
      );
    }

    this.#pendingRotation = Object.freeze({
      rotationHandle: parsedRotation.rotationHandle,
      phase: "PENDING_FINALIZE" as const,
      restoreGeneration: prepared.restoreGeneration,
      operation: "FINALIZE" as const,
    });
    const finalizationFailure = await this.finalizeCredentialRevocation(
      this.#pendingRotation,
      replacementMetadata.value,
    );
    if (finalizationFailure !== undefined) {
      const decision = this.paused(finalizationFailure);
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    const decision = this.available(false);
    return Object.freeze({
      outcome: "RENEWED" as const,
      automaticResume: false as const,
      ...decision,
    });
  }

  async reauthenticate(
    input: unknown,
  ): Promise<CredentialReauthenticationResult> {
    return await this.runExclusive(() => this.reauthenticateImpl(input));
  }

  private async reauthenticateImpl(
    input: unknown,
  ): Promise<CredentialReauthenticationResult> {
    if (this.#pendingRotation !== undefined) {
      const decision = this.paused(this.#reasonCode);
      return Object.freeze({
        outcome: "REAUTHENTICATION_REJECTED",
        runnerId: this.#binding.runnerId,
        status: decision.status,
        reasonCode: decision.reasonCode,
        automaticResume: false,
        automaticRunnerMigration: false,
      });
    }

    const prepared = this.parseReplacementInput(input);
    if (prepared === undefined) {
      const reasonCode = reasonForError();
      this.paused(reasonCode);
      return Object.freeze({
        outcome: "REAUTHENTICATION_REJECTED",
        runnerId: this.#binding.runnerId,
        status: "PAUSED",
        reasonCode,
        automaticResume: false,
        automaticRunnerMigration: false,
      });
    }

    const current = this.readStoredCredential();
    if ("failure" in current && current.failure !== "CREDENTIAL_NOT_FOUND") {
      this.paused(current.failure);
      return Object.freeze({
        outcome: "REAUTHENTICATION_REJECTED",
        runnerId: this.#binding.runnerId,
        status: "PAUSED",
        reasonCode: current.failure,
        automaticResume: false,
        automaticRunnerMigration: false,
      });
    }
    const currentCredential = "credential" in current ? current.credential : undefined;
    const authority = await this.inspectAuthority(
      currentCredential,
      prepared.restoreGeneration,
      prepared.replacementCredential,
    );
    if (typeof authority === "string" || authority.status !== "CURRENT") {
      const reasonCode = typeof authority === "string"
        ? authority
        : reasonForAuthorityStatus(authority.status);
      const decision = this.paused(reasonCode);
      return Object.freeze({
        outcome: "REAUTHENTICATION_REJECTED",
        runnerId: this.#binding.runnerId,
        status: decision.status,
        reasonCode: decision.reasonCode,
        automaticResume: false,
        automaticRunnerMigration: false,
      });
    }

    const parsedRotation = parseAuthorityRotation(
      authority,
      currentCredential === undefined
        ? [prepared.replacementCredential]
        : [currentCredential, prepared.replacementCredential],
    );
    if (parsedRotation.kind !== "ABSENT") {
      const decision = this.paused(
        parsedRotation.kind === "INVALID"
          ? parsedRotation.reasonCode
          : reasonForError(),
      );
      return Object.freeze({
        outcome: "REAUTHENTICATION_REJECTED",
        runnerId: this.#binding.runnerId,
        status: decision.status,
        reasonCode: decision.reasonCode,
        automaticResume: false,
        automaticRunnerMigration: false,
      });
    }

    const replacementMetadata = parseAuthorityReplacementMetadata(
      authority,
      prepared.replacementCredential,
    );
    if (typeof replacementMetadata === "string") {
      this.paused(replacementMetadata);
      return Object.freeze({
        outcome: "REAUTHENTICATION_REJECTED",
        runnerId: this.#binding.runnerId,
        status: "PAUSED",
        reasonCode: replacementMetadata,
        automaticResume: false,
        automaticRunnerMigration: false,
      });
    }

    const now = safeNow(this.#now);
    const replacementReason = now === undefined
      ? reasonForError()
      : metadataFailureReason(replacementMetadata, now);
    if (replacementReason !== undefined) {
      this.paused(replacementReason);
      return Object.freeze({
        outcome: "REAUTHENTICATION_REJECTED",
        runnerId: this.#binding.runnerId,
        status: "PAUSED",
        reasonCode: replacementReason,
        automaticResume: false,
        automaticRunnerMigration: false,
      });
    }

    if (
      !(
        "credential" in current &&
        current.credential === replacementMetadata.value
      )
    ) {
      let result: KeychainStoreOperationResult;
      try {
        result = "credential" in current
          ? this.#store.update(this.#identity, replacementMetadata.value)
          : this.#store.save(this.#identity, replacementMetadata.value);
      } catch {
        result = { ok: false, status: "PAUSED", reasonCode: reasonForError() };
      }
      if (!isSuccessfulStoreResult(result)) {
        const reasonCode = reasonForStoreResult(result);
        this.paused(reasonCode);
        return Object.freeze({
          outcome: "REAUTHENTICATION_REJECTED",
          runnerId: this.#binding.runnerId,
          status: "PAUSED",
          reasonCode,
          automaticResume: false,
          automaticRunnerMigration: false,
        });
      }
    }

    this.available(false);
    return Object.freeze({
      outcome: "REAUTHENTICATED",
      runnerId: this.#binding.runnerId,
      status: "AVAILABLE",
      automaticResume: false,
      automaticRunnerMigration: false,
    });
  }

  private parseReplacementInput(
    value: unknown,
  ): { replacementCredential: string; restoreGeneration: RestoreGeneration } | undefined {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      return undefined;
    }
    try {
      const keys = Reflect.ownKeys(value);
      if (
        keys.length !== 2 ||
        !keys.every(
          (key) =>
            typeof key === "string" &&
            (key === "metadata" || key === "restoreGeneration"),
        )
      ) {
        return undefined;
      }
      const metadata = readOwnValue(value, "metadata");
      if (
        typeof metadata !== "object" ||
        metadata === null ||
        Array.isArray(metadata) ||
        !hasOnlyOwnKeys(metadata, ["value", "issuedAt", "expiresAt"])
      ) {
        return undefined;
      }
      const restoreGeneration = parseRestoreGeneration(
        readOwnValue(value, "restoreGeneration"),
      );
      const replacementCredential = parseDeviceCredential(
        readOwnValue(metadata, "value"),
      );
      return { replacementCredential, restoreGeneration };
    } catch {
      return undefined;
    }
  }
}

export const CredentialLifecycleManager = CredentialLifecycle;
