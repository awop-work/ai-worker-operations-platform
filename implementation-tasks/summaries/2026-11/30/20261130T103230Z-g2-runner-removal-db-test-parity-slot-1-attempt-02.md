# g2-runner-removal-db-test-parity 実行Summary

- Task: g2-runner-removal-db-test-parity
- Worker: slot-1
- Attempt: 2474a7fd-face-42f6-a11e-3785bb8be6e9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:32:30.808Z

## 実行結果

指定ファイルに既存の未コミット差分として三つのテストが存在していました。差分を保持し、変更は加えていません。フォーマット検査は成功しましたが、オフラインコンパイルと実 PostgreSQL での実行は検証できていません。

## 変更Path

- なし

## 検証

- cargo fmt --all -- --check: 成功。
- cargo test --locked --offline --test runner_session_http --no-run: 失敗。Cargo が既存の awop-protocol Git checkout ディレクトリへの書き込みを拒否され、依存関係を解決できませんでした。権限を迂回していません。
- git diff --check -- crates/awop-control-plane/tests/runner_session_http.rs: 成功。

## Findings

- 報告（未検証）: 既存差分のケースは crates/awop-control-plane/tests/runner_session_http.rs の unregister_mid_transaction_failure_rolls_back_all_edges、session_connect_racing_unregister_leaves_no_usable_session、credential_finalize_racing_unregister_leaves_no_usable_replacement です。いずれも ignored テストです。
- 報告（未検証）: ロールバックケースは対象 Runner に限定した一時的な CHECK 制約を追加し、正常なテスト進行中に削除します。途中でプロセスが中断された場合は制約と fixture が残り得るため、使い捨て DB が必要です。
- 報告（未検証）: テストの実行結果と受入条件の充足は、PostgreSQL 16 上で未確認です。

## Follow-up

- Coordinator は依存関係を利用できる環境でオフラインコンパイルを再実行し、移行済みの使い捨て PostgreSQL 16 上で上記三ケースを個別に実行してください。fixture は接続先 DB 名 awop_cp_fixture を要求します。
