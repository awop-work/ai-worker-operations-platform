# AWOP-04-13-R3 通常Checkpointの再送

- Worker: Coordinator
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T15:17:09Z

## 実行結果

先に保存したCheckpointとJournalを照合している間に、元命令の結果に対する204が届くと、従来の再送は通知状態の差で止まった。通常Checkpointでは、完了済み命令の未通知から通知済みへの遷移を許容する。命令ID、結果、作業ツリーの内容は引き続き照合する。

稼働中のローカル実行がある間は、自然終了済みの命令のCheckpointを確定しない。回復処理と受領証の送信には同じ排他を使う。

## 変更Path

- `crates/awop-runner/src/runtime/commands.rs`
- `crates/awop-runner/src/runtime/lease_checkpoint.rs`
- `crates/awop-runner/src/runtime/lease_checkpoint/normal.rs`
- `crates/awop-runner/src/recovery/local.rs`

## 検証

- Runner `1699715` の作業ツリーで `cargo test --locked --offline -j 2 -p awop-runner --lib checkpoint` は6件成功。
- 最初の送信が503になった後で元命令の通知を完了し、再送の本文と受領証が初回と一致すること、およびCheckpointが204後に通知済みになることを確認した。HTTP応答には既存の試験用ポートを使用した。
- `git diff --check` 成功。
- 制限付き環境での全体試験は248件成功、25件失敗、3件ignore。書き込み範囲外にJournalを作る試験とローカルソケット起動試験の失敗を個別に確認した。実行権限を得て再検証し、全体で273件成功、0件失敗、3件ignore。

## Follow-up

実行中の命令を対象にする旧版は、作業状態を保存してから同じ実行を停止し、元命令の永続結果を待って受領証を返す。この経路の接続と、正規配布版から実Control Planeへの送達・DB保存が残る。
