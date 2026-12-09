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

pub fn record_command(command: &str, args: &[String], input: impl Read) -> Result<String, String> {
    match (command, args) {
        ("release-record-status", []) => {
            let record: Value = serde_json::from_reader(input)
                .map_err(|_| "Invalid release record JSON.".to_string())?;
            if record.is_null() {
                return Err("Invalid release record JSON.".into());
            }
            if record.is_null() {
                return Err("Invalid release record.".into());
            }
            Ok(if record["status"] == "succeeded" { "succeeded" } else { "" }.into())
        }
        ("verify-prior-release", [environment, release_id, target, compatible])
            if environment == "staging" || environment == "production" =>
        {
            let record: Value = serde_json::from_reader(input)
                .map_err(|_| "Invalid prior release record.".to_string())?;
            let runtime = verify_prior_release(&record, environment, release_id, target, compatible)
                .ok_or_else(|| "Invalid prior release record.".to_string())?;
            Ok(format!("{runtime}\n"))
        }
        _ => Err("Usage: verify-prior-release <staging|production> <release-id> <target> <migration-compatible> | release-record-status".into()),
    }
}

fn verify_prior_release<'a>(
    record: &'a Value,
    environment: &str,
    release_id: &str,
    target: &str,
    compatible: &str,
) -> Option<&'a str> {
    let commit = record.get("application")?.get("commit")?.as_str()?;
    let digest = record.get("artifactDigest")?.as_str()?;
    let is_hex = |value: &str, length| {
        value.len() == length
            && value
                .bytes()
                .all(|c| c.is_ascii_digit() || (b'a'..=b'f').contains(&c))
    };
    if !is_hex(commit, 40) || !is_hex(digest, 64) {
        return None;
    }
    let source = format!("{target}-{}", &commit[..12]);
    if record["environment"] != environment
        || record["status"] != "succeeded"
        || record["currentStage"] != "release-success"
        || record["stages"]["release-success"] != "succeeded"
        || record["releaseId"] != release_id
        || record["target"] != target
        || record["sourceReleaseId"] != source
        || release_id != format!("{source}-{}", &digest[..16])
    {
        return None;
    }
    if target == "control-plane" {
        let migration = &record["migration"];
        if compatible != "true"
            || migration["postMigrationStatus"] != "up-to-date"
            || !matches!(
                migration["appliedMigrations"]["status"].as_str(),
                Some("none" | "applied")
            )
            || !migration["appliedMigrations"]["names"].is_array()
        {
            return None;
        }
    }
    let runtime = match record.get("runtime") {
        None => "node",
        Some(value) => value.as_str()?,
    };
    match (target, runtime) {
        ("web", "node") | ("control-plane", "rust") => Some(runtime),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;
    use std::process::{Command, Stdio};

    #[test]
    fn record_commands_are_dispatched_through_the_cli() {
        let executable = std::env::current_exe()
            .unwrap()
            .parent()
            .unwrap()
            .parent()
            .unwrap()
            .join("awop-ops");
        let invoke = |args: &[&str], input: &str| {
            let mut child = Command::new(&executable)
                .args(args)
                .stdin(Stdio::piped())
                .stdout(Stdio::piped())
                .stderr(Stdio::piped())
                .spawn()
                .unwrap();
            child
                .stdin
                .take()
                .unwrap()
                .write_all(input.as_bytes())
                .unwrap();
            child.wait_with_output().unwrap()
        };
        let release = "control-plane-aaaaaaaaaaaa-bbbbbbbbbbbbbbbb";
        for environment in ["staging", "production"] {
            let record = json!({"environment":environment,"status":"succeeded","currentStage":"release-success",
                "releaseId":release,"sourceReleaseId":"control-plane-aaaaaaaaaaaa","artifactDigest":"b".repeat(64),
                "target":"control-plane","runtime":"rust","application":{"commit":"a".repeat(40)},"stages":{"release-success":"succeeded"},
                "migration":{"postMigrationStatus":"up-to-date","appliedMigrations":{"status":"none","names":[]}}});
            let args = [
                "verify-prior-release",
                environment,
                release,
                "control-plane",
                "true",
            ];
            let output = invoke(&args, &record.to_string());
            assert!(output.status.success());
            assert_eq!(output.stdout, b"rust\n");
            let bad = invoke(&args, "{");
            assert!(!bad.status.success());
            assert!(bad.stdout.is_empty());
        }
        for (input, expected) in [
            (r#"{"status":"succeeded"}"#, "succeeded"),
            (r#"{"status":"failed"}"#, ""),
        ] {
            let output = invoke(&["release-record-status"], input);
            assert!(output.status.success());
            assert_eq!(output.stdout, expected.as_bytes());
        }
        assert!(!invoke(&["release-record-status"], "{").status.success());
        assert!(!invoke(&["release-record-status"], "null").status.success());
    }

    #[test]
    fn prior_release_cases_for_both_environments() {
        let commit = "a".repeat(40);
        let digest = "b".repeat(64);
        let release = format!("control-plane-{}-{}", &commit[..12], &digest[..16]);
        for environment in ["staging", "production"] {
            let record = json!({"environment": environment, "status":"succeeded", "currentStage":"release-success",
                "releaseId":release, "sourceReleaseId":"control-plane-aaaaaaaaaaaa", "artifactDigest":digest,
                "target":"control-plane", "runtime":"rust", "application":{"commit":commit}, "stages":{"release-success":"succeeded"},
                "migration":{"postMigrationStatus":"up-to-date", "appliedMigrations":{"status":"none", "names":[]}}});
            let args = |compatibility: &str| {
                vec![
                    environment.into(),
                    release.clone(),
                    "control-plane".into(),
                    compatibility.into(),
                ]
            };
            let run = |value: &Value, compatibility: &str| {
                record_command(
                    "verify-prior-release",
                    &args(compatibility),
                    value.to_string().as_bytes(),
                )
            };
            assert_eq!(run(&record, "true").unwrap(), "rust\n");
            let mut changed = record.clone();
            changed.as_object_mut().unwrap().remove("runtime");
            assert!(run(&changed, "true").is_err());
            changed["runtime"] = json!("node");
            assert!(run(&changed, "true").is_err());
            changed["runtime"] = json!("other");
            assert!(run(&changed, "true").is_err());
            changed = record.clone();
            changed["migration"]["appliedMigrations"] = json!({"status":"applied", "names":[1,1]});
            assert!(run(&changed, "true").is_ok());
            for (path, value) in [
                ("environment", json!("other")),
                ("status", json!("failed")),
                ("currentStage", json!("other")),
                ("stages", json!({})),
                ("sourceReleaseId", json!("different")),
                ("releaseId", json!("different")),
                ("target", json!("web")),
                ("application", json!({"commit":"c".repeat(40)})),
                ("artifactDigest", json!("c".repeat(64))),
                ("runtime", Value::Null),
                (
                    "migration",
                    json!({"postMigrationStatus":"up-to-date", "appliedMigrations":{"status":"unknown", "names":[]}}),
                ),
                (
                    "migration",
                    json!({"postMigrationStatus":"up-to-date", "appliedMigrations":{"status":"none"}}),
                ),
            ] {
                let mut changed = record.clone();
                changed[path] = value;
                assert!(run(&changed, "true").is_err(), "{environment}: {path}");
            }
            assert!(run(&record, "false").is_err());
            assert!(
                record_command("verify-prior-release", &args("true"), b"{".as_slice()).is_err()
            );
            assert!(
                record_command("verify-prior-release", &[], record.to_string().as_bytes()).is_err()
            );
            let mut web = record.clone();
            web.as_object_mut().unwrap().remove("runtime");
            web["target"] = json!("web");
            web["sourceReleaseId"] = json!("web-aaaaaaaaaaaa");
            web["releaseId"] = json!("web-aaaaaaaaaaaa-bbbbbbbbbbbbbbbb");
            web["migration"] = Value::Null;
            let web_args = vec![
                environment.into(),
                "web-aaaaaaaaaaaa-bbbbbbbbbbbbbbbb".into(),
                "web".into(),
                "false".into(),
            ];
            assert_eq!(
                record_command(
                    "verify-prior-release",
                    &web_args,
                    web.to_string().as_bytes()
                )
                .unwrap(),
                "node\n"
            );
            web["runtime"] = json!("rust");
            assert!(
                record_command(
                    "verify-prior-release",
                    &web_args,
                    web.to_string().as_bytes()
                )
                .is_err()
            );
        }
    }

    #[test]
    fn status_distinguishes_success_failure_and_invalid_json() {
        let status = |input: &str| record_command("release-record-status", &[], input.as_bytes());
        assert_eq!(status(r#"{"status":"succeeded"}"#).unwrap(), "succeeded");
        assert_eq!(status(r#"{"status":"failed"}"#).unwrap(), "");
        assert_eq!(status("{}").unwrap(), "");
        assert!(status("{").is_err());
        assert!(status("null").is_err());
    }

    #[test]
    fn recovery_and_backup_gates_preserve_safety_order() {
        let mut recovery = json!({"migrationState":"unknown","priorReleaseCompatibility":"compatible","applicationOnlyFailure":true,"dataPreservingForwardFixPossible":true,"restoreCandidateVerified":true,"restoreRequired":true});
        let decide = |v: &Value| evaluate("recovery-decision", v.to_string().as_bytes()).unwrap();
        assert_eq!(decide(&recovery)["reason"], "migration-state-unknown");
        recovery["migrationState"] = json!("known");
        assert_eq!(decide(&recovery)["action"], "application-rollback");
        recovery["priorReleaseCompatibility"] = json!("incompatible");
        assert_eq!(decide(&recovery)["action"], "forward-fix");
        recovery["dataPreservingForwardFixPossible"] = json!(false);
        assert_eq!(decide(&recovery)["action"], "backup-restore");
        let backup = json!({"generationId":"id","targetRelease":"release","migrationVersion":"version","status":"SUCCEEDED", "integrityVerified":true,"restoreCandidate":true,"databaseSnapshot":true,"artifactPayload":true,"checksum":true,"deletionRecord":true,"sameConsistencyPoint":true,"synthetic":false});
        let gate = |v: &Value| evaluate("backup-gate", v.to_string().as_bytes()).unwrap();
        assert_eq!(gate(&backup), true);
        for (key, value) in backup.as_object().unwrap() {
            let mut changed = backup.clone();
            changed[key] = match value {
                Value::Bool(b) => json!(!b),
                _ => json!(" "),
            };
            assert_eq!(gate(&changed), false, "{key}");
        }
    }
}
