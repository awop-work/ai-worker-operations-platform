# g2-runner-removal-db-test-parity 実行Summary

- Task: g2-runner-removal-db-test-parity
- Worker: slot-1
- Attempt: cd0af025-d21b-4413-a40e-19f991ae3f8c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:23:50.592Z

## 実行結果

Runner 登録解除のロールバックと競合を検証する Rust 統合テストを3件追加しました。既存の変更は保持しました。

## 変更Path

- crates/awop-control-plane/tests/runner_session_http.rs

## 検証

- cargo fmt --all -- --check: 成功
- cargo test --locked --offline --test runner_session_http --no-run: 成功
- git diff --check -- crates/awop-control-plane/tests/runner_session_http.rs: 成功

## Findings

- 報告（未検証）: 追加したケースは unregister_mid_transaction_failure_rolls_back_all_edges、session_connect_racing_unregister_leaves_no_usable_session、credential_finalize_racing_unregister_leaves_no_usable_replacement です。いずれも crates/awop-control-plane/tests/runner_session_http.rs にあり、個別に選択できます。
- 報告（未検証）: 実 PostgreSQL での実行は未検証です。3ケースは isolated PostgreSQL 用の ignored test です。
- 報告（未検証）: ロールバックケースは対象 Runner の行に限定した一時的な CHECK 制約を使用し、HTTP リクエスト後に解除します。実行には専用 DB のテーブル変更権限が必要です。異常終了時には fixture や制約が残る可能性があります。

## Follow-up

- Coordinator は disposable PostgreSQL 16 上で、追加した3ケースをそれぞれ --ignored で実行し、永続状態と競合結果を確認してください。
