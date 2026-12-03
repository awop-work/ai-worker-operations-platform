# review-provider-two-ports-dec02 実行Summary

- Task: review-provider-two-ports-dec02
- Worker: slot-2
- Attempt: 768855f5-8759-4476-9c1a-8a77d525d017
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T13:07:34.780Z

## 実行結果

確認した事実（旧 84ab9b8／Rust f25d5bc）:

1. providerPermissionRevocationMonitor: 旧では呼出側の taskHost.boundaryOptions から ingress を経て投入され、実行前の現在権限確認と実行中の取消監視に使う。通常構成が実装を自動生成する箇所は確認できない（src/runtime/remote-cancel-production-host.ts:779、src/execution/runner-task-ingress.ts:1078、src/execution/task-execution.ts:294,700）。
Rust の通常 serve は TaskHost を投入せず、InstalledVmTask にも相当ポートはない。前者は Task 受付時に Host 不在、後者は task_payload が AI_CLI を拒否する入口となる（crates/awop-runner/src/runtime.rs:627,654,676、crates/awop-runner/src/runtime/installed_vm_task.rs:50,178）。
旧では AI_CLI の準備時に monitor が欠けると execution-authorization-denied で開始前に拒否される（src/execution/task-execution-gate-preparation.ts:163、src/execution/task-execution-provider-permission-revocation.ts:65）。

2. providerPermissionStatePort: 旧では同じ boundaryOptions から投入され、安全停止後に execution 無効化・lease 解放・WAITING への原子的遷移を呼ぶ。呼出側がトランザクションを所有する（src/execution/runner-task-ingress-parsing.ts:374,409、src/execution/task-execution-provider-permission-revocation.ts:104,190、src/execution/task-execution.ts:552）。
Rust の通常 serve と InstalledVmTask のいずれにも相当ポートの投入は確認できず、入口は上記と同じ Host 不在または AI_CLI 拒否である（crates/awop-runner/src/runtime.rs:627,676、crates/awop-runner/src/runtime/installed_vm_task.rs:178）。
旧では AI_CLI の準備時に state port が欠けると execution-authorization-denied で開始前に拒否される（src/execution/task-execution-gate-preparation.ts:163、src/execution/task-execution-provider-permission-revocation.ts:78）。

判断: 旧・Rust の通常構成で実行中の AI タスクがこの欠如の波及を受けたとは断定できない。旧では両ポート欠如時は開始前に拒否され、Rust の確認した通常経路は Host 不在、VM 経路は AI_CLI を受け付けない。外部から旧へ有効なポートを注入した構成や、実際の稼働状態はこの静的照合だけでは確定できない。

## 変更Path

- なし

## 検証

- git grep / git show 84ab9b8 および f25d5bc（指定された src・crates 内）: 固定コミットの投入・準備・実行・受付経路を静的照合。実行テストや稼働環境の観察は行っていない。作業ツリーの未コミット変更は比較対象に含めていない。
- rg（指定された Rust parity 資料）: 旧処理の対応先を個別確定できていない記録を確認し、結論は固定コミットの原典で照合した。

## Findings

- なし

## Follow-up

- なし
