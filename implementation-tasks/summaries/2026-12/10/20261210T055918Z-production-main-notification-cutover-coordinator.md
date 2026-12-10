# 本番配布を無効にした状態でmainからの通知をawop-opsに切り替え

- Worker: Coordinator
- Outcome: completed
- Updated At: 2026-12-10T05:59:18Z

WebとControl Planeの本番通知先を `awop-ops` に変更した。各PRの `main` マージで実際の通知が起動し、受信側で送信元リポジトリとマージ後のSHAを照合した。

| 対象 | mainへのPR | マージコミット | 通知元の実行 | awop-opsの本番ワークフロー |
|---|---|---|---|---|
| Web | [#63](https://github.com/awop-work/awop-web/pull/63) | `6924903` | [成功](https://github.com/awop-work/awop-web/actions/runs/48477328471) | [検証・対象判定に成功](https://github.com/awop-work/awop-ops/actions/runs/48477349465) |
| Control Plane | [#194](https://github.com/awop-work/awop-control-plane/pull/194) | `b1b375d` | [成功](https://github.com/awop-work/awop-control-plane/actions/runs/48482949678) | [検証・対象判定に成功](https://github.com/awop-work/awop-ops/actions/runs/48482968561) |

`AWOP_PRODUCTION_DEPLOY_ENABLED` は未設定。両実行ともビルド・実配布を担当する `build` ジョブはスキップされた。旧配布元には今回のマージによる本番実行がなかった。

## ビルドと配布物

- Webはマージ後と同じツリーでPR CIのlint、型検査、テスト、Next.jsビルドが成功した。Linux amd64向け本番ビルドとパッケージ作成は、マージ直前の `627879c` に対する旧配布元の実行で成功した。今回のマージ差分は通知ワークフロー1件で、移設前後のビルド・パッケージ手順は一致した。[PR CI](https://github.com/awop-work/awop-web/actions/runs/48452312372)・[本番パッケージ作成を含むジョブ](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/48357954378/job/148522859204)
- Control Planeはマージ後の `b1b375d` をネットワーク無効のLinux amd64コンテナでリリースビルドした。本番用の事前確認マニフェストと配布物を作成し、`builtFromCommit`、マイグレーション81件、配布前検査、成果物のチェックサムを確認した。

## 作業ツリーと確認範囲

両リポジトリのローカル `main` を早送りし、`origin/main` との一致を確認した。通常の `develop` とPR用の計4作業ツリーはマージ前後ともクリーンだった。本番サーバーへのSSH接続、サーバー上のDB事前確認、実配布、配布後のヘルスチェックは今回の検証対象外。
