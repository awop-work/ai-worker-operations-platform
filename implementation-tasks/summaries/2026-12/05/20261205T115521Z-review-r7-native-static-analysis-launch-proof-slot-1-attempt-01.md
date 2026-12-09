# review-r7-native-static-analysis-launch-proof 実行Summary

- Task: review-r7-native-static-analysis-launch-proof
- Worker: slot-1
- Attempt: 7a07121f-5eb1-41e1-8484-24696c5290fd
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T11:55:21.015Z

## 実行結果

A no-fork launch could support production stop evidence for a particular owned Git or Node invocation, but the supplied evidence does not yet establish a production-safe launch and exec handoff for either phase. The recorded experiment supports the restricted bundled Node analyzer only; it does not demonstrate kernel-enforced fork denial, the production handoff, or the fixed Git commands. Keep the existing fail-closed behavior until those prerequisites are established.

## 変更Path

- なし

## 検証

- Read-only inspection of the declared runner and specification scope: Completed. No implementation, execution experiment, installed-system operation, or external connection was performed.

## Findings

- 報告（未検証）: Observed — phase ownership: crates/awop-runner/src/analysis/git_snapshot.rs starts /usr/bin/git through process_io::execute with fixed arguments and no descendant observer. Snapshot reads use rev-parse, ls-tree and show with protocol.allow=never, disabled fsmonitor, no replacement objects, no optional locks, and show without external diff or text conversion. crates/awop-runner/src/analysis/legacy_typescript.rs starts the fixed bundled Node with the bridge path as its argument and JSON sources/availableFiles on stdin. Both use ProcessGroup::start_cli, which calls setsid before exec; process_io checks cancellation before start and during I/O, then stops the owned group on cancellation or I/O failure.
- 報告（未検証）: Observed — optional Supervisor: runtime.rs configures it only when a provider exists; analysis/handler.rs invokes it after the static draft and reauthorizes afterward. Its provider process uses execute_initial_supervisor and the supplied descendant observer. The installed analysis lane currently supplies None. A Git/Node-specific containment proof must not be passed to this distinct provider process: an unconfirmed Supervisor stop remains a release blocker.
- 報告（未検証）: Observed — rollover and durable reporting are separate decisions: runtime/initial_analysis.rs binds work and delivery to the current session, registration, expiry and cancellation. analysis/supervisor.rs maps a confirmed SafeStop to ProcessStopped and an unconfirmed stop to ProcessStopUnconfirmed. analysis/handler.rs maps the latter to ReleaseBlocker; the installed lane stops further analysis for ReleaseBlocker or Uncertain. analysis/transport.rs persists RESULT_UNCERTAIN after a confirmed ProcessStopped, or when a newly journaled receipt loses its session before the producer is called; publication still requires current authority and journal replay checks. Session rollover alone is not evidence that a running child stopped.
- 報告（未検証）: Observed — scope of experiment: the cited coordinator summary records matching output for five static analyzer cases using the signed bundled Node 24.22.3, denial of child-process and worker-thread starts on synthetic input, and termination and reaping of a directly owned restricted Node process. It explicitly says the restriction is not integrated into Runner and Git or Codex descendant stop was not verified. The summary does not establish whether child-process denial came from a Node permission mechanism or an OS-enforced no-fork rule before exec, nor provide a production launch handoff proof.
- 報告（未検証）: Blocker — launch and exec handoff: Rust Command::spawn returning from an exec of a sandbox wrapper would establish only that the wrapper exec succeeded, not that its policy was installed and the target exec succeeded. A production proof must bind the exact owned child to successful policy installation before target execution, account for inherited descriptors and exec failure, and prevent an early cancellation or failed/ambiguous setup from being classified as a confirmed contained target. Where no child was started, preserve the separate pre-start outcome; where a child may have run without established containment, remain unconfirmed.
- 報告（未検証）: Blocker — enforcement and platform support: availability of deprecated sandbox-exec on the supported macOS 26.x release, its policy semantics and inheritance across the exact target exec, and its compatibility with the signed distributed binaries are not established by the cited evidence. Observed failures of selected fork attempts are useful tests but do not alone prove mechanical denial of every child-creation route. Do not claim a supported production boundary until the selected mechanism and its fail-closed behavior are established for the supported platform; unavailability or failed setup must not fall back to unrestricted execution with a safe-stop claim.
- 報告（未検証）: Proposal — minimum conditional boundary: attach a non-forgeable, per-invocation containment state to the owned ProcessGroup only for the fixed initial-analysis Git and bundled Node launches, after an auditable setup/exec handoff. Combine that state with actual group disappearance and direct-child reaping before returning SafeStop. Do not implement a general observer returning Complete([]), and do not extend the proof to repository identity inspection, arbitrary commands, or the semantic Supervisor. The separate GitInspection path in git_snapshot.rs delegates to SystemGit and is not covered by the snapshot reader’s owned process evidence.
- 報告（未検証）: Proposal — preserve behavior and verify at the real boundary: retain exact Git arguments, environment and read-only scope, Node bridge arguments, stdin, output parsing and limits, and the exclusions in requirements/08-maps.md. On supported macOS, test the real launcher and installed signed bundle with fixed Git commands and bundled analyzer cases, including cancellation before setup, during handoff and during execution; failed policy setup and failed target exec; attempted child creation; group disappearance and reaping; rollover and journal replay; and the optional Supervisor's unconfirmed-stop path. Release verification in crates/awop-runner-release/src/sign.rs currently checks signatures, Node version and an unrestricted JIT smoke test, so it does not establish the proposed containment boundary. Formal signing and notarization evidence must retain the existing release gates.

## Follow-up

- Provide the full completed macOS probe report or equivalent scoped evidence identifying the actual no-fork mechanism, policy, launch sequence and Git results; the cited summary alone does not establish those details.
- Establish supported macOS availability and a mechanically enforced, fail-closed handoff for the chosen mechanism before approving a production implementation.
