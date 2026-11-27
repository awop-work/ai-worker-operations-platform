# AWOP-05-11-C2 Runner 通常起動と Worktree Finalizer

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T10:12:44Z

## 実行結果

旧 Runner の通常起動は OS 境界がなければ Task の開始を拒否する。Rust の試験用 VM が発行した Worktree を Finalizer に接続し、登録、世代、ローカルの利用許可、両方の Binding、Worktree と Branch を照合する。停止と共有解除を確認できた取消しでは、Worktree を取消し済みとして保持する。

## 変更Path

`crates/awop-runner/src/runtime/installed_vm_task.rs`

## 検証

固定 Protocol `529b0604741e1a0a2aecc2216fad9d601eb772d6` でワークスペース278件、OS 資源計測付きの所有権回帰1件、旧 Runner の OS 境界不足を確認する対象テスト1件が通過した。`cargo fmt --all -- --check` と `git diff --check` も通過した。

## Findings

旧版 `src/runtime/installed-vm-task-boundary.ts` と `src/execution/task-execution-gate-preparation.ts`、正式 R12 は通常起動で境界がない場合の拒否を裏づける。Rust の `runtime/lease_stop.rs` には installed service で承認済み Task Contract を供給する配線がなく、`runtime/execution.rs` は Checkpoint が残る場合に新規受領を止める。再接続後の Checkpoint 照合と Cancel の手動再試行は未接続。

## Follow-up

旧版 `src/runtime/task-checkpoint-host.ts` にある承認済み Workflow と Journal の対応、旧 Execution の確定停止と Worktree の読取証拠を揃え、実 Controller を使わない再接続試験で受入を続ける。
