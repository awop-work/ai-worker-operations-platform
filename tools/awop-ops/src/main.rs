mod local;
mod traceability;

use std::{env, process::ExitCode};

fn run() -> Result<(), String> {
    let mut arguments = env::args().skip(1);
    let command = arguments.next().unwrap_or_default();
    let args: Vec<_> = arguments.collect();
    match command.as_str() {
        "check-traceability" | "check-decision-mapping" | "check-open-decisions" => {
            traceability::run(&command)
        }
        "local-configure"
        | "local-web"
        | "local-control-plane"
        | "local-db-migrate"
        | "local-db-test"
        | "local-https" => local::run(&command, &args),
        _ => Err(concat!(
            "Usage: awop-ops <check-traceability|check-decision-mapping|",
            "check-open-decisions|local-configure|",
            "local-https|local-web|local-control-plane|local-db-migrate|local-db-test>"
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
