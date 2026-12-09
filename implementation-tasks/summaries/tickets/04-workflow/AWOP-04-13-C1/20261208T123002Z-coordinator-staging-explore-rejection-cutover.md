# PR #183のRust Control PlaneをStagingへ配布

- Task: AWOP-04-13-C1
- Worker: coordinator
- Attempt: Staging配布 `20261208122058`
- Outcome: completed
- Execution Repository: control-plane、spec
- Updated At: 2026-12-08T12:30:02Z

## 実行結果

承認済みのMacから既存SSHを使い、Staging VPSのRust Control Planeを `4bf524c` から `f9c1ecf` に更新した。新規受付を一時停止して旧Controllerの排出を確認し、配布物を切り替えた。新Controllerのヘルスチェック後に受付を再開した。Webは同じ `68adf446` で稼働した。

## 変更Path

- control-planeのPR #183でマージ済みの3ファイル。
- specの `docs/migrations/rust/compatibility-matrix.md` に検証結果を記録。

## 検証

- `develop` の `f9c1ecf` のtree `ce546746` は、PR #183の必須CIを通過した版と一致。新しいCIは実行していない。 [PR #183](https://github.com/awop-work/awop-control-plane/pull/183) · [必須CI](https://github.com/awop-work/awop-control-plane/actions/runs/48018536231)
- 固定版 `68291e3` のStaging配布手順を使った。Linux amd64の配布物を再梱包し、バイト一致とチェックサムを確認した。VPSの稼働プロセス、ソースSHA、配布ダイジェスト、配布記録 `release-success` はローカルのマニフェストと一致した。保留・適用マイグレーションは各0件。
- `awop-demo` のREADY・WAITING Task、未決Human Gate、未受領会話は、受付を止めた切替の前後とも各0件。復元世代と照合値は一致した。受付再開後も新しい版で応答した。

## Findings

- 中央の自動配布は、自前ランナーを要求する `validate` の実行者が割り当てられず待機していた。中央リポジトリの自前ランナー一覧は0件。 [自動配布](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/48023019949)
- 待機する実データがある状態での引き継ぎは、今回の切替前後に対象がなかったため未確認。

## Follow-up

- G1では、実Stagingに受付済みの待機項目が存在する場合に同じ項目を切替前後で照合する。通過済みの切替試験を同じ空状態で繰り返さない。
