import type { CredentialReasonCode } from "./credential-contract.js";
import type {
  ParsedRotation,
} from "./credential-validation.js";
import type { CredentialRotationPhase } from "./credential-lifecycle.js";
import type { RestoreGeneration } from "@/src/awop-protocol/contracts";

export type PendingCredentialRotationOperation =
  | "ABORT"
  | "FINALIZE"
  | "RESOLVE";

export type PendingCredentialRotation = Readonly<{
  rotationHandle: string;
  phase: CredentialRotationPhase;
  restoreGeneration: RestoreGeneration;
  operation: PendingCredentialRotationOperation;
  terminalReasonCode?: CredentialReasonCode;
}>;

export function createPendingRotation(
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

export function withPendingOperation(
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
