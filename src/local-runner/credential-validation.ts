import {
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
import type {
  CredentialAuthorityDecision,
  CredentialAuthorityStatus,
  CredentialLifecycleAuthority,
  CredentialLifecycleOperation,
  CredentialLifecycleStore,
  CredentialRotationHandle,
  CredentialRotationPhase,
} from "./credential-lifecycle.js";

const PROTECTED_OPERATION_SET = new Set<string>([
  "TASK",
  "RESULT",
  "EVENT",
  "ARTIFACT",
  "GIT_OPERATION_REPORT",
]);

export function isAuthority(value: unknown): value is CredentialLifecycleAuthority {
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

export function isStore(value: unknown): value is CredentialLifecycleStore {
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

export function safeNow(now: () => Date): Date | undefined {
  try {
    const value = now();
    const timestamp = Date.prototype.getTime.call(value);
    return Number.isFinite(timestamp) ? new Date(timestamp) : undefined;
  } catch {
    return undefined;
  }
}

export function isCredentialOperation(value: unknown): value is CredentialLifecycleOperation {
  return typeof value === "string" && PROTECTED_OPERATION_SET.has(value);
}

export function parseBinding(value: unknown): RunnerCredentialBinding {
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

export function isAuthorityDecision(value: unknown): value is CredentialAuthorityDecision {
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

export function isSuccessfulStoreResult(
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

export function hasOnlyOwnKeys(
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

export function readOwnValue(value: object, key: string): unknown {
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

export function readOptionalOwnValue(value: object, key: string): OptionalOwnValue {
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

export function isSafeRotationHandle(value: unknown): value is CredentialRotationHandle {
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

export function isRotationPhase(value: unknown): value is CredentialRotationPhase {
  return (
    value === "PREPARED" ||
    value === "PENDING_FINALIZE"
  );
}

export type ParsedRotation =
  | { kind: "ABSENT" }
  | {
      kind: "PRESENT";
      rotationHandle: CredentialRotationHandle;
      phase: CredentialRotationPhase;
    }
  | { kind: "INVALID"; reasonCode: CredentialReasonCode };

export function parseAuthorityRotation(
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

export function reasonForAuthorityStatus(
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

export function reasonForStoreResult(
  result: KeychainStoreGetResult | KeychainStoreOperationResult,
): CredentialReasonCode {
  if (result.ok) {
    throw new Error("Successful Keychain result has no failure reason.");
  }
  return result.reasonCode;
}

export function reasonForError(): CredentialReasonCode {
  return "CREDENTIAL_UNAVAILABLE";
}

export function isTransientCredentialFailure(
  reasonCode: CredentialReasonCode,
): boolean {
  return (
    reasonCode === "CREDENTIAL_ACCESS_DENIED" ||
    reasonCode === "CREDENTIAL_UNAVAILABLE"
  );
}

export function isWithinRenewalWindow(
  metadata: DeviceCredential,
  now: Date,
): boolean {
  return (
    now.getTime() >=
    metadata.expiresAt.getTime() -
      DEVICE_CREDENTIAL_RENEWAL_WINDOW_MS
  );
}

export function metadataFailureReason(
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

export function parseAuthorityMetadata(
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

export function parseAuthorityReplacementMetadata(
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
