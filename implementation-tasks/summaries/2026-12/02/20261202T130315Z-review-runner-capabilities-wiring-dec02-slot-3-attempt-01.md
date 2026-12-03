# review-runner-capabilities-wiring-dec02 実行Summary

- Task: review-runner-capabilities-wiring-dec02
- Worker: slot-3
- Attempt: 2c3a807e-a2e4-4081-86b9-f397a18ccc13
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T13:03:15.978Z

## 実行結果

固定版 84ab9b8 と f25d5bc を静的に比較した。旧単独契約では、下記の欠如理由は有効な Task 入力に対する準備時の結果であり、先行する検査が失敗した場合はそちらの理由が返る。旧の通常構成は boundaryOptions を TaskExecutionBoundary に渡す（runner/src/execution/runner-task-ingress.ts:1078）。明示的なテスト専用 VM 構成は resource、OS、停止、owner、availability、queue を投入し、provider 権限3項目は投入しない（runner/src/runtime/installed-vm-task-boundary.ts:233）。Rust の通常 serve は TaskHost なしで、配布サービスも明示的な test-only VM 境界とリソース等の準備に成功した場合に限り InstalledVmTask を投入する。TaskHost がなければ claim lane は作られない（runner/crates/awop-runner/src/runtime.rs:627、:666、:1348、同 main.rs:606）。以下の Rust の具体的な投入は、この明示的 fixture 経路のもの。
1. resourceGate：旧は不正・欠如で resource-gate-unavailable、無効なら resource-gate-disabled（runner/src/execution/task-execution-gate-preparation.ts:193）。Rust は ResourcePolicy::default、probe と ProbeReport／ResourceEvidence を InstalledVmTask に投入し、resource_start_allowed が3種の証拠を検査する。probe・証拠不足時は host を構成せず、後の不適合時も SessionLane::ready が false となり受領しない（runner/crates/awop-runner/src/runtime/installed_vm_task.rs:60、:81、同 runtime/commands.rs:340、同 security/resource_limits.rs:42）。
2. osBoundary：旧 prepareTaskExecution は欠如・不正または非 macOS で os-boundary-unavailable（runner/src/execution/task-execution-gate-preparation.ts:144）。Rust は明示的設定から VmBoundary::new を作り InstalledVmTask に渡す。構築できなければ host なしで受領しない。fixture host に到達しても対象外 payload は os-boundary-unavailable で拒否する（runner/crates/awop-runner/src/main.rs:606、同 runtime/installed_vm_task.rs:60、:178、:439）。
3. stopCapability：旧は凍結済み observeDescendants を要求し、欠如時 process-group-stop-boundary-unavailable（runner/src/execution/task-execution-gate-capabilities.ts:107、同 task-execution-gate-preparation.ts:155）。Rust は独立の注入項目ではなく VmBoundary が生成する VmCapability を lifecycle owner に登録し、登録拒否時はその capability を停止する。境界自体が欠如すれば host がなく Task を受領しない（runner/crates/awop-runner/src/execution/vm_fixture.rs:350、同 runtime/installed_vm_task.rs:60）。
4. ownerPolicyResolver：旧は sourceEnvironment、allowedEnvironmentKeys、egressPolicy の検証済み解決を要求し、欠如・不正で owner-policy-unavailable（runner/src/execution/task-execution-gate-capabilities.ts:160、:192、同 task-execution-gate-preparation.ts:201）。Rust fixture は独立 resolver を投入せず、WorktreeHost に空 environment／許可キー、実行時に Repository egress を指定し、SessionLane が TaskIsolation::new を構成する。worktree または isolation が得られなければ Service::execute は worktree-boundary-unavailable、egress 作成失敗は os-boundary-unavailable（runner/crates/awop-runner/src/runtime/installed_vm_task.rs:319、:350、:462、同 runtime/commands.rs:516、同 runtime/execution.rs:356）。
5. runnerAvailability：旧は isTaskReceiptAllowed の欠如・例外で runner-availability-unavailable、false で runner-receipt-disabled（runner/src/execution/task-execution-gate-capabilities.ts:84、同 task-execution-gate-preparation.ts:178）。Rust は独立オブジェクトではなく Service::accepting_tasks、TaskHost::receipt_ready と ReceiptGate::check を SessionLane::ready／receipt_ready で組み合わせる。条件不成立時は受領を進めない。fixture の receipt_ready は登録と session を照合する（runner/crates/awop-runner/src/runtime/commands.rs:340、同 runtime/installed_vm_task.rs:270）。
6. executionSlotsQueue：旧は startHeavyExecution 欠如で execution-queue-unavailable（runner/src/execution/task-execution-gate-capabilities.ts:98、同 task-execution-gate-preparation.ts:186）。Rust Service::new は Slots::new(None) を必ず生成し、ingress::receive に渡す。Slots::heavy は閉鎖時 Closed、使用中 Busy、認可失敗 Unauthorized を返して処理を開始しない（runner/crates/awop-runner/src/runtime/execution.rs:208、:345、同 execution/slots.rs:25、:67）。独立注入値の欠如という状態は通常構成にない。
7. providerPermissionGate：旧は AI_CLI の許可準備に失敗すると execution-authorization-denied（runner/src/execution/task-execution-gate-preparation.ts:131）。Rust fixture には対応 gate の投入を確認できず、task_payload は REPOSITORY_COMMAND の固定コマンド以外と providerPermissionEnvelope を拒否する。resolve_scope は対象外 Task に None を返すため、この fixture では AI Task を開始しない（runner/crates/awop-runner/src/runtime/installed_vm_task.rs:178、:301）。
8. providerPermissionRevocationMonitor：旧 AI_CLI は readCurrent と waitForRevocation を要求し、欠如なら execution-authorization-denied（runner/src/execution/task-execution-provider-permission-revocation.ts:65、同 task-execution-gate-preparation.ts:163）。Rust fixture に対応

## 変更Path

- なし

## 検証

- git rev-parse --verify 84ab9b8^{commit}; git rev-parse --verify f25d5bc^{commit}: 両固定 commit がローカルに存在することを確認。
- git show / git grep（指定 read scope 内）: 旧・Rust の単独契約と呼出経路を静的に確認。VM・実装・テストは実行していない。git は read-only 環境の一時キャッシュ作成警告を出したが、対象ソースは取得できた。

## Findings

- なし

## Follow-up

- summary の providerPermissionRevocationMonitor および providerPermissionStatePort の比較が出力上で完結していないため、残り2項目の報告が必要。
