# AWOP-09-19-C11-D1-R1 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `runner`
- Updated At: 2026-12-05T23:29:16Z

## 実行結果

停止を確認した旧FinalizerのPUSHまたはDraft PRについて、保護済みの照合証拠と現在も一致するCheckpoint、Journal、Worktreeを確認し、担当者の明示的な再開要求に接続した。Control Planeが新Executionを受理した後だけ旧Checkpointを保管し、旧Journalの行を変えず、その行を整理済みと判断する記録を残す。

## 変更Path

- `crates/awop-runner/src/recovery/local.rs`
- `crates/awop-runner/src/recovery/reconnect.rs`
- `crates/awop-runner/src/runtime/execution.rs`
- `crates/awop-runner/src/runtime/recovery_session.rs`
- `crates/awop-runner/src/runtime/task_cli.rs`

## 検証

- `cargo test --offline --locked --lib installed_finalizer_recovery_candidate`（ローカルProtocolと検証用マニフェスト）1件成功。旧Journalを残し、照合済みの行だけ再読込後も整理済みとなることを確認した。旧セッションや行が異なる場合、保管したCheckpointがない場合、結果不明のCommitを拒否した。
- 同じテスト実行物で `fresh_claim_waits_for_previous_git_delivery` と `installed_stopped_finalizer_reconnect_receipt_rejects_other_assignment` の2件が成功した。
- `git diff --check` が成功。

## Findings

- 旧Journalを更新して成功扱いにする処理はない。永続化の途中で再起動し、照合済み記録と保管済みCheckpointがそろわない場合は次の受領を止める。
- 通常CLIから新旧の実プロセスまでを通した試験は実施していない。Control Planeの段階選択、配布前の排出、署名済みRunnerを用いる検証が残る。

## Follow-up

- 照合済みの段階をControl PlaneとRunnerの間で同じ結果として扱い、完了済み操作が再発行されないことを確認する。
