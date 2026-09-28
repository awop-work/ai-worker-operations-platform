# AWOP-10-02-C0: 再現可能Deploy順序Contract

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.2、[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 親チケット：AWOP-10-02
- 依存：AWOP-01-03、AWOP-10-01

## 実行経過

attempt 10で既存Releaseの保護と内容照合を実装した。attempt 11は新規の手書きJavaScript照合をShellの標準Toolへ置き換え、初回Deploy、同一内容再試行、改変・余分なFile・Symlink先不一致の安全停止を含む局所Fixture 20件と`check:deployment`に成功した。既存Releaseは削除・上書きしない。Coordinatorは差分とScopeを確認して回収した。

通常PR #201のValidate Jobは成功したが、許可済みの`Deploy Staging` Run `36429969866`はVPSへの事前検査より前のControl Plane `prisma validate --schema=prisma/schema.prisma`で停止した。実Control Planeは`prisma/schema.prisma`と`prisma/models/*.prisma`を組み合わせるMulti-file Schemaで、正式な`db:validate`／`db:migrate` Scriptは`--schema=prisma`を使う。単一File指定のままでは未定義ModelのValidation Errorになる。Stagingの公開切替・DB書込みは行われていない。

**実装修正を行う。** Workflowの事前Validation、`remote-deploy.sh`のPrisma Validate／前後Status、専用ローカルDB検証入口で、実Control PlaneのMulti-file Schema全体を使う。ローカル検証入口は固定Commitから`prisma/models/*.prisma`も安全な一時領域へExportし、Schema treeの削除・変更も必要な範囲で検出する。`preflight.sh`のSchema checksumが主Fileだけを見ている点もSchema tree全体へ整合させる。適切な局所Testと`test:deployment`、`check:deployment`、`git diff --check`を実行する。WorkerはGitHub Actions／Stagingを再実行せず、外部Repo・Credential・他Ticketの差分へ触れない。Coordinatorが回収・差分確認後、同PRへの追加Commitと承認済みWorkflowの再試行を行う。

attempt 12は旧Feedbackの「局所修正不要」を優先して差分なしの`partial`だった。Coordinatorが`_request-changes`で旧Feedbackを明示的に上書きした。attempt 13は上記の実装修正を行う。

attempt 13はMulti-file Schema修正を`completed`で報告し、Coordinatorが実差分を確認して回収した。Workerの`test:deployment`は25件成功・Skipなし、`check:deployment`と`git diff --check`も成功。Coordinatorは隔離したPR Branchでも同じ25件と設定検査に成功した。専用の使い捨てローカルPostgreSQL DBで、固定された前Release `532983cef9d03add18291bb24748cf6b7aa5107a`と対象Release `372812c43da5d886f453c1e7d065cc2fccbe1742`のSchema全体をそれぞれValidateし、対象の空DB適用・Status、前Releaseの空DB適用・Status、前から対象への前進・Statusに成功した。Migration SQLは双方51件で同一、対象だけの追加は0件。最終Cleanup後のpublic schemaは0 Tableで、専用DBを削除した。実StagingのWorkflow再実行・成功記録・公開Healthはまだ未確認のため、受入欄は未チェックとする。

Run `36438837009`はSchema Validation、Staging preflight、Build、Artifact受渡しまで成功し、Deployのpreflight記録読取りで停止した。事前検査記録とRelease manifestのRun ID・attempt・Release ID・Commitは一致する。VPSの`/var/lib/awop`は`root:awop-control-plane`のmode 750で、Deployユーザーは配下の記録へ到達できない。記録自体は存在し、状態は`preflight-succeeded`、公開symlinkは従来のReleaseのまま。attempt 14では既存の親Directoryの権限を緩めず、`remote-deploy.sh`の事前検査記録の存在・内容確認を必要最小限の権限付き読取りへ修正し、権限を再現した局所Fixtureを追加する。`test:deployment`、`check:deployment`、`git diff --check`を実行する。WorkerはGitHub／Stagingへ接続せず、他Ticketへ触れない。CoordinatorがFollow-up PRと承認済みStaging Workflowを担当する。

attempt 14は権限を変更せず`sudo -n cat`で記録を読む修正と、親Directoryへ通常ユーザーが到達できないFixtureを`completed`で報告した。Workerの局所Testは26件成功・失敗0・skip 0、設定検査と差分検査も成功し、CoordinatorはReportと差分を照合して`_collect`した。通常PR #201は既にmainへMerge済みのため、この未反映修正は別のFollow-up PRとして検証する。実Staging再試行と成功記録の確認までTicketは`IN_PROGRESS`。

許可済みの読み取り専用Staging事前確認では、現在のControl Plane symlinkは`control-plane-372812c43da5`で、Prisma Migration statusは`up-to-date`。同Release IDの成功記録は見つからない。したがって承認済みの同Commit指定Deployは**同一Releaseの再検証**であり、実Stagingの旧から現行へのUpgrade実績とは記録しない。既存Directoryと再BuildしたArtifactの内容が異なる場合は切替前に安全停止する。実Staging実行結果を受入前に確認する。

Follow-up PR #205は`main`へMerge済み。BranchからのStaging Run `36454290075`はBuild中にキャンセルされ、Deploy段階へ入らなかった。Merge後の`main` Run `36454408701`はWeb配置に成功したが、Control Planeは依存取得で`awop-protocol`へのGit SSH接続が閉じられ、`npm` code 128で停止した。Control PlaneのBuild、Deploy、成功記録は未実施。この実行事故はTicketの受入失敗・外部Blockerとして扱わず、同じ固定Control Plane Commitを指定して対象だけ再試行する。成功した場合も、旧から現行へのUpgrade実績ではなく同一Release再検証として記録する。

Control Planeのみの再試行Run `36457057419`は依存取得、Staging preflight、Build、梱包を通過した。Deploy段階で同じCommit名の既存Release Directoryと今回の入力Artifactが一致しないため、既存Directoryを削除・上書きせず切替前に安全停止した。次のWorkerは、既存Releaseの不変性を維持したまま差が生じる原因と安全な再試行経路を、Workflow／Deploy Script／局所Fixtureから調べる。GitHub Actions／Stagingへの再実行、Credential読取り、既存Releaseの変更は行わない。修正には、同じCommitの異なるBuildを同一Artifactとみなさないこと、古い成功記録を維持すること、変更前に既存Releaseを上書きしないことが必要。追加Pathが必要なら先にReportへ返す。Coordinatorが局所検証後にFollow-up PRと実Staging受入を担当する。

attempt 16はArtifact SHA-256を付けた別Release Directoryへの配置と局所Fixture 29件を`completed`で報告し、Coordinatorが回収した。だが実差分では、既存Releaseに余分なFile、改変、Symlink先の変更がある否定Caseまで、新しいDirectoryへ配置して成功とするよう変更されている。これは本Ticketで確認した既存Releaseの改変検知・安全停止条件を弱める。また別Artifactの成功時にCommit単位の`/var/lib/awop/deployments/<release-id>.json`へ新しい成功記録を書き、旧成功記録を上書きする。旧成功記録の維持も未達。Workerの`completed`報告は受入せず`IN_PROGRESS`で継続する。次の割当では、同一Commitの正当な再Buildと既存Releaseの改変を証跡から区別できるかを調べ、判別不能なら安全停止を保つ。正当な別Artifactを配置できる場合も、旧Directory・旧成功記録を不変にし、改変・余分File・Symlink不一致の否定Fixtureを成功扱いに変えない。実Staging操作は行わない。

attempt 17は既存Release treeの指紋と成功記録を照合し、正当性を確認できた場合に限って異なるBuildをArtifact固有Directoryへ配置する修正を`completed`で報告した。Coordinatorは差分を確認して`_collect`し、局所Deployment Testを再実行して30件成功・失敗0件・Skip 0件を確認した。既存Staging Releaseにはtree指紋付き成功記録がないため、現時点の実Staging再試行は安全停止する。過去の成功Run `36410548629`にはControl Plane Artifactが残るが、既存Releaseと同一かは未確認。実Stagingの成功・公開Health・成功記録の確認前に`_accept`しない。Ticketは`IN_PROGRESS`を維持する。

## 旧Release Artifact照合と次の割当（2026-09-29）

運用者の目的別許可で、GitHub Actionsの成功Run `36410548629`、attempt 1、Artifact ID `10964417840`から旧Control Plane Bundleを取得した。BundleのSHA-256は`bccc7a1feb70c29647967ce827aa6fa22cd6b268666ad3f2144f957b8d307172`。内包する`SHA256SUMS`はApplication tar、Service Unit、Release manifestの3件とも一致し、Application tarのSHA-256は`90c0039a3dbee778177bbc41edf1a802745a6c5357f397748bdac9eabe93f39d`。ManifestのRelease ID／Commitは、稼働中の`control-plane-372812c43da5`／`372812c43da5d886f453c1e7d065cc2fccbe1742`と一致する。Application tarの31,229 Entryを展開前にPath／Link検査し、展開内容と稼働中Releaseの構成・File内容・Symlink先を同じ読み取り専用集計で照合した。File 28,193、Directory 3,007、Symlink 28、内容SHA-256 `06e920054fa40e2c30dd0f5809d70542a1bbfdac27af615236b39f6c687cedfc`が一致した。稼働中Releaseの権限込みtree指紋は`c1162a31b72d8e7f92397bf4151073e2afece057767fcddb57f6f2cac41d649d`。取得したBundleと展開物は、許可された一時照合の終了後に削除した。Artifact実体はGitHub Actions側に2026-10-01まで保持される予定であり、後続受入で実体が必要なら別途保持先を定めて再取得する。この照合は現時点の旧Release内容の証拠であり、現行Deploy Scriptの成功記録を追加したものではない。

次のWorker割当は既存Write Scope内で、指紋付き成功記録がない旧Releaseに上記の独立した照合Evidenceを明示的な**旧Release attestation**として接続する最小の経路と否定Testを整える。歴史的なDeploy成功記録を捏造・上書きせず、既存Releaseを変更せず、attestationのRelease ID／Commit／旧Artifact SHA／tree指紋／出所を照合した場合だけ別Buildへ進める。attestationなし、値不一致、既存Release改変、余分File、Symlink先変更は引き続き切替前に安全停止する。WorkerはGitHub／Stagingの読書きや実Deployをせず、必要な運用側の一回限りの記録配置手順と副作用をReportへ返す。Coordinatorが差分・局所Testを受入確認した後、記録配置と実Staging再試行の別途許可を確認する。

## Coordinator回収と統合検証（2026-09-29、attempt 18）

Workerは歴史的成功記録とは別のroot所有attestationを、Release ID／Commit／旧Artifact SHA／tree指紋／GitHub Actions由来と権限で検査する経路を実装し、`completed`で報告した。Coordinatorが差分と否定Testを確認して`_collect`し、共有作業TreeでDeployment Test 37件、設定検査、Shell構文、差分検査に成功した。最新`origin/main` `5c56d9e2`から作った親Ticket用の独立Branchへ対象2ファイルだけを移し、そこでDeployment Test 38件・失敗0件・Skip 0件と設定検査・差分検査に成功した。旧Releaseの内容変更、余分File、Symlink先変更、deployerが書けるattestation、値不一致は切替前に拒否する。GitHubへのPush、PR作成、Stagingへのattestation配置とDeployはまだ実施しておらず、実Staging成功Evidenceが揃うまで`IN_PROGRESS`を維持する。

その後、親Ticket用の通常PR #209を`main`向けに作成した。実行Summaryの追加とCI確認を進めている。Stagingへのattestation配置と再Deployは未実施であり、実Staging成功Evidenceが揃うまで`IN_PROGRESS`を維持する。

PR #209にこの正式Ticketとattempt 18のSummaryを追加し、Validate CIに成功した。旧Releaseの照合済みtree指紋をStagingで再確認し、独立attestationをroot:rootのDirectory 0755／File 0644で配置して内容SHAを照合した。承認済みのControl Plane専用Run `36477595205`はValidate、Build、梱包、Staging事前検査と新しいArtifact固有Releaseの準備に成功したが、Deployの`migration-preflight`で停止した。新Releaseの`prisma/schema.prisma`と`prisma/migrations`はroot権限で存在し、root:awop-control-planeのDirectory 750／File 640で保護されている。Deployユーザーが直接`-f`／`-d`で確認する現在の検査では、存在しないと誤判定する。公開Control Planeリンクは旧`control-plane-372812c43da5`のまま、Migrationは未着手であり、Runの成功記録はない。これは外部Blockerではなく実装修正として`IN_PROGRESS`で継続する。

次のWorkerは`deployment/staging/remote-deploy.sh`と`scripts/deployment/clean-deploy.test.ts`の既存Scopeで、Prisma Schema／Migration treeの存在・妥当性検査をReleaseを読める権限主体で行う。既存のroot:awop-control-plane保護を緩めず、Migrationの実行順序と失敗時の安全停止を維持する。所有権を再現する局所Fixtureを追加し、`test:deployment`、`check:deployment`、Shell構文、`git diff --check`を実行する。WorkerはStaging／GitHub操作をせず、Coordinatorが差分受入後に実Stagingを検証する。

attempt 19は保護されたPrisma treeを`awop-control-plane`権限で検査する修正と、保護Mode・不正Migration treeの失敗停止Fixtureを`completed`で報告した。Coordinatorが既存PRとの差分とReportを確認して`_collect`した。WorkerのDeployment Test 38件、設定検査、Shell構文、差分検査は成功。実StagingのMigration preflightから公開Healthまでの再検証はまだ未完了のため、Ticketは`IN_PROGRESS`を維持する。

## mainのRelease ID契約との統合（2026-09-29）

並行してPR #210が`main`へMergeされ、Build前の`sourceReleaseId`とArtifact digestを含む最終`releaseId`を分離した。PR #209の旧Release attestation／Artifact固有Directory経路は、同じDeploy Script／Testと競合する。新契約では別Buildは別Release IDを持つため、PR #209の旧経路をそのまま重ねない。現在のPR #209は競合状態でCIが実行されない。既存の旧attestationは歴史的な照合記録として保持し、PR #210の新しい成功記録を捏造・上書きしない。

次のWorkerは最新`origin/main`の`deployment/staging/remote-deploy.sh`と`scripts/deployment/clean-deploy.test.ts`を基準に、attempt 19で実証した**保護ModeのPrisma tree検査だけ**を最小限で再統合する。旧attestation／旧Artifact固有Directoryロジックは持ち込まず、PR #210の`sourceReleaseId`／`releaseId`、preflight照合、不変Release、失敗停止を維持する。root:awop-control-planeの750/640でサービス主体がSchemaとMigration treeを読める局所Fixture、不正treeの拒否を検証する。変更Pathは上記2件、`test:deployment`、`check:deployment`、Shell構文、差分検査を行う。WorkerはGitHub／Staging操作をしない。CoordinatorはWorker差分をPR #209へ統合して競合を解消し、CIと実Stagingを再確認する。

## Coordinator受入確認（2026-09-29）

attempt 20は上記2ファイルの再統合を`partial`で報告し、CoordinatorがReportと差分を確認して`_collect`した。同時にPR #211が保護されたPrisma treeの検査をroot権限で実装して`main`へMergeされ、#210のRelease ID契約を維持した。PR #209の競合はmain側の実装を採用して解消し、同PRの差分は正式Ticketと実行Summaryだけにする。attempt 20の製品差分は重複するため採用しない。

mainのStaging Run `36484266367`はValidate、WebとControl PlaneのBuild・Deployを含めて成功した。VPSの現行Control Planeは`control-plane-826c29822af8-f297c9ddac61eb36`で、同Runの成功記録と一致する。記録は旧Release `control-plane-372812c43da5`からの更新、事前Migration状態`pending-forward-migrations`、9件の適用、事後状態`up-to-date`、設定・Migration事前検査・Release準備・Migration適用・公開切替・起動・local/public Health・Migration再確認の各段階成功を示す。WebとControl Planeのloopback Healthはいずれも200。mainと統合したBranchの`test:deployment`は31件成功・失敗0・Skip 0、`check:deployment`と差分検査も成功した。空環境、前Release、設定不足、既存Release不一致は局所Fixtureで確認済み。Migration途中失敗などの詳細試験は依存先のC1で扱う。

現行Worker割当はこの受入Evidenceと`origin/main`の実差分を読み取りで照合する。PR #211の保護済みPrisma tree検査が#210のRelease ID契約を保つこと、局所Fixtureと実Stagingの結果が上記ACに足りることを確認して報告する。既にmainへ入った実装を再変更せず、GitHub／Stagingへ接続せず、他Ticketにも触れない。Scope上の追加変更は不要で、矛盾を見つけた場合だけ具体的に報告する。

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

## 今回の実行境界

- 所有Repositoryは仕様・Control Repository `ai-worker-operations-platform`。既存のStaging Deploy実装と検証入口を使い、空環境・直前Releaseからの手順、設定不足時の停止をローカルで検証可能な範囲まで進める。
- このattemptでは実Staging VPSへのDeploy、GitHub Actionsの実行、外部Resource設定変更、Credentialの読取り・作成を行わない。実環境でしか検証できない条件があれば、必要な対象・副作用・未確認条件をCoordinatorへ返す。
- AWOP-10-08-C0のControl Plane計測作業と、既存の別Ticket／PR差分は変更しない。

## Write Scope

- `deployment/staging/`
- `.github/workflows/deploy-staging.yml`
- `scripts/deployment/`
- `tsconfig.deployment-tests.json`
- `package.json`

上記以外の変更が必要なら、変更前に追加Pathと理由をCoordinatorへ返す。

## 対象

- [x] Deploy手順を順序化する
- [x] Release Versionと適用Migrationを記録する
- [x] Application互換期間を記録する
- [x] SecretをRepository／Build Logへ残さない

## 受け入れ条件

- [x] 空環境と前Releaseから同じ手順でDeployできる
- [x] 設定不足時に公開継続しない
- [x] 汎用CI/CD Platformを追加しない

## 2026-09-26 実装

- `deployment/staging/release.json`はWeb／Control PlaneのSource of Truthをそれぞれ`develop`へ固定し、Deploy対象componentだけをcheckoutしてfull commit SHAをcomponent単位のRelease manifestへ記録する。
- `.github/workflows/deploy-staging.yml`はPRではSecretなしのContract検査だけを行う。手動dispatchは対象componentを指定でき、未指定ならWebとControl Planeをcomponent単位で順にBuild／Deployする。`awop-web`／`awop-control-plane`の`develop` merge通知では通知元componentだけをBuild／Deployする。
- Buildはself-hosted Runner上の`linux/amd64` Dockerで行い、VPSへGitHub Credentialを配布しない。
- Host Deployは既存Releaseを上書きせず`/opt/awop/releases/<component>-<commit>`へ配置する。WebはWeb symlinkだけを切り替え、Control PlaneはMigration成功後にControl Plane symlinkだけを切り替える。
- 対象componentのlocal/public Healthを確認し、Control Planeでは追加でMigration再確認を行う。対象componentの全Gate成功後だけRelease成功記録を作る。
- Staging自動Deployは`migrationCompatibility=expand-compatible`を固定し、非互換Migrationは`develop`への自動Deploy対象にせず通常Deployを停止する。

## Coordinator継続確認（2026-09-28）

Worker attempt 1は、Webの空環境・直前Release、設定不足、Control PlaneのDB Secret不足、Health失敗のローカルFixture 5件と`check:deployment`に成功した。段階別Release記録とMigration事前Statusの失敗停止を追加したが、Control PlaneのMigration成功経路は未検証である。現行WorkflowはBuildが実Stagingの設定・Migration事前検査より先で、上記の確定順序に未達。Release記録の互換性を根拠なく`true`とする値、およびMigration treeの全件を適用済みとして記録する値も受入できないため、同じTicketで修正を継続する。実Staging DeployとGitHub Actions実行はまだ行っていない。

Worker attempt 2は、設定・Migration事前検査をBuild前へ移し、Control Planeのforward Migrationと再確認を含むローカルFixture 8件、`check:deployment`、`git diff --check`に成功した。実StagingとGitHub Actionsは未実行。受入確認では、同一Release IDの再試行時にpreflightが既存の成功記録を上書きする点と、Migration成功後も適用Migrationが`unknown`のままになる点が残るため、同じTicketで修正を継続する。

Worker attempt 3は、Workflow run／attempt別の記録へpreflightとDeploy結果を分離し、同一Releaseの失敗retryでも直近の成功記録を保持し、古いpreflightの再利用を拒否するFixtureを追加した。Migration再確認に成功した場合、事前検査で特定した保留Migration名を適用済みとして記録する。`check:deployment`とローカルFixture 10件、`git diff --check`は成功。互換性の実Release間検証、実Staging Deploy、GitHub Actionsは未実施であり、受入条件とClean Deploy Testの実環境Evidenceは未確認のまま継続する。

## Coordinator次の割当（2026-09-28）

依存AWOP-01-03／AWOP-10-01は受入済み。既存Write Scope内で、固定済みの直前／対象ReleaseのSourceとMigration treeを読み取り、空環境と一つ前のReleaseからの順序・互換性を使い捨てローカル環境で検証できる最小の入口とTestを整える。既存のMock Fixtureだけで実Release互換性を合格扱いにしない。実Releaseを使った検証に必要なCommit、Artifact、専用DB、Secretを安全に用意できない場合は不足する入力と検証手順をReportへ具体的に返す。WorkerはStaging／GitHub Actions／外部Serviceへ接続せず、Credentialを読まず、製品Runtimeや他Ticketの差分を変更しない。必要な専用DBの非Skip実行はCoordinatorが別途確認する。

attempt 4は差分なしの`blocked`報告だった。実行先の誤認であり、外部Blockerではない。このTicketのExecution Repositoryは`spec`で、現行の仕様Repository作業Treeそのものが書込み可能な実行先である。Host指定のWrite Scope内にある`.github/workflows/deploy-staging.yml`、`deployment/staging/`、`scripts/deployment/`、`tsconfig.deployment-tests.json`、`package.json`はWorkerが変更してよい。正式Ticket本文・状態、要件、Summary、およびScope外の既存差分は読み取り専用とする。別のRuntime Worktreeを要求しない。固定SHAは読み取り可能なローカルGit履歴から候補を特定し、実Release間の検証に使えるか確認する。候補がなくても、可能な局所検証と具体的な不足入力を報告し、継続可能な作業を`blocked`にしない。

attempt 5は差分なしの`partial`。`check:deployment`とMockベースの10 Fixtureは成功したが、実Release間の互換性は未検証。Coordinatorは仕様Repositoryに隣接する既存の`awop-web` Checkoutを確認した。読み取り専用Source候補はWeb `origin/develop` = `47e5656341c3fde60348028617886c0dec99ca1e`、その親 = `05c02dea2d4c7b24de43201f66c58bfdaa9bccc6`、Control Plane `origin/develop` = `532983cef9d03add18291bb24748cf6b7aa5107a`、その親 = `edd9a38e9283d36810595a93b4b6477919388eeb`。これらはローカルGit上の候補であり、Stagingの最終成功Releaseやimmutable artifactと同一だとはまだ判定しない。次の割当では両RepositoryのSourceを読み取り専用で参照し、既存Write Scope内で候補間のBuild／Migration tree／互換性を使い捨てローカル環境で検証できる最小手順を整える。実行不能な段階は理由をReportへ残す。隣接Checkoutへ書き込まず、外部接続・Credential・実Stagingは扱わない。

運用者の目的別許可を得て、Coordinatorが実Stagingを読み取り専用で確認した。現在のsymlink先はWeb `web-47e5656341c3`、Control Plane `control-plane-532983cef9d0`で、上記ローカル`origin/develop`のSHA先頭と一致する。Releaseディレクトリには旧Control Plane `control-plane-edd9a38e9283`と旧形式の`47e5656341c3-edd9a38e9283`も残る。ただし`/var/lib/awop/deployments`の成功記録ディレクトリは存在せず、旧ディレクトリが最終成功Releaseだったことは証明できない。現行Release内のMigration treeは権限不足で読み取れず、適用状態も未確認である。Web／Control PlaneのSourceは隣接CheckoutのGit履歴から読み取り専用で取得できる。次のWorkerは現行symlink先と一致する固定SHAを入力として、局所の実Source Build／Migration tree差分／旧Application互換検査を可能な範囲で行い、実Stagingの成功記録やDB適用状態を推測で補わない。

追加の読み取り専用確認で、管理権限を使って現行・旧Control Plane ReleaseのMigration**名だけ**を列挙した。両一覧のSHA-256は`1ded6e6996aa75236a5726fe7b60b5ff8a75665b550087a24f8b5769a3cd79a0`で一致し、ローカルの上記2 Commitに含まれるMigration名一覧とも一致した。Migration SQL本文の同一性、DBへの適用状態、旧Applicationの新Schema上での動作は、この照合では確認していない。

attempt 6は差分なしの`partial`として回収した。固定SHAから使い捨てSourceをExportしてWebの旧候補／現行候補、Control Planeの現行候補のBuildに成功した。Control Planeの旧候補／現行候補はApplication Build入力、Schema、Migration tree、Lockfileが一致し、Migration名は双方52件。Webは既存依存の`@types/node`がLockfileの固定版と一致しないため、Build成功を厳密なLockfile再現とは扱わない。専用DBでのClean／Upgrade Migration、実Stagingの成功記録・DB適用状態・GitHub Actions経路は未確認で、対象の受け入れ条件とClean Deploy Testは未チェックのまま`IN_PROGRESS`を維持する。

次の割当では、既存`deployment/staging/`と`scripts/deployment/`のWrite Scope内に、実Control Plane Migration treeを使った空DBからの適用と直前候補から現行候補への前進を、Coordinator所有の**使い捨てローカルPostgreSQL**で非Skip検証できる最小の入口を準備する。Testは明示的なopt-in、DB接続先の安全検査、実行範囲・Cleanup確認を持ち、SecretをSource・出力・Reportへ含めない。WorkerはDB Credentialを取得・表示せず、実DBの実行はCoordinatorへ委ねる。既存のMock Fixtureで順序と失敗停止を維持し、実DB TestでMigrationを検証する範囲と、実Staging Deploy／Application互換を未検証として残す範囲を区別する。Staging・GitHub Actions・隣接Source Checkoutの変更はしない。

attempt 7は、専用ローカルDBのみに接続する明示opt-in・接続先制限・対話確認付きのMigration検証入口を追加した`partial`報告として回収した。Workerの`test:deployment`は16件、`check:deployment`は成功。Coordinatorは実行範囲を確認し、専用の空PostgreSQL DBを作成して固定済みControl Plane旧Commit `edd9a38e9283d36810595a93b4b6477919388eeb`と現行Commit `532983cef9d03add18291bb24748cf6b7aa5107a`で非Skip実行した。両方51件のMigration SQLと同一のMigration lockを確認し、現行Commitの空DB適用・status、旧Commitの空DB適用・status、旧から現行への前進・statusがすべて成功した。現行だけの新規Migrationは0件。最終schema初期化も成功し、public schemaのテーブル数0を確認後、この試験専用DBを削除した。Credentialと接続URLは記録していない。これはMigration経路の局所Evidenceであり、実Stagingの成功Release記録、DB適用状態、GitHub Actions実行、旧Applicationの実動作は未確認。受入条件のClean Deploy Testはまだ完了扱いにしない。

次の割当では、既存のMock Fixture、実Source Build、専用DB MigrationのEvidenceを照合し、この子TicketのClean Deploy受入条件について未検証の段階を特定する。既存Write Scope内で、安全な使い捨てローカル環境によりRelease artifactから設定検査、Build、Migration、起動、Health、成功記録まで同じ順序で検証できる最小の経路を整える。Mockを実Application／実DB／実Stagingの成功として記さない。必要な入力または環境がこのWorkerにない場合は、残る段階と操作の副作用を明記した実Staging確認手順をReportへ返す。Staging、GitHub Actions、GitHub Repository、隣接Runtime Checkoutを変更せず、Credentialを取得・表示しない。他Ticketの差分を変更しない。

attempt 8は差分なしの`partial`として回収した。Workerは`check:deployment`とローカルFixture 16件に成功し、実Stagingでの旧／現行Release互換と成功記録を未確認として返した。Coordinatorは実行手順の確認で、`remote-deploy.sh`が同じRelease IDの非稼働Directoryを既存のまま保持せず`sudo rm -rf`で削除して再展開する経路を確認した。既存Releaseの上書き禁止と、実Stagingの旧Releaseを残す条件に反するため、実Deploy前に修正が必要である。

次の割当ではこの既存Release再試行経路を既存Write Scope内で安全側に直す。既存の非稼働Release Directoryは削除・上書きせず、入力Artifactと既存Releaseの対応を検証して再利用できる場合だけ進め、検証できない場合は切替前に安全停止する。現在稼働中のReleaseも内容不一致を成功扱いにしない。成功／不一致／再試行の局所Fixtureを追加し、`test:deployment`、`check:deployment`、`git diff --check`を確認する。Staging、GitHub Actions、外部Repository、隣接Runtime Checkout、他Ticketの差分へ触れない。

## 検証

- [x] Clean Deploy Test
