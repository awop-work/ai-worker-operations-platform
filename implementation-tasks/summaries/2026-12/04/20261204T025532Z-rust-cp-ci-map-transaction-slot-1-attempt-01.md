# rust-cp-ci-map-transaction 実行Summary

- Task: rust-cp-ci-map-transaction
- Worker: slot-1
- Attempt: 69559d6e-a6eb-485a-955a-5caba1addb15
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-04T02:55:32.198Z

## 実行結果

CI に両方の Map トランザクション回帰テストを追加しました。公開適用テストは共有 fixture のクローンと専用データを使用し、書込テストは共有 fixture 上でロールバックします。専用 PostgreSQL DB での成功確認は未完了です。

## 変更Path

- .github/workflows/ci.yml
- crates/awop-control-plane/src/map_incremental_application.rs

## 検証

- cargo test --workspace --locked --offline --lib -- --ignored --test-threads=1 map_incremental_task_completion_and_rejection_are_transactional publish_rolls_back_the_map_on_task_rejection_and_completes_the_review_atomically: 両テストが選択されましたが、CREDENTIALS_DIRECTORY 未設定のため両方失敗しました。専用 DB の準備時に Docker API へのアクセスが権限拒否され、DB 上の検証は実行できませんでした。
- git diff --check: 成功。
- workflow の run スクリプトを bash -n で検査: 成功。
- rustfmt --edition 2024 --check crates/awop-control-plane/src/map_incremental_application.rs: 成功。

## Findings

- 報告（未検証）: 既存の CI 差分を保持しました。既存 DB の削除やリセットは行っていません。
- 報告（未検証）: 公開適用用 fixture の SQL と、両テストの実 DB 上での結果は未検証です。

## Follow-up

- Docker API と既存 awop-local-postgres を利用できる環境で、専用の一時 DB を準備し、指定された Rust コマンドの両テストが成功することを確認してください。
