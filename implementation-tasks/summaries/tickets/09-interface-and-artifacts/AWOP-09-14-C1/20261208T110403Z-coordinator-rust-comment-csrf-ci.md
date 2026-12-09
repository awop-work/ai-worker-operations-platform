# AWOP-09-14-C1 コメント投稿のCSRF拒否と保存状態

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v13`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T11:04:03Z

## 実行結果

認証済みのTaskコメントAPIで、初回の一覧が空であること、正規投稿を1件保存して再取得できることを確認した。同じ認証済みSessionからCSRFの確認情報を欠いた投稿は拒否され、既存コメント1件とTaskの行は変わらなかった。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`
- `.github/workflows/ci.yml`

## 検証

- `comment_with_missing_csrf_cannot_add_or_replace_saved_content` は専用PostgreSQLで1件成功、失敗・スキップ0件。成功POSTの識別子、投稿者、Task ID、本文を照合した。
- Rustフォーマット、対象Clippy、CIのYAML・シェル構文、基準ツリーへのパッチ適用検査が成功。

## Findings

- 旧 `control-plane@26d9455` の `task-comment-fixture.ts:351` が検証するTask状態、内部工程、バージョン、更新日時はTask行全体の照合に含まれる。エラー文字列の差はこの試験の判断対象から外した。 [旧ゲートの照合](../../../2026-12/08/20261208T104911Z-review-g2-comment-http-legacy-gate-f9c1ecf-slot-1-attempt-01.md)

## Follow-up

- 統合候補の必須CIで新規試験の実行を確認する。旧CIは現行版に残っている。
