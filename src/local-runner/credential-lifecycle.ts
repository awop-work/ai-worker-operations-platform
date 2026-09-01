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

/**
 * C0 or the server supplies this authority. D2 never authenticates a
 * binding, a credential, a Project, or a Restore Generation itself.
 */
export interface CredentialLifecycleAuthority {
  inspect(input: CredentialAuthorityInput): CredentialAuthorityDecision;
  verifyReplacement(
    input: CredentialAuthorityReplacementInput,
  ): CredentialAuthorityDecision;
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
  ): boolean;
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

export type CredentialAuthorityDecision = Readonly<{
  status: CredentialAuthorityStatus;
  metadata?: unknown;
  /** Present only when the server has a durable, unfinished rotation. */
  rotationHandle?: unknown;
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
      typeof Reflect.get(value, "finalizeCredentialRevocation") === "function"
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

type ParsedRotationHandle =
  | { kind: "ABSENT" }
  | { kind: "PRESENT"; value: CredentialRotationHandle }
  | { kind: "INVALID"; reasonCode: CredentialReasonCode };

function parseAuthorityRotationHandle(
  decision: CredentialAuthorityDecision,
  disallowedCredentials: readonly string[] = [],
): ParsedRotationHandle {
  const raw = readOptionalOwnValue(decision, "rotationHandle");
  if (!raw.present) {
    return { kind: "ABSENT" };
  }
  return isSafeRotationHandle(raw.value) &&
    !disallowedCredentials.includes(raw.value)
    ? { kind: "PRESENT", value: raw.value }
    : { kind: "INVALID", reasonCode: reasonForError() };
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

function parseAuthorityReplacementMetadata(
  decision: CredentialAuthorityDecision,
  replacementCredential: string,
): DeviceCredential | CredentialReasonCode {
  let rawMetadata: unknown;
  try {
    rawMetadata = Reflect.get(decision, "metadata");
  } catch {
    return reasonForError();
  }
  if (rawMetadata === undefined) {
    return reasonForError();
  }

  let metadata: DeviceCredential;
  try {
    metadata = parseDeviceCredentialMetadata(rawMetadata);
  } catch {
    return reasonForError();
  }
  return metadata.value === replacementCredential
    ? metadata
    : "CREDENTIAL_REVOKED";
}

type PendingCredentialRotation = Readonly<{
  rotationHandle: CredentialRotationHandle;
  restoreGeneration: RestoreGeneration;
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

  private inspectAuthority(
    credential: string | undefined,
    restoreGeneration: unknown,
    replacementCredential?: string,
  ): CredentialAuthorityDecision | CredentialReasonCode {
    let generation: RestoreGeneration;
    try {
      generation = parseRestoreGeneration(restoreGeneration);
    } catch {
      return reasonForError();
    }

    let decision: unknown;
    try {
      decision = replacementCredential === undefined
        ? this.#authority.inspect({
            binding: this.#binding,
            credential,
            restoreGeneration: generation,
          })
        : this.#authority.verifyReplacement({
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

  private decisionFromAuthority(
    decision: CredentialAuthorityDecision | CredentialReasonCode,
  ): CredentialLifecycleDecision | undefined {
    if (typeof decision === "string") {
      return this.paused(decision);
    }
    if (decision.status !== "CURRENT") {
      return this.paused(reasonForAuthorityStatus(decision.status));
    }
    return undefined;
  }

  /**
   * Reads the D1 Keychain item and asks the injected authority for the
   * authenticated currentness, permission, and generation decision.
   */
  inspect(restoreGeneration: unknown): CredentialLifecycleDecision {
    if (this.#pendingRotation !== undefined || this.#reauthenticationRequired) {
      return this.paused(this.#reasonCode);
    }
    const stored = this.readStoredCredential();
    if ("failure" in stored) {
      return this.paused(stored.failure);
    }

    return this.inspectStoredCredential(stored.credential, restoreGeneration);
  }

  private inspectStoredCredential(
    credential: string,
    restoreGeneration: unknown,
    expectedPendingRotation?: PendingCredentialRotation,
  ): CredentialLifecycleDecision {
    const authority = this.inspectAuthority(credential, restoreGeneration);
    const rejected = this.decisionFromAuthority(authority);
    if (rejected !== undefined) {
      return rejected;
    }
    if (typeof authority === "string" || authority.metadata === undefined) {
      return this.paused(reasonForError());
    }

    const now = safeNow(this.#now);
    if (now === undefined) {
      return this.paused(reasonForError());
    }

    let metadata: DeviceCredential;
    try {
      metadata = parseDeviceCredentialMetadata(authority.metadata);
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

    const parsedRotationHandle = parseAuthorityRotationHandle(authority, [
      credential,
    ]);
    if (parsedRotationHandle.kind === "INVALID") {
      return this.paused(parsedRotationHandle.reasonCode);
    }

    if (expectedPendingRotation !== undefined) {
      if (parsedRotationHandle.kind === "ABSENT") {
        return this.paused(reasonForError());
      }
      if (
        parsedRotationHandle.value !== expectedPendingRotation.rotationHandle
      ) {
        return this.paused("CREDENTIAL_POLICY_REJECTED");
      }
      const finalizationFailure = this.finalizeCredentialRevocation(
        expectedPendingRotation,
        credential,
      );
      if (finalizationFailure !== undefined) {
        return this.paused(finalizationFailure);
      }
      return this.available(isWithinRenewalWindow(metadata, now));
    }

    if (parsedRotationHandle.kind === "PRESENT") {
      let generation: RestoreGeneration;
      try {
        generation = parseRestoreGeneration(restoreGeneration);
      } catch {
        return this.paused(reasonForError());
      }
      const pendingRotation = Object.freeze({
        rotationHandle: parsedRotationHandle.value,
        restoreGeneration: generation,
      });
      this.#pendingRotation = pendingRotation;
      const finalizationFailure = this.finalizeCredentialRevocation(
        pendingRotation,
        credential,
      );
      if (finalizationFailure !== undefined) {
        return this.paused(finalizationFailure);
      }
    }

    return this.available(isWithinRenewalWindow(metadata, now));
  }

  private finalizeCredentialRevocation(
    pending: PendingCredentialRotation,
    currentCredential: string,
  ): CredentialReasonCode | undefined {
    let accepted: unknown;
    try {
      accepted = this.#authority.finalizeCredentialRevocation({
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

  private retryPendingRevocation(
    prepared: Readonly<{
      replacementCredential: string;
      restoreGeneration: RestoreGeneration;
    }>,
  ): CredentialRenewalResult {
    const pending = this.#pendingRotation;
    if (pending === undefined) {
      throw new Error("Pending credential rotation is unavailable.");
    }

    if (prepared.restoreGeneration !== pending.restoreGeneration) {
      const decision = this.paused("CREDENTIAL_POLICY_REJECTED");
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    const current = this.readStoredCredential();
    if ("failure" in current) {
      const decision = this.paused(current.failure);
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    if (current.credential !== prepared.replacementCredential) {
      const decision = this.paused("CREDENTIAL_POLICY_REJECTED");
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    const decision = this.inspectStoredCredential(
      current.credential,
      prepared.restoreGeneration,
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

  /**
   * A single gate for Task, Result, Event, Artifact and Git reports. It has
   * no side effect and cannot authorize a transport or a Project operation.
   */
  authorizeOperation(
    operation: unknown,
    restoreGeneration: unknown,
  ): CredentialOperationDecision {
    if (!isCredentialOperation(operation)) {
      const decision = this.paused("CREDENTIAL_POLICY_REJECTED");
      return Object.freeze({
        accepted: false as const,
        operation: "TASK" as const,
        ...decision,
      });
    }
    const decision = this.inspect(restoreGeneration);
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
  renew(
    input: unknown,
  ): CredentialRenewalResult {
    if (this.#state === "PAUSED" && this.#reauthenticationRequired) {
      const decision = this.paused(this.#reasonCode);
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    const prepared = this.parseReplacementInput(input);
    if (prepared === undefined) {
      const decision = this.paused(reasonForError());
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    if (this.#pendingRotation !== undefined) {
      return this.retryPendingRevocation(prepared);
    }

    const current = this.readStoredCredential();
    if ("failure" in current) {
      const decision = this.paused(current.failure);
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }
    const currentDecision = this.inspectStoredCredential(
      current.credential,
      prepared.restoreGeneration,
    );
    if (currentDecision.status !== "AVAILABLE") {
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...currentDecision });
    }
    if (!currentDecision.renewalRequired) {
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...currentDecision });
    }

    const authority = this.inspectAuthority(
      current.credential,
      prepared.restoreGeneration,
      prepared.replacementCredential,
    );
    const rejected = this.decisionFromAuthority(authority);
    if (rejected !== undefined) {
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...rejected });
    }
    if (typeof authority === "string" || authority.status !== "CURRENT") {
      const decision = this.paused(reasonForError());
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    const replacementMetadata = parseAuthorityReplacementMetadata(
      authority,
      prepared.replacementCredential,
    );
    if (typeof replacementMetadata === "string") {
      const decision = this.paused(replacementMetadata);
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    const now = safeNow(this.#now);
    if (now === undefined) {
      const decision = this.paused(reasonForError());
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }
    const replacementReason = metadataFailureReason(replacementMetadata, now);
    if (replacementReason !== undefined) {
      const decision = this.paused(replacementReason);
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    const parsedRotationHandle = parseAuthorityRotationHandle(authority, [
      current.credential,
      prepared.replacementCredential,
    ]);
    if (parsedRotationHandle.kind === "INVALID") {
      const decision = this.paused(parsedRotationHandle.reasonCode);
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }
    if (parsedRotationHandle.kind === "ABSENT") {
      const decision = this.paused(reasonForError());
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    let result: KeychainStoreOperationResult;
    try {
      result = this.#store.update(this.#identity, replacementMetadata.value);
    } catch {
      const decision = this.paused(reasonForError());
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }
    if (!isSuccessfulStoreResult(result)) {
      const decision = this.paused(reasonForStoreResult(result));
      return Object.freeze({ outcome: "NOT_RENEWED" as const, ...decision });
    }

    this.#pendingRotation = Object.freeze({
      rotationHandle: parsedRotationHandle.value,
      restoreGeneration: prepared.restoreGeneration,
    });
    const finalizationFailure = this.finalizeCredentialRevocation(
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

  reauthenticate(input: unknown): CredentialReauthenticationResult {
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
    const authority = this.inspectAuthority(
      currentCredential,
      prepared.restoreGeneration,
      prepared.replacementCredential,
    );
    const rejected = this.decisionFromAuthority(authority);
    if (rejected !== undefined) {
      return Object.freeze({
        outcome: "REAUTHENTICATION_REJECTED",
        runnerId: this.#binding.runnerId,
        status: rejected.status,
        reasonCode: rejected.reasonCode,
        automaticResume: false,
        automaticRunnerMigration: false,
      });
    }
    if (typeof authority === "string" || authority.status !== "CURRENT") {
      const reasonCode = typeof authority === "string"
        ? authority
        : reasonForAuthorityStatus(authority.status);
      return Object.freeze({
        outcome: "REAUTHENTICATION_REJECTED",
        runnerId: this.#binding.runnerId,
        status: "PAUSED",
        reasonCode,
        automaticResume: false,
        automaticRunnerMigration: false,
      });
    }

    const parsedRotationHandle = parseAuthorityRotationHandle(
      authority,
      currentCredential === undefined
        ? [prepared.replacementCredential]
        : [currentCredential, prepared.replacementCredential],
    );
    if (parsedRotationHandle.kind !== "ABSENT") {
      const decision = this.paused(
        parsedRotationHandle.kind === "INVALID"
          ? parsedRotationHandle.reasonCode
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
