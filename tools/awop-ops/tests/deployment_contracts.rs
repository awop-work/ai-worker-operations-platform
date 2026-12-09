use regex::Regex;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::{
    fs,
    io::Write,
    os::unix::fs::{PermissionsExt, symlink},
    path::{Path, PathBuf},
    process::{Command, Output, Stdio},
};

fn repository_root() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..")
}

fn read(path: &str) -> String {
    fs::read_to_string(repository_root().join(path)).unwrap()
}

fn matches(text: &str, pattern: &str) -> bool {
    Regex::new(pattern).unwrap().is_match(text)
}

fn step<'a>(workflow: &'a str, name: &str) -> &'a str {
    workflow
        .split_once(&format!("      - name: {name}\n"))
        .unwrap()
        .1
        .split("      - name:")
        .next()
        .unwrap()
}

#[test]
fn staging_build_and_release_verification_contract() {
    let workflow = read(".github/workflows/deploy-staging.yml");
    let web = step(&workflow, "Build target for Linux amd64");
    assert!(matches(
        web,
        r"if: .*steps\.release\.outputs\.runtime == 'node'"
    ));
    assert!(matches(web, r"(?s)docker run.*?npm run build\b"));
    assert!(!matches(web, r"build:web|control-plane"));
    assert!(
        step(&workflow, "Build Rust Control Plane release on Linux amd64")
            .contains("uses: ./.github/actions/build-rust-control-plane")
    );
    for path in [
        "deployment/staging/remote-preflight.sh",
        "deployment/staging/remote-deploy.sh",
    ] {
        let script = read(path);
        for value in [
            "github-oauth-client-id",
            "github-oauth-client-secret",
            "AWOP_GITHUB_OAUTH_CLIENT_ID_CREDENTIAL=github-oauth-client-id",
            "AWOP_GITHUB_OAUTH_CLIENT_SECRET_CREDENTIAL=github-oauth-client-secret",
        ] {
            assert!(script.contains(value), "{path}: {value}");
        }
    }
    for value in [
        "const sourceReleaseId =",
        "artifactDigest",
        "releaseId: `${sourceReleaseId}-${artifactDigest.slice(0, 16)}`",
    ] {
        assert!(workflow.contains(value));
    }
    let deploy = read("deployment/staging/remote-deploy.sh");
    let archive = deploy
        .find("verify-control-plane-archive application.tar.gz")
        .unwrap();
    let files = deploy
        .find("sudo -u awop-control-plane \"$bootstrap_ops\" verify-control-plane-files")
        .unwrap();
    let plan = deploy
        .find("run_rust_db \"$release_root\" plan-local")
        .unwrap();
    assert!(archive < files && files < plan);
    assert!(!deploy.contains("node_modules/.bin/prisma"));
    assert!(matches(
        &workflow,
        r"(?s)Build Rust Control Plane preflight binary.*?phase: preflight"
    ));
    assert!(matches(
        &workflow,
        r"(?s)bash deployment/staging/preflight\.sh.*?awop-db"
    ));
    assert!(!workflow.contains("prisma validate"));
    let package = workflow.find("- name: Package target release").unwrap();
    let deploy_step = workflow.find("- name: Deploy Staging release").unwrap();
    let cleanup = workflow.find("- name: Clean build runtime").unwrap();
    assert!(package < deploy_step && deploy_step < cleanup);
    assert!(workflow.contains(
        "bash deployment/staging/deploy.sh \"$RUNNER_TEMP/awop-release-build-$DEPLOY_TARGET\""
    ));
    for forbidden in [
        "release-bundle.tar.gz",
        "actions/download-artifact@",
        "awop-release-artifact",
    ] {
        assert!(!workflow.contains(forbidden));
    }
    assert!(!matches(&workflow, r"(?m)^  deploy:\s*$"));
    assert!(matches(
        &deploy,
        r#"run_rust_db "\$release_root" (?:plan-local|check-local) "\$release_root/prisma/migrations""#
    ));
    assert!(deploy.contains(
        "run_rust_db \"$prior_release_root\" check-local \"$prior_release_root/prisma/migrations\""
    ));
    assert!(!deploy.contains("prisma/schema.prisma"));
}

