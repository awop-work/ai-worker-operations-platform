# AWOP-10-02-C0: 再現可能Deploy順序Contract

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.2、[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 親チケット：AWOP-10-02
- 依存：AWOP-01-03、AWOP-10-01

## 目的

Build、設定検査、Migration、起動、Health Checkの再現可能な順序とRelease Version／Migration記録を固定する。

## 2026-09-25 契約確定

現行のControl Plane／Webの実行Script、`/api/health`、`docs/dev/migration-recovery.md`を確認し、Deploy順序を次で固定する。

1. Release対象を識別できるVersion／Commitと、適用前のMigration状態を記録する。
2. 必須設定、環境変数、Migration tree、Schema／Migration statusを検査する。ここで不備があればDB変更や公開切替へ進まない。
3. 対象ReleaseのWeb／Control PlaneをBuildし、Build失敗時は公開切替へ進まない。
4. Migrationごとに旧Applicationとの互換期間を確認する。旧Applicationが新Schemaで動作できるExpand変更だけを通常Upgrade経路で先行適用できる。
5. 承認済みのforward MigrationをVersion順に適用する。適用済みMigrationを編集・削除して合わせない。
6. Web／Control Planeを対象Releaseへ起動または切り替える。
7. 公開経路とControl Planeの`/api/health`を確認する。
8. `prisma migrate status`等でMigration状態を再確認し、想定したMigrationだけが適用済みでFailed／Pendingがないことを確認する。
9. Build、Migration、起動、Health、Migration再確認がすべて成功した後だけRelease成功として記録する。

`/api/health`へ新しいDB接続Probeを追加することは本Ticketの要件にしない。DB側のDeploy確認は既存Migration status／Migration Testで分離して行う。

### 互換期間

- Expand変更は、直前Releaseと対象Releaseの両方が同じSchemaで動作できることを明示確認してから適用する。
- 新Applicationだけが新Schemaへ依存する切替条件と、旧Column／旧Index等を削除できるContract条件を記録する。
- 固定日数を推測せず、旧Application／旧Runnerが対象Schemaへ書き込まなくなったことと、読み書き切替の確認を互換期間の終了条件にする。
- 直前Releaseが動作できない非互換Migrationは通常Deploy順序のまま自動適用しない。Migration前Backupと停止／Rollback判断は`AWOP-10-06-C0`へ委譲する。

### 失敗時の扱い

設定不足、Build失敗、Migration失敗、起動失敗、Health失敗、Migration再確認不一致のいずれかを検出した場合、その先の段階へ進まずRelease成功として記録しない。途中失敗を隠すための自動Reset、適用済みMigrationの書換え、任意VersionへのDowngradeは行わない。

Release記録には、少なくともRelease識別子、対象Commit、適用Migration、互換判断、各段階の成功／失敗結果を含める。Secret、接続URL、Credential、Raw Logは記録しない。

## 対象

- [x] Deploy手順を順序化する
- [x] Release Versionと適用Migrationを記録する
- [x] Application互換期間を記録する
- [x] SecretをRepository／Build Logへ残さない

## 受け入れ条件

- [ ] 空環境と前Releaseから同じ手順でDeployできる
- [ ] 設定不足時に公開継続しない
- [ ] 汎用CI/CD Platformを追加しない

## 2026-09-26 実装

- `deployment/staging/release.json`はWeb／Control PlaneのSource of Truthをそれぞれ`develop`へ固定し、Deploy対象componentだけをcheckoutしてfull commit SHAをcomponent単位のRelease manifestへ記録する。
- `.github/workflows/deploy-staging.yml`はPRではSecretなしのContract検査だけを行う。手動dispatchは対象componentを指定でき、未指定ならWebとControl Planeをcomponent単位で順にBuild／Deployする。`awop-web`／`awop-control-plane`の`develop` merge通知では通知元componentだけをBuild／Deployする。
- Buildはself-hosted Runner上の`linux/amd64` Dockerで行い、VPSへGitHub Credentialを配布しない。
- Host Deployは既存Releaseを上書きせず`/opt/awop/releases/<component>-<commit>`へ配置する。WebはWeb symlinkだけを切り替え、Control PlaneはMigration成功後にControl Plane symlinkだけを切り替える。
- 対象componentのlocal/public Healthを確認し、Control Planeでは追加でMigration再確認を行う。対象componentの全Gate成功後だけRelease成功記録を作る。
- Staging自動Deployは`migrationCompatibility=expand-compatible`を固定し、非互換Migrationは`develop`への自動Deploy対象にせず通常Deployを停止する。

## 検証

- [ ] Clean Deploy Test
