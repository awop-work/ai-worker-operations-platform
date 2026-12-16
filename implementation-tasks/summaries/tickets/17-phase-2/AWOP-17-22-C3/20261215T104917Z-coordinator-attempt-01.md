# AWOP-17-22-C3 Staging入口とログイン復帰経路の確認

- Worker: coordinator
- Attempt: 手動確認 01
- Outcome: completed
- Execution Repository: ops
- Updated At: 2026-12-15T10:49:17Z

## 実行結果

隔離したChromeで、最初のBasic認証1回で模擬ログインからProjectへ戻れた。許可外は403、ログアウト後の別タブは401になった。実環境の確認は別チケットで行う。 [担当者の検証記録](./20261215T104537Z-slot-2-attempt-01.md)

## 変更Path

`f6432c17a` に対する `deployment/staging/` の `Caddyfile`、`README.md`、`validate-release.sh` と `tools/awop-ops/src/release.rs`。[初回の起動失敗](./20261215T102632Z-coordinator-attempt-01.md)に対し、構文検査用コンテナに `NET_BIND_SERVICE` だけを残した。

## 検証

- `npm run check:deployment` と `npm run test:deployment` が成功。既存試験51件が合格した。
- `caddy validate` が修正した手順で成功。Caddy 2.11.4、Node 24の模擬サービスと専用Chromeプロファイルを使い、内部TLSで復帰、許可外、別ブラウザ、別タブと失効を検査した。

## Findings

未認証は401。別ブラウザの無効な復帰は403。許可外は転送ヘッダーを付けても403。Runner経路の認証、ホスト内検査とその対象外も照合した。検証用のコンテナと一時プロファイルは片付けた。

## Follow-up

実環境は[ログイン復帰とセッション失効の実環境確認](../../../../17-phase-2/tickets/AWOP-17-22-C4.md)で扱う。実配布や実GitHubへの接続は行っていない。
