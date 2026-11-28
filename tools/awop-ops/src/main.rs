mod local;
mod probe;
mod recovery;
mod release;
mod staging_run;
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
        "local-configure" | "local-web" | "local-https" => local::run(&command, &args),
        "resolve-staging-rust-run" if args.len() == 1 => staging_run::run(&args[0]),
        "control-plane-rust-release" => release::run(&args),
        "recovery-decision" | "backup-gate" if args.is_empty() => {
            let output = recovery::evaluate(&command, io::stdin().lock())?;
            println!("{output}");
            Ok(())
        }
        _ => Err(concat!(
            "Usage: awop-ops <check-traceability|check-decision-mapping|",
            "check-open-decisions|verify-migrations|verify-application|local-configure|",
            "local-https|local-web|recovery-decision|backup-gate|control-plane-rust-release|resolve-staging-rust-run>"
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