#[test]
fn staging_migration_declaration_and_safety_worker_configuration() {
    assert!(
        read("deployment/staging/preflight.sh")
            .contains("migration_compatibility\" != \"expand-compatible\"")
    );
    assert!(
        read("deployment/staging/remote-deploy.sh")
            .contains("verify-control-plane-deploy-input staging \"$incoming_directory\"")
    );
    assert!(
        read("deployment/staging/validate-release.sh")
            .contains("scripts/awop-ops\" validate-release-config staging")
    );
    let script = read("deployment/staging/remote-preflight.sh");
    assert!(script.contains("Staging Safety Worker configuration is missing or drifted"));
    assert!(script.contains("grep -Fxq \"$setting\" \"$env_file\""));
    for setting in [
        "AWOP_LIVENESS_CONCURRENCY=2",
        "AWOP_LIVENESS_BATCH_SIZE=50",
        "AWOP_CANCEL_CONCURRENCY=2",
        "AWOP_CANCEL_BATCH_SIZE=10",
        "AWOP_RESULT_CONCURRENCY=2",
        "AWOP_RESULT_BATCH_SIZE=20",
        "AWOP_SAFETY_POLL_INTERVAL_MS=100",
    ] {
        assert!(script.contains(&format!("'{setting}'")), "{setting}");
    }
    for legacy in [
        "AWOP_SAFETY_QUEUE_CAPACITY",
        "AWOP_SAFETY_QUEUE_RETRY_AFTER_MS",
        "AWOP_SAFETY_QUEUE_POLL_INTERVAL_MS",
    ] {
        assert!(!script.contains(legacy), "{legacy}");
    }
}

fn unit_start_command(unit: &str) -> &str {
    unit.lines()
        .find_map(|line| {
            line.strip_prefix("ExecStart=:/bin/sh -ec '")?
                .strip_suffix('\'')
        })
        .expect("the service uses a shell to select its release runtime")
}

fn run_unit_start(directory: &Path, command: &str, path: &str) -> Command {
    let mut start = Command::new("/bin/sh");
    start
        .args(["-ec", command])
        .current_dir(directory)
        .env_clear()
        .env("PATH", path);
    start
}

fn write_executable(path: &Path, body: &str) {
    fs::write(path, body).unwrap();
    fs::set_permissions(path, fs::Permissions::from_mode(0o755)).unwrap();
}

fn stdout(output: Output) -> String {
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    String::from_utf8(output.stdout).unwrap()
}

#[test]
fn systemd_units_start_only_the_expected_release_runtime() {
    for environment in ["staging", "production"] {
        for target in ["web", "control-plane"] {
            let unit = read(&format!(
                "deployment/{environment}/systemd/awop-{target}.service"
            ));
            let command = unit_start_command(&unit);
            let directory = tempfile::tempdir().unwrap();
            let root = directory.path();
            let host_bin = root.join("host-bin");
            let runtime = root.join(".awop-runtime");
            let runtime_bin = runtime.join("bin");
            let marker = root.join(".awop-runtime-version");
            fs::create_dir(&host_bin).unwrap();
            fs::create_dir_all(&runtime_bin).unwrap();
            fs::write(&marker, read(".nvmrc")).unwrap();
            write_executable(&host_bin.join("node"), "#!/bin/sh\nprintf 'host\\n'\n");
            write_executable(
                &runtime_bin.join("node"),
                "#!/bin/sh\ncase \"$PATH\" in \"$PWD/.awop-runtime/bin:\"*) ;; *) exit 23 ;; esac\nprintf 'release\\n'\n",
            );

            let path = format!("{}:/usr/bin:/bin", host_bin.display());
            let run = || run_unit_start(root, command, &path).output().unwrap();
            if target == "web" {
                assert_eq!(stdout(run()).trim(), "release", "{environment}");
                fs::remove_file(runtime_bin.join("node")).unwrap();
                assert!(
                    !run().status.success(),
                    "{environment}: missing runtime binary"
                );
                fs::remove_dir_all(runtime).unwrap();
                assert!(
                    !run().status.success(),
                    "{environment}: missing bundled runtime"
                );
                fs::remove_file(marker).unwrap();
                assert_eq!(
                    stdout(run()).trim(),
                    "host",
                    "{environment}: legacy Web unit"
                );
                continue;
            }

            let bin = root.join("bin");
            let binary = bin.join("awop-control-plane");
            assert!(
                !run().status.success(),
                "{environment}: legacy Control Plane"
            );
            fs::create_dir(&bin).unwrap();
            write_executable(&binary, "#!/bin/sh\nprintf '%s\\n' \"$@\"\n");
            assert_eq!(stdout(run()).trim(), "--serve", "{environment}");
            fs::set_permissions(&binary, fs::Permissions::from_mode(0o644)).unwrap();
            assert!(
                !run().status.success(),
                "{environment}: non-executable binary"
            );
            fs::remove_file(&binary).unwrap();
            symlink("missing-binary", &binary).unwrap();
            assert!(!run().status.success(), "{environment}: linked binary");
            fs::remove_file(&binary).unwrap();
            fs::remove_dir(&bin).unwrap();
            write_executable(&host_bin.join("awop-control-plane"), "#!/bin/sh\nexit 0\n");
            symlink(&host_bin, &bin).unwrap();
            assert!(
                !run().status.success(),
                "{environment}: linked bin directory"
            );
            fs::remove_file(&bin).unwrap();
            assert!(!run().status.success(), "{environment}: missing binary");
        }
    }
}

