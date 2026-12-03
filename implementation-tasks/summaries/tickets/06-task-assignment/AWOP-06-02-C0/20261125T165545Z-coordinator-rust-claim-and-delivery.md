# AWOP-06-02-C0 Rust移植の引継ぎ

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T16:55:45Z

## 実行結果

受領処理の保存部品に、同じ操作の再送時に保存済みのClaim・Lease・Reservation・Commandを照合する処理と、親Taskから引き継ぐ予約の例外を追加した。既存のOutboxにある実行指示をRunnerへ返す経路をRustプレビューに追加した。返却するペイロードは既存RunnerとRust Runnerが同じdigestを計算できる順序で送る。

## 変更Path

- `crates/awop-control-plane/src/assignment.rs`
- `crates/awop-control-plane/src/claim_reservation.rs`
- `crates/awop-control-plane/src/lease_store.rs`
- `crates/awop-control-plane/src/runner_lease_check.rs`
- `crates/awop-control-plane/src/runner_lease_command.rs`
- `crates/awop-control-plane/src/runner_task_command_claim.rs`
- `crates/awop-control-plane/src/runner_session.rs`

## 検証

- Rustワークスペースのオフラインテストは成功。ペイロードの並び順とハッシュの保持を対象テストで確認した。
- 実PostgreSQLでの同時受領、予約競合、再起動後の再送は未実施。

## Follow-up

Eligibility・Admission・Queueの判断を経由する受領APIに保存部品を接続する。既存TypeScriptが指示取得時に呼び出すWorkflow Continuationを移す。直近のWorker報告は changes requested のまま。
