# AWOP-10-02: 再現可能なDeployとMigration

- 状態：DONE
- 優先度：P0
- 見積もり：8人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.2、[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 依存：AWOP-01-03、AWOP-10-01

## 目的

同じRelease入力からStagingと本番候補へ再現可能にDeployできるようにする。

## 対象

- [x] Build、設定検査、Migration、起動、Health Checkを順序化する
- [x] Migration前後のApplication互換期間を記録する
- [x] Release Versionと適用Migrationを記録する

## 対象外

- 汎用CI/CD Platform
- 複数環境を動的作成する仕組み

## 受け入れ条件

- [x] 空環境と一つ前のReleaseから同じ手順でDeployできる
- [x] 設定不足とMigration失敗時に公開を継続しない
- [x] SecretをRepositoryとBuild Logへ記録しない

## 検証

- [x] Clean Deploy Test
- [x] Upgrade Migration Test
- [x] 設定不足と途中失敗のTest

## 実装メモ

手動手順で再現性を保てる部分まで複雑なOrchestratorを導入しない。

### 2026-09-26 Staging Deploy実装

Deployの入口は`ai-worker-operations-platform`へ集約する。StagingのSource of Truthは`awop-web:develop`と`awop-control-plane:develop`とし、各RepositoryでPRが`develop`へmergeされたときに中央の`Deploy Staging` Workflowをdispatchする。通知元RepositoryだけをBuild・Deployし、Web mergeではWebだけ、Control Plane mergeではControl Planeだけを更新する。Release manifestは対象componentとmergeされたexact SHAを記録する。手動時は対象componentを指定でき、未指定ならWebとControl Planeの両方をcomponent単位で順にDeployする。

Buildは既存self-hosted Runner上のLinux amd64 Dockerで実施し、private Protocol dependencyはread-only Deploy Keyで取得する。KAGOYA VPS自身はGitHubへ接続せず、対象componentのchecksum付きRelease artifactだけをSSH転送する。Web DeployはWebのsymlink・service・Healthだけを更新し、Control Plane DeployだけがSecret検査、Migration、Control Plane symlink・service、local/public Health、Migration再確認を行う。全Gate成功後だけcomponent単位のSanitized Release manifestを保存し、失敗時の自動Reset、Migration編集、自動Rollbackは行わない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-02-C0](./AWOP-10-02-C0-deploy-sequence-contract.md) | 4 | 親の先行依存 | DONE |
| [AWOP-10-02-C1](./AWOP-10-02-C1-migration-upgrade-failure-tests.md) | 4 | C0 | DONE |

合計8人日。C0→C1の順で進める。

## Coordinator受入確認（2026-09-29）

C0・C1の実差分と受入条件を確認し、親PR #209の最終実装SnapshotでDeployment Test 37件（失敗・Skip 0）、設定検査、Shell構文、差分検査が成功した。専用の使い捨てPostgreSQLでは、旧Control Plane Commit `372812c43da5d886f453c1e7d065cc2fccbe1742`の51 Migrationから対象Commit `826c29822af8426c4cb3954571fe8f37ce43d89d`の60 Migrationへ9件を前進適用し、対象Clean適用、旧→対象Upgrade、旧Applicationの対象Schemaへの書込み1件を非Skipで確認した。空環境と直前ReleaseのDeploy順序、設定不足、Service停止失敗、Migration途中失敗、Health失敗の安全停止は局所Fixtureで確認した。

GitHub Actions `Deploy Staging` Run `36495462451`は、親PR #209のBranchと上記対象Commitを使い、Validate、Plan、事前設定・Migration検査、Build、Release配置、local/public Health、成功記録まで成功した。VPSの成功記録はRelease `control-plane-826c29822af8-796c0b859fc40520`、前Release `control-plane-826c29822af8-f297c9ddac61eb36`、適用待ち0件、適用0件、Migration前後`up-to-date`、各Stage成功を示す。稼働symlinkは同Releaseを指し、Serviceはactive、loopback `/api/health`は200。先行Staging Run `36484266367`では9件の前進Migrationと公開Health成功を確認済み。今回の実行は同じApplication Commitからの再Buildで適用待ちがなく、旧Service停止分岐は実Stagingで発火していない。停止失敗・Migration失敗経路は局所否定Testの証拠と区別する。

Release記録は旧／新Application間の互換性を未検証（`null`）と明記し、前進Migrationがある場合は旧Serviceを先に停止する順序と、Schema切替・旧Schema撤去の条件を残す。未実証の互換性を成功扱いしない。実Stagingの設定値、秘密情報、Raw Log、利用者Dataは受入記録へ含めない。
