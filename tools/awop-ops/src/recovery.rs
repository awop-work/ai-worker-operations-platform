use serde::Deserialize;
use serde_json::{Value, json};
use std::io::Read;

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
enum MigrationState {
    Known,
    Unknown,
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
enum Compatibility {
    Compatible,
    Incompatible,
    Unknown,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Recovery {
    migration_state: MigrationState,
    prior_release_compatibility: Compatibility,
    application_only_failure: bool,
    data_preserving_forward_fix_possible: bool,
    restore_candidate_verified: bool,
    restore_required: bool,
}

impl Recovery {
    fn decision(self) -> Value {
        use Compatibility::*;
        let (action, reason) = match (self.migration_state, self.prior_release_compatibility) {
            (MigrationState::Unknown, _) => ("continue-stopped", "migration-state-unknown"),
            (_, Unknown) => ("continue-stopped", "compatibility-unknown"),
            (_, Compatible) if self.application_only_failure => {
                ("application-rollback", "prior-release-compatible")
            }
            (_, Incompatible) if self.data_preserving_forward_fix_possible => {
                ("forward-fix", "preserve-data")
            }
            (_, Incompatible) if self.restore_required && self.restore_candidate_verified => {
                ("backup-restore", "verified-restore-required")
            }
            _ => ("continue-stopped", "no-safe-recovery"),
        };
        json!({ "action": action, "reason": reason })
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Backup {
    generation_id: String,
    target_release: String,
    migration_version: String,
    status: String,
    integrity_verified: bool,
    restore_candidate: bool,
    database_snapshot: bool,
    artifact_payload: bool,
    checksum: bool,
    deletion_record: bool,
    same_consistency_point: bool,
    synthetic: bool,
}

impl Backup {
    fn eligible(self) -> bool {
        [
            &self.generation_id,
            &self.target_release,
            &self.migration_version,
        ]
        .iter()
        .all(|value| {
            !value
                .trim_matches(|c: char| c.is_whitespace() || c == '\u{feff}')
                .is_empty()
        }) && self.status == "SUCCEEDED"
            && self.integrity_verified
            && self.restore_candidate
            && self.database_snapshot
            && self.artifact_payload
            && self.checksum
            && self.deletion_record
            && self.same_consistency_point
            && !self.synthetic
    }
}

pub fn evaluate(command: &str, input: impl Read) -> Result<Value, String> {
    match command {
        "recovery-decision" => serde_json::from_reader(input).map(Recovery::decision),
        "backup-gate" => {
            serde_json::from_reader(input).map(|backup: Backup| Value::Bool(backup.eligible()))
        }
        _ => unreachable!(),
    }
    .map_err(|_| "Invalid recovery evidence JSON.".into())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn recovery_order_preserves_unknown_state_and_keeps_restore_last() {
        let mut input = json!({"migrationState":"unknown","priorReleaseCompatibility":"compatible","applicationOnlyFailure":true,"dataPreservingForwardFixPossible":true,"restoreCandidateVerified":true,"restoreRequired":true});
        let decision = |v: &Value| {
            serde_json::from_value::<Recovery>(v.clone())
                .unwrap()
                .decision()
        };
        assert_eq!(decision(&input)["reason"], "migration-state-unknown");
        input["migrationState"] = json!("known");
        assert_eq!(decision(&input)["action"], "application-rollback");
        input["applicationOnlyFailure"] = json!(false);
        assert_eq!(decision(&input)["reason"], "no-safe-recovery");
        input["priorReleaseCompatibility"] = json!("unknown");
        assert_eq!(decision(&input)["reason"], "compatibility-unknown");
        input["priorReleaseCompatibility"] = json!("incompatible");
        assert_eq!(decision(&input)["action"], "forward-fix");
        input["dataPreservingForwardFixPossible"] = json!(false);
        assert_eq!(decision(&input)["action"], "backup-restore");
        input["restoreCandidateVerified"] = json!(false);
        assert_eq!(decision(&input)["action"], "continue-stopped");
    }
    #[test]
    fn backup_requires_all_evidence_at_a_single_real_consistency_point() {
        let base = json!({"generationId":"id","targetRelease":"release","migrationVersion":"version","status":"SUCCEEDED",
            "integrityVerified":true,"restoreCandidate":true,"databaseSnapshot":true,"artifactPayload":true,
            "checksum":true,"deletionRecord":true,"sameConsistencyPoint":true,"synthetic":false});
        let gate = |v: Value| serde_json::from_value::<Backup>(v).unwrap().eligible();
        assert!(gate(base.clone()));
        for (key, v) in base.as_object().unwrap() {
            let mut changed = base.clone();
            changed[key] = match v {
                Value::Bool(value) => json!(!value),
                _ => json!(" "),
            };
            assert!(!gate(changed), "{key}");
        }
    }
}
