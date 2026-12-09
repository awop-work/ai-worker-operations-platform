# AWOP-06-01-I1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／依存の版照合と受領HTTP
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T22:35:14Z

## 実行結果

[依存版照合の局所検証](./20261203T150135Z-coordinator-rust-receipt-dependency-versions.md)に続き、認証済みRunnerの受領HTTPを使ってDBの保存件数を確認した。依存タスクがすべて完了していても版が不一致なら受領を拒否する。版がそろうと、同じ要求で一度だけ実行が作られる。

## 変更Path

- `crates/awop-control-plane/src/runner_task_receipt.rs` の既存試験

## 検証

- `cargo test --locked --offline -j 2 -p awop-control-plane --lib receipt_dependency_versions_match_legacy_eligibility -- --ignored` は1件成功。新規受領、拒否、再送を同じ専用DBで確認した。
- `awop-db apply-local prisma/migrations` と `awop-db check-local prisma/migrations` は80件すべて成功。検証に作成したDBを削除した。
- 対象の `rustfmt --check` と `git diff --check` は成功。

## Findings

- 版不一致の入力に対応する現在の競合判定を用意したうえで、公開受領HTTPは `TASK_NOT_RECEIVABLE` を返した。Claim、Execution、Lease、START、Workflow証跡は0件。
- 版を一致させた対照では各1件が保存され、同じ要求を送ると同じExecution IDを含む `DUPLICATE` が返った。
- `crates/awop-control-plane/src/browser_task_receipt.rs` も同じ受領判定を使う。今回実行したHTTPはRunnerの入口。

## Follow-up

- 署名済みRunnerとStagingで、同じ受領条件と結果保存を確認する。
