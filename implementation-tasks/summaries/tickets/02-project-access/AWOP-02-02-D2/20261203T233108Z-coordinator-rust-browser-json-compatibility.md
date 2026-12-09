# AWOP-02-02-D2 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／プロジェクト作成のUTF-8互換性
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T23:31:08Z

## 実行結果

認証済みの `POST /api/projects` で、先頭にUTF-8 BOMが1個あるJSONを旧Control Planeと同じように受理する。受理した名前と作成者の管理者権限を既存の取引で保存する。

## 変更Path

- `crates/awop-control-plane/src/browser_project_create.rs`、`crates/awop-control-plane/tests/browser_auth_http.rs`。

## 検証

- `cargo test --locked --offline -j 2 -p awop-control-plane --lib browser` は33件成功、失敗0、ignore指定3件。認証済みの `session_http_matches_cookie_csrf_and_persisted_transition` は隔離PostgreSQLで1件成功。Migration 80件を適用・照合し、終了後に隔離DBを削除した。対象Rustファイルの整形確認と `git diff --check` は成功。

## Findings

- 旧Control Plane `26d9455` の `src/app/api/projects/creation-route-implementation.ts` では、厳格なUTF-8デコーダーが先頭BOMを1個だけ取り除く。Node 24.22.3で厳格なデコーダーとFetchのデコーダーを計18条件比較した。Rust側はBOMが2個ある本文と不正UTF-8を拒否する。

## Follow-up

- 修正を含む配布版でプロジェクト作成を確認する。
