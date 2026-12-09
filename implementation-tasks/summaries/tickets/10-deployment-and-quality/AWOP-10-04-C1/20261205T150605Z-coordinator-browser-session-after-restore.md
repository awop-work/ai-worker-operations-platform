# AWOP-10-04-C1 復元後のブラウザ再認証

- Worker: Coordinator
- Attempt: 復元前後のOAuth状態とブラウザセッションを実DBで確認
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-05T15:06:05Z

## 実行結果

復元前に発行したCookieで利用者情報を取得できた。復元世代を進めると旧Cookieは拒否され、復元前に消費済みのOAuth状態からは新しいセッションを作れなかった。復元後の新しいOAuth状態から発行したCookieでは、同じ利用者として認証できた。新旧セッションの世代と状態をPostgreSQLで照合した。

## 変更Path

- `crates/awop-control-plane/src/oauth_login.rs` の試験と `.github/workflows/ci.yml` の復元用DB試験の選択。OAuthの製品コードの変更なし。

## 検証

- `oauth_login.rs@319e77b7` にある `oauth::oauth_login::tests::restore_requires_fresh_oauth_login_for_browser_session` は1件成功。80件のMigrationを適用した専用PostgreSQLで、保持試験の直後に実行した。CIの選択行を `ci.yml@c88efaf4` で確認した。`git diff --check` は成功。[保持試験](../AWOP-10-03-R6/20261205T150605Z-coordinator-scheduled-backup-rollback.md)

## Findings

- OAuth開始と `GET /api/auth/me` は実際のRustのHTTPルートを使用した。GitHubの本人確認結果だけを合成値としてセッション発行処理に渡した。外部GitHub、ブラウザ画面、配布版は今回未検証。[Workerの変更記録](20261205T150208Z-slot-1-attempt-02.md)

## Follow-up

- 配布版での外部OAuthとWeb画面の確認は移植計画で追う。
