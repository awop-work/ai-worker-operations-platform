# AWOP-06-02-C0 Rust移植の引継ぎ

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T17:24:33Z

## 実行結果

初回 RECEIVE を Runner の認証付き API に接続した。現在の Queue、親 Task の予約、競合判断に使った DB スナップショットを照合する。Claim、Lease、Reservation、Execution、Outbox と Workflow 開始の証跡を一つの取引で確定し、同じ受領操作の再送には保存済みの結果を返す。

## 変更Path

- `crates/awop-control-plane/src/runner_task_receipt.rs`
- `crates/awop-control-plane/src/receipt_conflict_snapshot.rs`
- `crates/awop-control-plane/src/receipt_waiting_admission.rs`
- `crates/awop-control-plane/src/receipt_workflow_start.rs`
- `crates/awop-control-plane/src/claim_reservation.rs`
- `crates/awop-control-plane/src/runner_session.rs`

## 検証

- 整形、Clippy、Rust のオフラインテストが成功。受領要求の digest は既存の正規化順で計算するケースを確認した。

## Follow-up

実 PostgreSQL の並行・再起動試験、RESUME、指示取得時の Workflow Continuation は未実施。競合判断の照合は保存入力と現在の構造を比較し、旧処理のロケール依存の digest は再計算しない。
