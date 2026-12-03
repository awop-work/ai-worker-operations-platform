# AWOP-04-13-R3 通常Checkpointの受信と元命令の照合

- Worker: Coordinator
- Attempt: 通常Checkpointの直接実装
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T14:03:29Z

## 実行結果

既存の認証済み通常ClaimでCHECKPOINT／STOPをCANCELから分けた。Runnerの保護Journalを使い、元のCommandとOperation、同じProject／Repository／Task／Execution／Session／復元世代、承認済みのTask Contractが一致するものを特定する。

## 変更Path

- `crates/awop-runner/src/runtime/commands.rs`
- `crates/awop-runner/src/runtime/installed_vm_task.rs`
- `crates/awop-runner/src/runtime/lease_checkpoint.rs`

## 検証

- runner `1699715` の現在の作業ツリーで `cargo test --offline -j 2 -p awop-runner --lib checkpoint` は4件成功、失敗0。通常Claimのdigest改変と別実行、元Command／Operation、Scope、追加field、契約変更に対する拒否を確認した。
- `git diff --check` は成功した。

## Findings

- CP `3dc0c73` の `runner_workflow_stop_checkpoint.rs` は、同じ実行の成功済みSTARTにあるIMPLEMENTATION段階と承認済み契約を載せて命令を発行する。
- 受信・照合後に実停止を証明する処理と、自然終了の解放証拠を永続記録へ投影する処理が残る。現在は通常Checkpointの成功Receiptを発行しない。

## Follow-up

- 通常Checkpointを実停止またはHostが確認した自然終了・資源解放に接続し、保存後に読み戻す。その保存と元命令を検証したReceiptだけを耐久配送し、Ack喪失後も同じ結果を再送する。
