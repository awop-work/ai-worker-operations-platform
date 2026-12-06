use std::process::{Command, Output};

const DEDICATED_URL: &str = "AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL";
const VALID_TARGET: &str = "postgresql://worker:fixture-secret@127.0.0.1:5544/awop_deploy_contract_test_fixture?schema=public";
const UNSAFE_TARGET: &str =
    "postgresql://worker:fixture-secret@example.invalid/awop_deploy_contract_test_fixture";
const APPLICATION_URL: &str = "postgresql://worker:fixture-secret@127.0.0.1:5432/awop_application";

const PROBES: [(&str, &str); 2] = [
    ("verify-migrations", "AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN"),
    (
        "verify-application",
        "AWOP_DEPLOYMENT_COMPATIBILITY_TEST_OPT_IN",
    ),
];

fn run(probe: &str, args: &[&str], environment: &[(&str, &str)]) -> Output {
    Command::new(env!("CARGO_BIN_EXE_awop-ops"))
        .env_clear()
        .envs(environment.iter().copied())
        .arg(probe)
        .args(args)
        .output()
        .expect("execute the built Rust probe")
}

fn refused(output: Output, probe: &str, expected_message: &str) {
    assert_eq!(output.status.code(), Some(1), "{probe}");
    assert!(output.stdout.is_empty(), "{probe}");
    let error = std::str::from_utf8(&output.stderr).expect("text-only error");
    assert!(error.contains(expected_message), "{probe}: {error}");
    for secret in [
        VALID_TARGET,
        UNSAFE_TARGET,
        APPLICATION_URL,
        "fixture-secret",
    ] {
        assert!(!error.contains(secret), "{probe} printed connection data");
    }
}

fn valid_arguments(probe: &str) -> &[&str] {
    let migration = &[
        "--source-repository",
        "unused-checkout",
        "--prior-commit",
        "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "--target-commit",
        "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
    ];
    if probe == "verify-migrations" {
        migration
    } else {
        &["--source-repository", "unused-checkout"]
    }
}

#[test]
fn both_probes_require_the_exact_explicit_opt_in() {
    for (probe, opt_in) in PROBES {
        refused(
            run(
                probe,
                valid_arguments(probe),
                &[(DEDICATED_URL, VALID_TARGET)],
            ),
            probe,
            opt_in,
        );
        for value in ["", "YES", "true", "yes "] {
            refused(
                run(
                    probe,
                    valid_arguments(probe),
                    &[(opt_in, value), (DEDICATED_URL, VALID_TARGET)],
                ),
                probe,
                "explicit opt-in",
            );
        }
    }
}

#[test]
fn both_probes_reject_invalid_arguments() {
    for (probe, opt_in) in PROBES {
        refused(
            run(
                probe,
                &[],
                &[(opt_in, "yes"), (DEDICATED_URL, VALID_TARGET)],
            ),
            probe,
            "Usage:",
        );
    }
}

#[test]
fn both_probes_reject_an_unsafe_target_before_opening_the_checkout() {
    for (probe, opt_in) in PROBES {
        refused(
            run(
                probe,
                valid_arguments(probe),
                &[(opt_in, "yes"), (DEDICATED_URL, UNSAFE_TARGET)],
            ),
            probe,
            "The dedicated test target must use localhost, 127.0.0.1, or ::1.",
        );
    }
}

#[test]
fn both_probes_ignore_the_application_database_url() {
    for (probe, opt_in) in PROBES {
        refused(
            run(
                probe,
                valid_arguments(probe),
                &[(opt_in, "yes"), ("DATABASE_URL", APPLICATION_URL)],
            ),
            probe,
            "Set AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL to a disposable local PostgreSQL database.",
        );
    }
}
