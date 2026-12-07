mod local;
mod probe;
mod preflight;
mod recovery;
mod release;
mod traceability;

use std::{env, io, process::ExitCode};

fn run() -> Result<(), String> {
    let mut arguments = env::args().skip(1);
    let command = arguments.next().unwrap_or_default();
    let args: Vec<_> = arguments.collect();
    match command.as_str() {
        "check-traceability" | "check-decision-mapping" | "check-open-decisions" => {
            traceability::run(&command)
        }
        "verify-migrations" | "verify-application" => probe::run(&command, &args),
        "local-configure" | "local-web" | "local-control-plane" | "local-db-migrate" | "local-db-test" | "local-https" => {
            local::run(&command, &args)
        }
        "control-plane-preflight" => preflight::run(&args),
        "control-plane-preflight-plan" => preflight::plan(&args),
        "control-plane-preflight-record" => preflight::record(&args),
        "control-plane-rust-release" => release::run(&args),
        "validate-control-plane-deploy" => release::validate_deploy(&args),
        "verify-control-plane-deploy-input" => release::verify_remote_deploy_input(&args),
        "verify-control-plane-archive" => release::verify_remote_archive(&args),
        "compact-release-record" if args.is_empty() => release::compact_record(io::stdin().lock()),
        "write-control-plane-release-record" => release::write_release_record(&args, io::stdin().lock()),
        "verify-control-plane-preflight" => release::verify_preflight(&args, io::stdin().lock()),
        "verify-control-plane-files" => release::verify_files(&args, io::stdin().lock()),
        "verify-control-plane-plan" => release::verify_plan(&args),
        "accept-staging-receipt" => release::accept_staging_receipt(&args, io::stdin().lock()),
        "resolve-notified-target" => release::resolve_notification(&args),
        "validate-release-config" => release::validate_configuration(&args),
        "verify-prior-release" | "release-record-status" => {
            let output = recovery::record_command(&command, &args, io::stdin().lock())?;
            print!("{output}");
            Ok(())
        }
        "recovery-decision" | "backup-gate" if args.is_empty() => {
            let output = recovery::evaluate(&command, io::stdin().lock())?;
            println!("{output}");
            Ok(())
        }
        _ => Err(concat!(
            "Usage: awop-ops <check-traceability|check-decision-mapping|",
            "check-open-decisions|verify-migrations|verify-application|local-configure|",
            "local-https|local-web|local-control-plane|local-db-migrate|local-db-test|recovery-decision|backup-gate|control-plane-rust-release|resolve-notified-target|validate-release-config>"
        )
        .into()),
    }
}

fn main() -> ExitCode {
    match run() {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            eprintln!("{message}");
            ExitCode::FAILURE
        }
    }
}