#[test]
fn staging_control_plane_prefers_the_systemd_credentials_directory() {
    let unit = read("deployment/staging/systemd/awop-control-plane.service");
    for setting in [
        "User=awop-control-plane",
        "Group=awop-control-plane",
        "WorkingDirectory=/opt/awop/control-plane",
        "After=network.target postgresql.service",
        "Wants=postgresql.service",
        "Environment=NODE_ENV=production",
        "Restart=on-failure",
        "RestartSec=5s",
        "StartLimitIntervalSec=60",
        "StartLimitBurst=5",
        "TimeoutStopSec=30s",
        "KillMode=control-group",
        "NoNewPrivileges=true",
        "PrivateTmp=true",
        "PrivateDevices=true",
        "ProtectHome=true",
        "ProtectSystem=full",
        "ProtectKernelTunables=true",
        "ProtectKernelModules=true",
        "ProtectControlGroups=true",
        "RestrictSUIDSGID=true",
        "UMask=0027",
    ] {
        assert!(unit.lines().any(|line| line == setting), "{setting}");
    }
    assert!(!matches(
        &unit,
        r"(?m)^Requires=.*\bpostgresql\.service\b|^(?:MemoryDenyWriteExecute|SystemCallFilter|PrivateNetwork)=|awop-control-plane@"
    ));

    let directory = tempfile::tempdir().unwrap();
    let root = directory.path();
    let injected = root.join("systemd-credentials");
    let original = root.join("host-credentials");
    let command = unit_start_command(&unit).replace("%d", injected.to_str().unwrap());
    fs::create_dir(root.join("bin")).unwrap();
    write_executable(
        &root.join("bin/awop-control-plane"),
        "#!/bin/sh\nprintf '%s' \"$CREDENTIALS_DIRECTORY\"\n",
    );
    let run = || {
        stdout(
            run_unit_start(root, &command, "/usr/bin:/bin")
                .env("CREDENTIALS_DIRECTORY", &original)
                .output()
                .unwrap(),
        )
    };
    assert_eq!(run(), original.to_str().unwrap());
    fs::create_dir(&injected).unwrap();
    assert_eq!(run(), injected.to_str().unwrap());
}

#[test]
fn production_cutover_and_shared_release_layout_are_explicit() {
    let production = read(".github/workflows/deploy-production.yml");
    for required in [
        "environment: production",
        "github.ref == 'refs/heads/main'",
        "vars.AWOP_PRODUCTION_DEPLOY_ENABLED == 'true'",
        "deployment/production/release.json",
        "AWOP_PRODUCTION_HOST",
        "fetch-depth: 0",
    ] {
        assert!(production.contains(required), "{required}");
    }
    assert!(matches(
        &production,
        r"PUBLIC_BASE_URL:.*steps\.release\.outputs\.public_base_url"
    ));

    let staging = read(".github/workflows/deploy-staging.yml");
    for required in [
        "name: Deploy Staging",
        "workflow_dispatch:",
        "environment: staging",
        "deployment/staging/deploy.sh",
        "AWOP_STAGING_HOST",
    ] {
        assert!(staging.contains(required), "{required}");
    }

    let package: Value = serde_json::from_str(&read("package.json")).unwrap();
    for name in package["scripts"].as_object().unwrap().keys() {
        assert!(!matches(name, r"^deploy:(staging|production)(:|$)"));
    }
    for environment in ["staging", "production"] {
        assert!(
            !repository_root()
                .join(format!("deployment/{environment}/dispatch.sh"))
                .exists()
        );
    }
    let web = read("deployment/production/systemd/awop-web.service");
    let control_plane = read("deployment/production/systemd/awop-control-plane.service");
    assert!(web.contains("WorkingDirectory=/opt/awop/web"));
    assert!(web.contains("-p 3000"));
    assert!(control_plane.contains("WorkingDirectory=/opt/awop/control-plane"));
    assert!(control_plane.contains("exec ./bin/awop-control-plane --serve"));
    let remote = read("deployment/production/remote-deploy.sh");
    assert!(remote.contains("/var/lib/awop/deployments"));
    assert!(!matches(
        &remote,
        r"/opt/awop-production|/etc/awop-production|/var/lib/awop-production|127\.0\.0\.1:310[01]"
    ));
}

