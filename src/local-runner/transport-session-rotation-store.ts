import type { CredentialRotationPhase } from "./credential-lifecycle.js";
import type {
  RestoreGeneration,
  RunnerId,
} from "@/src/awop-protocol/contracts";

export type RunnerTransportRotationStatus =
  | "ACTIVE"
  | "FINALIZED"
  | "ABORTED"
  | "RESOLVED";

/**
 * Only transaction identifiers and binding context cross this journal
 * boundary. Credential plaintext and replacement metadata are intentionally
 * absent from the record shape.
 */
export type RunnerTransportRotationRecord = Readonly<{
  runnerId: RunnerId;
  controlServerOrigin: string;
  rotationHandle: string;
  phase: CredentialRotationPhase;
  restoreGeneration: RestoreGeneration;
  status: RunnerTransportRotationStatus;
  verifyRequestId: string;
  finalizeRequestId: string;
  abortRequestId: string;
  resolveRequestId: string;
}>;

/**
 * Server-backed persistence is injected at this boundary. The in-memory
 * implementation is useful for a process-local contract test; production
 * composition supplies the durable Server transaction store.
 */
export interface RunnerTransportRotationStore {
  readActive(runnerId: RunnerId): RunnerTransportRotationRecord | undefined;
  read(
    runnerId: RunnerId,
    rotationHandle: string,
  ): RunnerTransportRotationRecord | undefined;
  /** Implementations must preserve one ACTIVE handle per Runner atomically. */
  write(record: RunnerTransportRotationRecord): void;
}

export class InMemoryRunnerTransportRotationStore
  implements RunnerTransportRotationStore
{
  readonly #records = new Map<
    RunnerId,
    Map<string, RunnerTransportRotationRecord>
  >();

  readActive(runnerId: RunnerId): RunnerTransportRotationRecord | undefined {
    const records = this.#records.get(runnerId);
    if (records === undefined) return undefined;
    for (const record of records.values()) {
      if (record.status === "ACTIVE") return record;
    }
    return undefined;
  }

  read(
    runnerId: RunnerId,
    rotationHandle: string,
  ): RunnerTransportRotationRecord | undefined {
    return this.#records.get(runnerId)?.get(rotationHandle);
  }

  write(record: RunnerTransportRotationRecord): void {
    const existingRecords = this.#records.get(record.runnerId);
    if (record.status === "ACTIVE" && existingRecords !== undefined) {
      for (const existing of existingRecords.values()) {
        if (
          existing.status === "ACTIVE" &&
          existing.rotationHandle !== record.rotationHandle
        ) {
          throw new Error("Conflicting active rotation fixture.");
        }
      }
    }
    const records =
      existingRecords ?? new Map<string, RunnerTransportRotationRecord>();
    if (existingRecords === undefined) {
      this.#records.set(record.runnerId, records);
    }
    records.set(record.rotationHandle, Object.freeze({ ...record }));
  }
}
