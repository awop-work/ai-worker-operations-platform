# AWOP-17-22-C3 Staging入口の構文検査

- Worker: `coordinator`
- Attempt: 手動確認 01
- Outcome: `partial`
- Execution Repository: `ops`
- Updated At: 2026-12-15T10:26:32Z

## 実行結果

[初回の検証記録](./20261215T102359Z-slot-1-attempt-01.md)のうち、Caddyの起動と構文を確認した。実環境には反映していない。

## 変更Path

検査による製品変更なし。対象は awop-ops の基点 `f6432c17a` に対する `deployment/staging/Caddyfile`（内容ID `2f12ee49`）と `deployment/staging/README.md`（内容ID `0875806e`）。

## 検証

- 取得済みの `caddy:2.11.4-alpine` を使い、外部通信を遮断した使い捨てコンテナで、合成した値を渡して `caddy validate` を実行した。
- 手順書の `--cap-drop ALL` ではCaddyの起動時に終了コード126となった。`--cap-add NET_BIND_SERVICE` だけを追加し、同じ設定の構文検査に成功した。
- `git diff --check` と未追跡のCaddyfileの空白検査に通った。

## Findings

awop-control-plane の `3a3eecd75` では、`crates/awop-control-plane/src/oauth.rs` の復帰先と `runner_session.rs` のRunner APIが、Caddyのブラウザ向け経路とRunner向け経路にそれぞれ一致する。認証遷移の実動作は未確認。

## Follow-up

隔離環境で再現できるように構文検査の手順を修正する。模擬ログイン先と専用ブラウザで、初回認証後の復帰、別ブラウザ、許可外、失効時の挙動を確認する。実環境での確認は別チケットで扱う。