#[test]
fn release_workflows_select_component_builds_and_isolate_protocol_credentials() {
    for (environment, rust_condition, node_condition) in [
        (
            "staging",
            "steps.release.outputs.runtime == 'rust'",
            "steps.release.outputs.runtime == 'node'",
        ),
        (
            "production",
            "matrix.target == 'control-plane'",
            "matrix.target == 'web'",
        ),
    ] {
        let workflow = read(&format!(".github/workflows/deploy-{environment}.yml"));
        let build = step(&workflow, "Build Rust Control Plane release on Linux amd64");
        assert!(build.contains(&format!("if: ${{{{ {rust_condition} }}}}")));
        assert!(build.contains("uses: ./.github/actions/build-rust-control-plane"));
        assert!(build.contains(&format!("environment: {environment}")));
        assert!(build.contains("commit: ${{ steps.resolved.outputs.application_sha }}"));
        assert!(
            step(&workflow, "Package target release")
                .contains(&format!("if: ${{{{ {node_condition} }}}}"))
        );

        let fetch_name = "Fetch Protocol mirror and remove credential";
        let install_name = "Install Web dependencies";
        assert!(workflow.find(fetch_name).unwrap() < workflow.find(install_name).unwrap());
        let fetch = step(&workflow, fetch_name);
        let install = step(&workflow, install_name);
        assert!(matches(
            fetch,
            r#"trap 'rm -f "\$key" "\$known_hosts".*' EXIT"#
        ));
        assert!(fetch.contains("git clone --mirror"));
        assert!(install.contains(":/run/awop-protocol.git:ro"));
        assert!(matches(install, r"npm ci .*--no-audit --no-fund"));
        assert!(!matches(install, r"prisma validate|control-plane"));
        assert!(!matches(
            install,
            r#"GIT_SSH_COMMAND|github-known-hosts|--volume "\$RUNNER_TEMP/awop-protocol:"#,
        ));
    }
}

