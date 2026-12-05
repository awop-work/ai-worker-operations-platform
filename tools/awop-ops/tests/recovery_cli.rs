use serde_json::{Value, json};
use std::{
    io::Write,
    process::{Command, Stdio},
};

fn evaluate(command: &str, input: &Value) -> Value {
    let mut child = Command::new(env!("CARGO_BIN_EXE_awop-ops"))
        .arg(command)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .expect("start the built CLI");
    let mut stdin = child.stdin.take().unwrap();
    stdin.write_all(input.to_string().as_bytes()).unwrap();
    drop(stdin);
    let output = child.wait_with_output().unwrap();
    assert!(output.status.success());
    assert!(output.stderr.is_empty());
    serde_json::from_slice(&output.stdout).unwrap()
}

#[test]
fn recovery_precedence_and_reasons_survive_the_cli_boundary() {
    let mut input = json!({
        "migrationState": "unknown",
        "priorReleaseCompatibility": "compatible",
        "applicationOnlyFailure": true,
        "dataPreservingForwardFixPossible": true,
        "restoreCandidateVerified": true,
        "restoreRequired": true,
    });
    let cases = [
        (
            "migrationState",
            json!("unknown"),
            "continue-stopped",
            "migration-state-unknown",
        ),
        (
            "migrationState",
            json!("known"),
            "application-rollback",
            "prior-release-compatible",
        ),
        (
            "applicationOnlyFailure",
            json!(false),
            "continue-stopped",
            "no-safe-recovery",
        ),
        (
            "priorReleaseCompatibility",
            json!("unknown"),
            "continue-stopped",
            "compatibility-unknown",
        ),
        (
            "priorReleaseCompatibility",
            json!("incompatible"),
            "forward-fix",
            "preserve-data",
        ),
        (
            "dataPreservingForwardFixPossible",
            json!(false),
            "backup-restore",
            "verified-restore-required",
        ),
        (
            "restoreCandidateVerified",
            json!(false),
            "continue-stopped",
            "no-safe-recovery",
        ),
    ];
    for (field, value, action, reason) in cases {
        input[field] = value;
        assert_eq!(
            evaluate("recovery-decision", &input),
            json!({ "action": action, "reason": reason }),
            "{field}",
        );
    }
}

#[test]
fn backup_gate_requires_every_piece_of_evidence_in_the_cli_input() {
    let backup = json!({
        "generationId":"generation-42",
        "targetRelease":"control-plane-release-42",
        "migrationVersion":"20260929000000_incompatible_change",
        "status":"SUCCEEDED",
        "integrityVerified":true,
        "restoreCandidate":true,
        "databaseSnapshot":true,
        "artifactPayload":true,
        "checksum":true,
        "deletionRecord":true,
        "sameConsistencyPoint":true,
        "synthetic":false
    });
    assert_eq!(evaluate("backup-gate", &backup), json!(true));
    for (field, value) in backup.as_object().unwrap() {
        let mut changed = backup.clone();
        changed[field] = match value {
            Value::Bool(value) => json!(!value),
            _ if field == "status" => json!("FAILED"),
            _ => json!("  "),
        };
        assert_eq!(evaluate("backup-gate", &changed), json!(false), "{field}");
    }
}
