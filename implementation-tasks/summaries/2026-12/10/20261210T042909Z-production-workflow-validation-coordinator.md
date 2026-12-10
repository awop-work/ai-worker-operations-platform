# 本番サーバー停止中の配布ワークフロー検証

- Worker: Coordinator
- Outcome: 本番ワークフローの検証と対象判定に成功
- Updated At: 2026-12-10T04:29:09Z

`awop-ops` の `main` で本番ワークフローを手動起動し、通知元のPRと同じ形式で各アプリケーションの `main` のSHAを渡した。

| 入力 | mainのSHA | 専用ランナーでの結果 |
|---|---|---|
| Web | `627879c` | [配布定義・ツールのテスト、対象判定に成功](https://github.com/awop-work/awop-ops/actions/runs/48472047467) |
| Control Plane | `5f0c3ad` | [配布定義・ツールのテスト、対象判定に成功](https://github.com/awop-work/awop-ops/actions/runs/48472099832) |

`AWOP_PRODUCTION_DEPLOY_ENABLED` は未設定で、両実行の `build` はスキップされた。本番のSSH接続、リリースビルド、実配布、ヘルスチェックは未検証。`awop-ops` の `production` Environment のSecret登録数は0件だった。

手動起動時点では本番通知先を切り替えるPRがいずれもドラフトで、アプリケーションのマージを起点とする新配布元への通知は未検証。[Web #63](https://github.com/awop-work/awop-web/pull/63)・[Control Plane #194](https://github.com/awop-work/awop-control-plane/pull/194)