#[test]
fn release_workflows_resolve_only_matching_merge_notifications() {
    let sha = "a".repeat(40);
    for (environment, branch, url) in [
        ("staging", "develop", "https://stg.awop.app"),
        ("production", "main", "https://awop.app"),
    ] {
        let workflow = read(&format!(".github/workflows/deploy-{environment}.yml"));
        let config = format!("deployment/{environment}/release.json");
        let resolve = format!("scripts/awop-ops resolve-notified-target {config}");
        assert!(workflow.contains(&format!("run: {resolve} >> \"$GITHUB_OUTPUT\"")));
        let source_step = step(&workflow, "Resolve target source");
        assert!(source_step.contains(&format!("run: {resolve} --source >> \"$GITHUB_OUTPUT\"")));
        for item in [
            "SOURCE_SHA: ${{ inputs.source_sha }}",
            "DEPLOY_TARGET: ${{ matrix.target }}",
            "SOURCE_REPOSITORY: ${{ inputs.source_repository }}",
        ] {
            assert!(source_step.contains(item), "{environment}: {item}");
        }
        for input in ["source_repository", "source_sha"] {
            let (_, field) = workflow.split_once(&format!("      {input}:\n")).unwrap();
            assert!(
                field
                    .split_once("type: string")
                    .unwrap()
                    .0
                    .contains("required: true")
            );
        }
        assert!(workflow.contains("merge-base --is-ancestor \"$SOURCE_SHA\" HEAD"));
        assert!(!matches(
            &workflow,
            r"g1-a|retain_for_promotion|staging_rust_run|uses: actions/(upload|download)-artifact",
        ));

        let run = |repository: &str, commit: &str, hint: &str, source: bool| {
            let mut command = Command::new(env!("CARGO_BIN_EXE_awop-ops"));
            command
                .current_dir(repository_root())
                .args(["resolve-notified-target", &config])
                .env("SOURCE_REPOSITORY", repository)
                .env("SOURCE_SHA", commit)
                .env("DEPLOY_TARGET", hint);
            if source {
                command.arg("--source");
            }
            command.output().unwrap()
        };
        for (component, runtime) in [("web", "node"), ("control-plane", "rust")] {
            let repository = format!("awop-work/awop-{component}");
            for hint in ["", component] {
                assert_eq!(
                    stdout(run(&repository, &sha, hint, false)).trim(),
                    format!("targets=[\"{component}\"]"),
                );
            }
            assert_eq!(
                stdout(run(&repository, &sha, component, true)),
                format!(
                    "runtime={runtime}\nrepository={repository}\nref={branch}\nbranch={branch}\nmigration_compatibility=expand-compatible\npublic_base_url={url}\n"
                ),
            );
        }
        let uppercase_sha = "A".repeat(40);
        for (repository, commit, hint) in [
            ("", "", ""),
            ("", &sha, "web"),
            ("awop-work/awop-web", "", ""),
            ("awop-work/awop-web", "abc", ""),
            ("awop-work/awop-web", &uppercase_sha, ""),
            ("unregistered/repository", &sha, ""),
            ("awop-work/awop-web", &sha, "control-plane"),
            ("awop-work/awop-control-plane", &sha, "g1-a"),
        ] {
            for source in [false, true] {
                let output = run(repository, commit, hint, source);
                assert_eq!(
                    output.status.code(),
                    Some(1),
                    "{repository} {commit} {hint}"
                );
                assert!(output.stdout.is_empty());
            }
        }
        assert_eq!(
            run("awop-work/awop-web", &sha, "", true).status.code(),
            Some(1)
        );
    }
}

fn capture<'a>(content: &'a str, pattern: &str) -> &'a str {
    Regex::new(pattern)
        .unwrap()
        .captures(content)
        .unwrap()
        .get(1)
        .unwrap()
        .as_str()
}

fn run_node_script(args: &[&str], input: &[u8]) -> Output {
    let mut child = Command::new("node")
        .arg("--input-type=module")
        .args(args)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .unwrap();
    child.stdin.take().unwrap().write_all(input).unwrap();
    child.wait_with_output().unwrap()
}

#[test]
fn web_release_preflight_requires_matching_attempt_without_migrations() {
    for (environment, label) in [("staging", "Staging"), ("production", "Production")] {
        let deployment = read(&format!("deployment/{environment}/remote-deploy.sh"));
        // Execute the record reader without running the surrounding deployment shell.
        let reader = capture(
            &deployment,
            r#"(?s)"\$bootstrap_node" --input-type=module -e '\n(.*?)\n    ' "\$manifest""#,
        );
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().join("manifest.json");
        let manifest = json!({
            "sourceReleaseId": "web-aaaaaaaaaaaa",
            "target": "web",
            "application": {"commit": "a".repeat(40)},
            "workflowRunId": "123",
            "workflowRunAttempt": "2"
        });
        fs::write(&path, manifest.to_string()).unwrap();
        let mut record = manifest;
        record["status"] = json!("preflight-succeeded");
        record["migration"] =
            json!({"pendingMigrations": [], "preMigrationStatus": "not-applicable"});
        let run = |record: &Value| {
            run_node_script(
                &["-e", reader, path.to_str().unwrap()],
                record.to_string().as_bytes(),
            )
        };
        assert_eq!(
            serde_json::from_str::<Value>(&stdout(run(&record))).unwrap(),
            record["migration"],
        );
        for (field, value) in [
            (
                "migration",
                json!({"pendingMigrations": ["20261024_forward-1"], "preMigrationStatus": "pending-forward-migrations"}),
            ),
            ("workflowRunAttempt", json!("1")),
            ("status", json!("failed")),
            ("migration", json!({})),
            ("migration", json!({"pendingMigrations": "forward"})),
            ("migration", json!({"pendingMigrations": ["../forward"]})),
            ("migration", json!({"pendingMigrations": [1]})),
            (
                "migration",
                json!({"pendingMigrations": ["forward", "forward"]}),
            ),
        ] {
            let mut invalid = record.clone();
            invalid[field] = value;
            let output = run(&invalid);
            assert_eq!(output.status.code(), Some(1), "{environment}: {invalid}");
            assert!(output.stdout.is_empty());
            assert!(
                String::from_utf8_lossy(&output.stderr)
                    .contains(&format!("No matching successful {label} preflight record."))
            );
        }
    }
}

