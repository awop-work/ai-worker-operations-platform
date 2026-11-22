# test-audit-runner-batch-074 実行Summary

- Task: test-audit-runner-batch-074
- Worker: slot-3
- Attempt: f12bcad7-8b0b-448a-b6ca-9215247c3d78
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-20T01:19:15.286Z

## 実行結果

Static, read-only inventory: 18 Node test declarations register 18 runtime test cases; no Node-level dynamic registrations. Preliminary classifications: A=15, U=3, B=C=D=E=F=0. This is partial because a repository-wide comparison sufficient to establish uniqueness or a matching alternative for every case was not completed. Execution status and test value are independent and may overlap. No tests were run.

## 変更Path

- なし

## 検証

- Static inspection of eight specified test files, package.json, tsconfig.test.json, .github/workflows/ci.yml and relevant requirements: 18 declarations and 18 registered Node cases identified; no tests executed. Internal fixture loops and multiple assertions are described above.

## Findings

- 報告（未検証）: CI: package.json:15,21-23 compiles tests and runs compiled unit globs; tsconfig.test.json:7 includes tests/**/*.ts; .github/workflows/ci.yml:17-19,72-76 runs them on self-hosted macOS ARM64. The four AppKit tests use a non-Darwin skip, which is not inherently met in that CI job; actual execution and runner availability were not verified. Unit-test skip counts are not separately gated by the integration-only check at .github/workflows/ci.yml:78-95.
- 報告（未検証）: Baseline: supplied starting Git status reports HEAD abbreviated ceec19c, consistent with the stated ceec19caf5a86c11c8bd5c9709473338aa5586ae; full HEAD and subsequent changes were not independently verified. No later changes were observed in the supplied snapshot.
- 報告（未検証）: Requirement context: requirements/05-local-runner.md:42-50 specifies GUI registration and protection of credentials/local paths; :56-70 specifies safe availability, installation, recovery and protection of user-owned data; :141-149 specifies ownership and repository consent. These support the security and user-flow assessments below without proving global test uniqueness.
- 報告（未検証）: tests/unit/runner-command-registration.test.ts:21 — A: real zsh command registration preserves existing settings, resolves the installed command, is idempotent and unregisters cleanly; multiple assertions cover filesystem and shell boundaries.
- 報告（未検証）: tests/unit/runner-command-registration.test.ts:43 — A: an existing other-tool command is not overwritten and registration leaves shell settings absent.
- 報告（未検証）: tests/unit/runner-command-registration.test.ts:54 — A: symlinked shell settings cause failure without changing the target, and the installed link is rolled back.
- 報告（未検証）: tests/unit/runner-command-registration.test.ts:65 — A: undo preserves later user profile edits; uninstall also preserves a replacement executable and profile contents.
- 報告（未検証）: tests/unit/runner-command-registration.test.ts:83 — A: a symlinked bin directory is rejected and no command is written into its target.
- 報告（未検証）: tests/unit/runner-conversation-repositories.test.ts:32 — A: real fixture provider reads the consented repository; asserts two repository files remain unchanged and rejects another project, foreign owner with intake context, and a stale restore generation. Rejection assertions do not independently establish which internal guard caused each rejection.
- 報告（未検証）: tests/unit/runner-conversation-repositories.test.ts:65 — A: checks absent binding rejection, neutral behavior for an unavailable root, and rechecking of revoked consent and stop after directory preparation. The provider is mocked in this case.
- 報告（未検証）: tests/unit/runner-conversation-repositories.test.ts:84 — A: caller-supplied foreign cwd cannot replace binding-owned root; SAFE_STOPPED and absent provider invocation are asserted.
- 報告（未検証）: tests/unit/runner-first-setup-ai.test.ts:41 — U: Darwin AppKit fixture checks AI selection and save before registration, repository button remains disabled, and expected fixture CLI calls. Potentially overlaps tests/unit/runner-ai-agent-ui.test.ts:44, but matching initial registration boundary and all observed behavior were not established; do not mark B or E without that comparison.
- 報告（未検証）: tests/unit/runner-help-output.test.ts:6 — U: a fresh process must exit successfully, print the Runner heading and emit no stderr warnings. The title mentions SQLite, but no direct assertion proves SQLite was not loaded; comparison with other process-level warning tests is incomplete.
- 報告（未検証）: tests/unit/runner-local-control.test.ts:6 — U: in-process help returns success and advertises AI selection, start, task and conversation commands. Different observed boundary from runner-help-output.test.ts:6; whether its content is uniquely required or duplicated elsewhere remains unverified.
- 報告（未検証）: tests/unit/runner-local-control.test.ts:22 — A: invalid provider configuration prevents startup and emits a fixed safe diagnostic rather than the supplied value.
- 報告（未検証）: tests/unit/runner-local-control.test.ts:39 — A: provider-only settings persist with private file permissions, override legacy environment even when invalid, and reject an arbitrary provider without replacing the saved selection.
- 報告（未検証）: tests/unit/runner-local-control.test.ts:50 — A: save rejects a symlink and preserves its target; reading an existing settings file with public permissions throws. Despite the test name, the body does not test corrupt file contents.
- 報告（未検証）: tests/unit/runner-local-control.test.ts:63 — A: CUI provider selection persists without starting the service; start invokes it once, and an unknown start option fails without another invocation.
- 報告（未検証）: tests/unit/runner-onboarding-edit-menu.test.ts:105 — A: Darwin AppKit checks Quit and four Edit menu shortcuts, responder dispatch, field editing, and secure-field masking. Internal Swift loop parameters are (cut,x), (copy,c), (paste,v), (selectAll,a), followed by normal and secure text fields; these are assertions within one Node case, not six registered tests.
- 報告（未検証）: tests/unit/runner-onboarding-finish-button.test.ts:189 — A: Darwin AppKit verifies finish state and GUI termination, connect/start pending controls, success/failure results and sanitized diagnostics through actual actions with a synthetic child. Internal calls cover connect success/failure and start success/failure, four scenarios inside one Node case.
- 報告（未検証）: tests/unit/runner-onboarding-start-button.test.ts:48 — A: Darwin AppKit checks duplicate click and Return suppression and recovery, using a synthetic child call count. Internal modes are success, failure, success; these are three sequential scenarios within one Node case, not three registered tests.
- 報告（未検証）: The A classifications identify important contracts or flows in the inspected evidence, but are provisional with respect to repository-wide uniqueness. No B or E is asserted without a specific alternate matching input boundary, observed result and fault; no D is inferred merely from platform-dependent skips; no F is inferred without compatibility and dynamic-reference analysis.

## Follow-up

- Complete a repository-wide, case-by-case comparison of candidate alternate tests, especially the two help cases and AI onboarding, before using these classifications to remove or consolidate tests.
- Verify the full Git HEAD and current diff using authorized read-only Git inspection, and verify actual CI execution separately if execution evidence is required.
