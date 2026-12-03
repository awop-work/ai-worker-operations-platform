# AWOP-09-22-C3 Rust移植の引継ぎ

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T17:47:46Z

## 実行結果

Runner 本人が担当する Task を、対象 Project と端末の Binding を確認して返す。依存、Queue、Map、競合、実行枠の理由を付け、題名から秘密らしき文字列とローカルパスを除く。

## 変更Path

- `crates/awop-control-plane/src/runner_task_read.rs`
- `crates/awop-control-plane/src/runner_task_receipt.rs`
- `crates/awop-control-plane/src/runner_session.rs`

## 検証

- 閉じた応答の形と題名の扱いを Rust テストで確認した。

## Follow-up

実 PostgreSQL に対する他 Project・他担当者・同一 Runner 上の並行受領は未検証。
