# AWOP-10-02: 再現可能なDeployとMigration

- 状態：TODO
- 優先度：P0
- 見積もり：8人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.2、[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 依存：AWOP-01-03、AWOP-10-01

## 目的

同じRelease入力からStagingと本番候補へ再現可能にDeployできるようにする。

## 対象

- [ ] Build、設定検査、Migration、起動、Health Checkを順序化する
- [ ] Migration前後のApplication互換期間を記録する
- [ ] Release Versionと適用Migrationを記録する

## 対象外

- 汎用CI/CD Platform
- 複数環境を動的作成する仕組み

## 受け入れ条件

- [ ] 空環境と一つ前のReleaseから同じ手順でDeployできる
- [ ] 設定不足とMigration失敗時に公開を継続しない
- [ ] SecretをRepositoryとBuild Logへ記録しない

## 検証

- [ ] Clean Deploy Test
- [ ] Upgrade Migration Test
- [ ] 設定不足と途中失敗のTest

## 実装メモ

手動手順で再現性を保てる部分まで複雑なOrchestratorを導入しない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-02-C0](./AWOP-10-02-C0-deploy-sequence-contract.md) | 4 | 親の先行依存 | TODO |
| [AWOP-10-02-C1](./AWOP-10-02-C1-migration-upgrade-failure-tests.md) | 4 | C0 | TODO |

合計8人日。C0→C1の順で進める。
