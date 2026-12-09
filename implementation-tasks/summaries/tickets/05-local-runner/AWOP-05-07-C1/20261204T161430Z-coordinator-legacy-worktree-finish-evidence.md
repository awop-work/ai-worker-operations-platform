# AWOP-05-07-C1 変更済み旧Worktreeの再開に必要な証拠

- Worker `coordinator`
- Attempt 手動調査
- Outcome `partial`
- Execution Repository `runner`
- Updated At 2026-12-04T16:14:30Z

## 実行結果

旧Runnerの安全停止結果にあるCheckpoint Receiptを、発行済みのWorktreeに結び付ける経路を確認した。通常のGit管理ファイルだけでは、チェックアウトの完了を判定できないことを隔離した合成リポジトリで確認した。再開の製品実装は引き続き未対応。

## 変更Path

- なし

## 検証

- 合成リポジトリで `git worktree add` と `git worktree add --no-checkout` の状態を比較した。後者でindexだけを作ると、追跡ファイルが欠けたまま、前者と同じ管理ファイルがそろった。通常作成側ではステージ済み・未ステージ変更を同時に作り、Gitが両方を報告することを確認した。
- 旧版 `runner@84ab9b8:src/runtime/task-checkpoint-host.ts:264-339,475-521` はACTIVEのWorktreeを照合し、Checkpointを読み戻してGitの状態を再確認してから、checksum、実行、Session、復元世代、Git digestを持つReceiptを生成する。`src/execution/runner-task-ingress.ts:325-366` では、通常Checkpointの安全停止結果を `CHECKPOINT` のJournal行に保存する。
- 現行 `runner@1699715` の `crates/awop-runner/src/runtime/lease_checkpoint.rs:306` は同じCheckpointに対するRustの停止確認ファイルを必要とする。`src/runtime/lease_checkpoint/normal.rs:384` でJournalを照合する際も、Rust形式の `NORMAL_CHECKPOINT` と `payload` を期待する。

## Findings

- 旧Receiptと保護されたJournalの一致は、保存後の再確認を通過した根拠になる。現在の登録・Binding、作業ツリーの派生パス、ブランチ、HEAD、indexと作業内容のdigestも照合が必要。ファイル名や`ORIG_HEAD`の存在だけでは、発行完了や作業内容の一致を確認できない。[旧Worktreeの調査結果](../../../2026-12/04/20261204T160649Z-review-legacy-worktree-issuance-proof-slot-1-attempt-01.md)

## Follow-up

- 通常再開の認証済み経路で、対応する旧Receiptを現在のJournal・停止状態に照合し、変更済みWorktreeの厳密なGit照合へ接続する。作業ファイル、index、ブランチを維持し、途中作成、別Binding、digest不一致を拒否する回帰が必要。