#[test]
fn web_rollback_requires_successful_provenance_for_matching_application() {
    for environment in ["staging", "production"] {
        let deployment = read(&format!("deployment/{environment}/remote-deploy.sh"));
        let reader = capture(
            &deployment,
            r#"(?s)"\$bootstrap_node" --input-type=module - "\$prior_record"[^\n]* <<'NODE'\n(.*?)\nNODE"#,
        );
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().join("prior.json");
        let release_id = "web-aaaaaaaaaaaa-bbbbbbbbbbbbbbbb";
        let mut record = json!({
            "environment": environment,
            "status": "succeeded",
            "currentStage": "release-success",
            "releaseId": release_id,
            "sourceReleaseId": "web-aaaaaaaaaaaa",
            "artifactDigest": "b".repeat(64),
            "target": "web",
            "application": {"commit": "a".repeat(40)},
            "stages": {"release-success": "succeeded"}
        });
        let run = |record: &Value| {
            fs::write(&path, record.to_string()).unwrap();
            run_node_script(
                &["-", path.to_str().unwrap(), release_id, "web"],
                reader.as_bytes(),
            )
        };
        let check = |candidate: &Value, accepted: bool| {
            let output = run(candidate);
            assert_eq!(
                output.status.code(),
                Some(i32::from(!accepted)),
                "{environment}: {candidate}"
            );
            assert_eq!(
                output.stdout,
                if accepted { b"node\n".as_slice() } else { b"" }
            );
            assert!(output.stderr.is_empty());
        };
        check(&record, true);
        record["runtime"] = json!("node");
        check(&record, true);
        for (field, value) in [
            ("runtime", json!("rust")),
            ("runtime", json!("other")),
            ("environment", json!("other")),
            ("status", json!("failed")),
            ("stages", json!({})),
            ("application", json!({"commit": "c".repeat(40)})),
            ("artifactDigest", json!("c".repeat(64))),
        ] {
            let mut invalid = record.clone();
            invalid[field] = value;
            check(&invalid, false);
        }
    }
}

fn workflow_script(workflow: &str, name: &str) -> String {
    step(workflow, name)
        .split_once("        run: |\n")
        .expect("expected a workflow script")
        .1
        .lines()
        .map_while(|line| {
            if line.is_empty() {
                Some(line)
            } else {
                line.strip_prefix("          ")
            }
        })
        .collect::<Vec<_>>()
        .join("\n")
}

#[test]
fn web_package_contains_its_runtime_and_rejects_a_source_path_collision() {
    let node = stdout(
        Command::new("node")
            .args(["-p", "process.execPath"])
            .output()
            .unwrap(),
    );
    let node = node.trim();
    let version = stdout(
        Command::new(node)
            .args(["-p", "process.versions.node"])
            .output()
            .unwrap(),
    );
    for (environment, branch, url) in [
        ("staging", "develop", "https://stg.awop.app"),
        ("production", "main", "https://awop.app"),
    ] {
        let workflow = read(&format!(".github/workflows/deploy-{environment}.yml"));
        let directory = tempfile::tempdir().unwrap();
        let root = directory.path();
        let bin = root.join("bin");
        let workspace = root.join("workspace");
        let source = workspace.join("sources/application");
        let temp = root.join("runner-temp");
        let image_node = root.join("image-node");
        let image_npm = root.join("image-npm");
        for dir in [&bin, &source, &temp, &image_npm.join("bin")] {
            fs::create_dir_all(dir).unwrap();
        }
        fs::write(source.join("index.txt"), "fixture application\n").unwrap();
        write_executable(&image_node, "#!/bin/sh\nexec \"$AWOP_TEST_NODE\" \"$@\"\n");
        write_executable(&image_npm.join("bin/npm-cli.js"), "#!/usr/bin/env node\n");
        let unit = format!("deployment/{environment}/systemd/awop-web.service");
        let unit_destination = workspace.join(&unit);
        fs::create_dir_all(unit_destination.parent().unwrap()).unwrap();
        fs::copy(repository_root().join(unit), unit_destination).unwrap();

        // Only the workflow's container command is emulated. No image is pulled.
        write_executable(
            &bin.join("docker"),
            r#"#!/bin/bash
set -euo pipefail
[[ "$1" == run ]]
shift
hosts=() guests=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --rm) shift ;;
    --platform|--user|--name|--workdir) shift 2 ;;
    --volume)
      hosts+=("${2%%:*}")
      guest="${2#*:}"
      guests+=("${guest%%:*}")
      shift 2 ;;
    node:*) shift; break ;;
    *) exit 91 ;;
  esac
