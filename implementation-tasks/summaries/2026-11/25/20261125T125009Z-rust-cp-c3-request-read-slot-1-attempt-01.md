# rust-cp-c3-request-read 実行Summary

- Task: rust-cp-c3-request-read
- Worker: slot-1
- Attempt: d48946f8-7aa6-4e90-bf6a-26107add5f4e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T12:50:09.614Z

## 実行結果

GET route の入口、入力検証、認証、Project 閲覧権限の確認を追加しました。一覧・詳細のデータ取得と Contract Version の公開応答は未実装で、認可後は 503 を返します。受入条件は未達です。

## 変更Path

- crates/awop-control-plane/src/browser_requests.rs

## 検証

- env CARGO_HOME=[local path omitted] RUSTUP_TOOLCHAIN=stable CARGO_NET_OFFLINE=true cargo test --workspace --locked --offline: 失敗。既存 unit test 35 件は成功、DB test 3 件は専用 PostgreSQL が必要なため ignored。http_contract の listed_operations_without_handlers_do_not_return_success が 4 と 1 の不一致で失敗。新 module は未登録のため、このコマンドではコンパイル・テストされていない。
- env RUSTUP_TOOLCHAIN=stable rustfmt --edition 2024 --check crates/awop-control-plane/src/browser_requests.rs: 成功。

## Findings

- 報告（未検証）: 旧 route の一覧は承認済み公開 projection と本人の承認前 Request を分け、詳細は Requester 本人に限定する。
- 報告（未検証）: 新 module の SQLx データ取得、Contract・Approval・Evidence の projection、合成 DB による Project 分離と不存在の確認は未実施。

## Follow-up

- 認可条件を維持した一覧・詳細の SQLx 読み取りと既存ワイヤ形式を完成させ、新 module を登録した状態で型検査と専用 DB fixture を実行する。
- workspace test の http_contract 失敗を調査する。
