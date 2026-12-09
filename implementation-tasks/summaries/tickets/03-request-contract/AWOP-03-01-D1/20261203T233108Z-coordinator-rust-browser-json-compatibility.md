# AWOP-03-01-D1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／依頼の作成・状態変更・取下げのUTF-8互換性
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T23:31:08Z

## 実行結果

認証済みの依頼作成、状態変更、取下げで先頭BOM付きJSONを受理する。同じ作成キーをBOM付きと通常のJSONで送っても作成結果が一致し、作成監査は1件だった。

## 変更Path

- `crates/awop-control-plane/src/browser.rs`、`crates/awop-control-plane/src/request_mutations.rs`、`crates/awop-control-plane/tests/browser_auth_http.rs`。

## 検証

- Control Plane `3dc0c73` を基点とする作業ツリーで、対象ブラウザー試験33件と隔離PostgreSQLの認証済みHTTP試験1件に成功。BOM付きの依頼作成、状態変更、取下げと既存のCSRF・状態競合の拒否を同じHTTP試験で確認した。[検証結果](../../02-project-access/AWOP-02-02-D2/20261203T233108Z-coordinator-rust-browser-json-compatibility.md)

## Findings

- 旧Control Plane `26d9455` の `src/app/api/projects/[projectId]/requests/route-input.ts` は `Request.json()` を使用する。Node 24.22.3に合わせて先頭BOMを2個まで許し、不正UTF-8を置換した後で既存のJSON・入力検証を行う。

## Follow-up

- 修正を含む配布版で依頼の作成、状態変更、取下げを確認する。
