# AWOP-02-03-D2 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／ロール変更のUTF-8互換性
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T23:31:08Z

## 実行結果

認証済みの `PATCH /api/projects/{projectId}/roles` で、先頭BOM付きJSONを解釈した上で既存の認可・入力・版の照合を行う。追加ロールの変更後に、応答の版とDB上のロールの版がともに1になった。

## 変更Path

- `crates/awop-control-plane/src/browser.rs`、`crates/awop-control-plane/src/browser_role_mutations.rs`、`crates/awop-control-plane/tests/browser_auth_http.rs`。

## 検証

- Control Plane `3dc0c73` を基点とする作業ツリーで、対象ブラウザー試験33件と隔離PostgreSQLの認証済みHTTP試験1件に成功。NodeとDBの確認はプロジェクト作成の検証と同じ実行で行った。[検証結果](../AWOP-02-02-D2/20261203T233108Z-coordinator-rust-browser-json-compatibility.md)

## Findings

- 旧Control Plane `26d9455` の `src/app/api/projects/[projectId]/roles/route-implementation.ts` はNode 24の `Request.json()` を使用する。先頭BOMを2個まで許し、不正UTF-8を置換文字で読み込んでからJSONとロール入力の検証を行う。

## Follow-up

- 修正を含む配布版でロール変更を確認する。
