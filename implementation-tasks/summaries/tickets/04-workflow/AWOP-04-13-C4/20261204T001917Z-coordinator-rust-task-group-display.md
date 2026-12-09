# AWOP-04-13-C4 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／初回計画のグループ表示名
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-04T00:19:17Z

## 実行結果

初回計画で新しく作ったTask Groupに、サーバー側の表示名 `Request task plan` を保存する。保存済みグループのProject、ID、版、作成・更新時刻を使う。Plan、Task、影響、キューと同じTransactionで保存する。

## 変更Path

- `crates/awop-control-plane/src/request_initial_plan_store.rs`

## 検証

- 既存PostgreSQLの隔離DBに80件のMigrationを適用・照合した。`stores_initial_graph_queue_and_conflict_in_one_transaction` と `project_and_task_shapes_use_the_fixed_dashboard_schemas` の2件が成功した。試験後に隔離DBを削除した。
- 初回の受理前は表示名の行が0件、受理後は1件だった。再送および既存グラフの再利用後も、版・時刻を含め同じ1件だった。
- `git diff --check` は成功した。

## Findings

- 旧Control Plane `26d9455` の `request-production-composition.ts` は同じ固定名を保存する。Rust `3dc0c73` の `browser_dashboard.rs` は、Project・Group IDと版・時刻が一致する既存行から表示名を読む。
- [Workerの実行記録](./20261204T001511Z-slot-1-attempt-01.md)と、現在の差分を照合した。

## Follow-up

- 修正を含む配布版で本人向けDashboardの表示を確認する。
