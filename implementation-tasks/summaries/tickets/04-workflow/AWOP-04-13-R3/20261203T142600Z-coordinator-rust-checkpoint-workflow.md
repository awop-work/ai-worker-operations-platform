# AWOP-04-13-R3 CheckpointのWorkflow履歴

- Worker: Coordinator
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T14:26:00Z

## 実行結果

Checkpointの命令参照に、元命令と照合済みの `workflow` と、同じ命令の終端結果として検証した `resultWorkflow` を保存する。旧Rust形式に両項目がなければ、従来の命令ID、digest、状態、通知状態の比較で復旧できる。保存済みの項目が現在のJournalと違う場合は復旧を拒否する。

## 変更Path

- `crates/awop-runner/src/runtime/lease_checkpoint.rs`
- `crates/awop-runner/src/recovery/local.rs`

## 検証

- Runner `1699715` の作業ツリーで `cargo test --locked --offline -j 2 -p awop-runner --lib checkpoint` は5件成功、失敗0。既存のローカルGitとJournalを使ったCheckpoint試験でWorkflowを保存して読み戻した。別実行の結果を履歴に載せず、旧形式の参照を受理し、変更された結果情報を拒否することも確認した。
- 対象2ファイルの `git diff --check` は成功した。

## Follow-up

- 通常STOP／CHECKPOINTの実停止または自然終了と資源解放を、現在のHostと元命令に結ぶ。保存後のGit／Journalを確認した受領証の生成、耐久再送、Control Planeでの受理は残る。
