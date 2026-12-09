# AWOP-05-10-R70 旧Runnerの会話結果の再送とCLI入力

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-05T01:06:45Z

## 実行結果

旧RunnerのJournalに保存した依頼受付と影響分析の成功結果を、通常起動のRust Runnerが同じID・内容で再送する。現在のセッションで命令を受領し、保存済み命令と復元世代が一致した場合に限る。応答が得られなかった場合も同じ結果を使い、Journalを変更しない。結果が未確定の場合、保存済みのセッション・命令・世代が一致しない場合は再送を拒否する。

会話CLIの `--command-file` は、通常ファイルに含まれる不正なUTF-8を置換文字に変換する。旧版と同じ128 KiBの上限を変換後にも適用する。

## 変更Path

- `crates/awop-runner/src/conversation/host.rs`
- `crates/awop-runner/src/conversation/journal.rs`
- `crates/awop-runner/src/runtime/installed_conversation.rs`
- `crates/awop-runner/src/main.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-runner --lib --no-run` でビルドし、試験バイナリを `conversation` で絞って実行。23件成功。既存の通常起動経路と模擬HTTPで、依頼受付・影響分析の再送、応答喪失後の同一結果、既存Journalの保持、別世代と別命令の拒否を確認した。
- `cargo test --locked --offline -j 2 -p awop-runner --bin awop-runner --no-run` でビルドし、試験バイナリの2件が成功。旧版が使うNodeのUTF-8変換と照合し、正常な日本語、変換後に上限を超える入力、通常ファイル以外の拒否を含めて確認した。
- Runnerと要件リポジトリで `git diff --check` が成功。

## Findings

- 旧 `runner@84ab9b8` の `src/runtime/runner-conversation.ts` は構造化された成功結果を保存したまま再送する。現行の `control-plane@3dc0c73` の作業ツリーでは `crates/awop-control-plane/src/runner_conversation_delivery.rs` が保存済み結果と内容を照合する。Runner側で成功状態を書き換えると照合を通らない。
- [Runnerの構造化要件整理](../../../../05-local-runner/tickets/AWOP-05-10-R70-request-intake-runner.md)と[Control Planeの配送](../../../../09-interface-and-artifacts/tickets/AWOP-09-21-C14-control-runner-conversation-delivery.md)の同一結果再送を維持する。

## Follow-up

- 署名済みRunnerとStagingの組み合わせでは未検証。CLI入力のうち名前付きパイプは引き続き受理に差がある。