done
command="$1"
flag="$2"
script="$3"
shift 3
script="${script//\/usr\/local\/lib\/node_modules\/npm/$AWOP_TEST_IMAGE_NPM}"
script="${script//\/usr\/local\/bin\/node/$AWOP_TEST_IMAGE_NODE}"
for index in "${!guests[@]}"; do
  script="${script//"${guests[index]}"/"${hosts[index]}"}"
done
exec "$command" "$flag" "$script" "$@"
"#,
        );
        write_executable(
            &bin.join("cp"),
            r#"#!/bin/bash
args=()
for arg in "$@"; do
  [[ "$arg" == --no-preserve=ownership ]] || args+=("$arg")
done
exec /bin/cp "${args[@]}"
"#,
        );

        let mut path = vec![bin];
        path.extend(std::env::split_paths(&std::env::var_os("PATH").unwrap()));
        let path = std::env::join_paths(path).unwrap();
        let run = |script: &str| {
            Command::new("bash")
                .args(["-c", script])
                .current_dir(&workspace)
                .env_clear()
                .env("PATH", &path)
                .env("AWOP_TEST_NODE", node)
                .env("AWOP_TEST_IMAGE_NODE", &image_node)
                .env("AWOP_TEST_IMAGE_NPM", &image_npm)
                .env("RUNNER_TEMP", &temp)
                .env("GITHUB_WORKSPACE", &workspace)
                .env("GITHUB_RUN_ID", "1234")
                .env("GITHUB_RUN_ATTEMPT", "1")
                .env("DEPLOY_TARGET", "web")
                .env("APPLICATION_REPOSITORY", "awop-work/awop-web")
                .env("APPLICATION_BRANCH", branch)
                .env("APPLICATION_SHA", "a".repeat(40))
                .env("MIGRATION_COMPATIBILITY", "expand-compatible")
                .env("PUBLIC_BASE_URL", url)
                .output()
                .unwrap()
        };
        stdout(run(&workflow_script(
            &workflow,
            "Prepare AWOP Node.js runtime",
        )));
        let package = workflow_script(&workflow, "Package target release");
        stdout(run(&package));
        let release = temp.join("awop-release-build-web");
        let unpacked = root.join("unpacked");
        fs::create_dir(&unpacked).unwrap();
        stdout(
            Command::new("tar")
                .arg("-xzf")
                .arg(release.join("application.tar.gz"))
                .arg("-C")
                .arg(&unpacked)
                .output()
                .unwrap(),
        );
        let digest = |path: PathBuf| Sha256::digest(fs::read(path).unwrap());
        assert_eq!(
            digest(unpacked.join(".awop-runtime/bin/node")),
            digest(release.join("awop-node"))
        );
        assert_eq!(
            fs::read_to_string(unpacked.join(".awop-runtime-version"))
                .unwrap()
                .trim(),
            version.trim()
        );
        assert_eq!(
            fs::read_link(unpacked.join(".awop-runtime/bin/npm")).unwrap(),
            Path::new("../lib/node_modules/npm/bin/npm-cli.js"),
        );
        assert_eq!(
            fs::read_to_string(unpacked.join("index.txt")).unwrap(),
            "fixture application\n"
        );

        fs::create_dir(source.join(".awop-runtime")).unwrap();
        let output = run(&package);
        assert!(!output.status.success());
        assert!(String::from_utf8_lossy(&output.stderr).contains("reserved AWOP runtime path"));
    }
}
