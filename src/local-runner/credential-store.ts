import {
  parseDeviceCredential,
  createKeychainItemIdentity,
  type CredentialReasonCode,
} from "./credential-contract.js";
import type {
  CredentialLifecycleStore,
} from "./credential-lifecycle.js";
import type {
  KeychainStoreGetResult,
} from "./keychain-credential-store.js";
import {
  reasonForError,
  reasonForStoreResult,
} from "./credential-validation.js";

export function readStoredCredential(
  store: CredentialLifecycleStore,
  identity: ReturnType<typeof createKeychainItemIdentity>,
):
  | { credential: string }
  | { failure: CredentialReasonCode } {
  let result: KeychainStoreGetResult;
  try {
    result = store.get(identity);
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
