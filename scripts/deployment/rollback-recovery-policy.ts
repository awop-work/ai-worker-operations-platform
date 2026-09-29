export type RecoveryDecisionInput = {
  migrationState: "known" | "unknown";
  priorReleaseCompatibility: "compatible" | "incompatible" | "unknown";
  applicationOnlyFailure: boolean;
  dataPreservingForwardFixPossible: boolean;
  restoreCandidateVerified: boolean;
  restoreRequired: boolean;
};

export type RecoveryDecision =
  | { action: "continue-stopped"; reason: "migration-state-unknown" | "compatibility-unknown" | "no-safe-recovery" }
  | { action: "application-rollback"; reason: "prior-release-compatible" }
  | { action: "forward-fix"; reason: "preserve-data" }
  | { action: "backup-restore"; reason: "verified-restore-required" };

export function decideRecovery(input: RecoveryDecisionInput): RecoveryDecision {
  if (input.migrationState === "unknown") {
    return { action: "continue-stopped", reason: "migration-state-unknown" };
  }

  if (input.priorReleaseCompatibility === "unknown") {
    return { action: "continue-stopped", reason: "compatibility-unknown" };
  }

  if (input.priorReleaseCompatibility === "compatible") {
    return input.applicationOnlyFailure
      ? { action: "application-rollback", reason: "prior-release-compatible" }
      : { action: "continue-stopped", reason: "no-safe-recovery" };
  }

  if (input.dataPreservingForwardFixPossible) {
    return { action: "forward-fix", reason: "preserve-data" };
  }

  if (input.restoreCandidateVerified && input.restoreRequired) {
    return { action: "backup-restore", reason: "verified-restore-required" };
  }

  return { action: "continue-stopped", reason: "no-safe-recovery" };
}

export type IncompatibleMigrationBackup = {
  generationId: string;
  targetRelease: string;
  migrationVersion: string;
  status: "SUCCEEDED" | "FAILED" | "RUNNING";
  integrityVerified: boolean;
  restoreCandidate: boolean;
  databaseSnapshot: boolean;
  artifactPayload: boolean;
  checksum: boolean;
  deletionRecord: boolean;
  sameConsistencyPoint: boolean;
  synthetic: boolean;
};

export function meetsIncompatibleMigrationBackupGate(backup: IncompatibleMigrationBackup): boolean {
  return backup.generationId.trim().length > 0
    && backup.targetRelease.trim().length > 0
    && backup.migrationVersion.trim().length > 0
    && backup.status === "SUCCEEDED"
    && backup.integrityVerified
    && backup.restoreCandidate
    && backup.databaseSnapshot
    && backup.artifactPayload
    && backup.checksum
    && backup.deletionRecord
    && backup.sameConsistencyPoint
    && !backup.synthetic;
}
