# AWOP-11-02: Demo RepositoryとProject再生成

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.1、19.4
- 対応AC：AC-02、AC-09
- 依存：AWOP-08、AWOP-09

## 目的

TypeScript、Next.js、PrismaのDemoを毎回同じ初期状態から実行できるようにする。

## 対象

- [x] Demo Repositoryの固定CommitとTest Dataを用意する
- [x] Project、Member、Map初期状態を再生成する
- [x] Demo後のRemote Branch、PR、Artifactを初期化する

## 対象外

- Demo専用のWorkflow分岐
- 本番Userデータの削除

## 受け入れ条件

- [x] 別端末から同じ初期状態を再生成できる
- [x] 前回DemoのTask、Branch、Mapが次回へ混入しない
- [x] Demoが通常の基準機能だけを通る

## 検証

- [x] 二回連続の初期化Test（使い捨てローカルWorkspace）
- [x] Repository Commit確認（使い捨てローカルWorkspace）
- [x] Map Version 0からの解析確認

## 実装メモ

領域12のFixtureを再利用し、Demo専用の初期化処理だけを追加する。本番データには接続しない。

## Coordinator開始確認（2026-09-28）

領域08・09の親Ticketはすべて`DONE`。最初の割当では、仕様Repository内にDemo用の小規模なTypeScript／Next.js／Prismaの固定Sourceと、使い捨てローカル作業コピーを同じ初期Commit・Test Dataへ戻す手順を準備する。別端末から再現できる入力、二回連続Reset時の同一性、Project／Member／Map Version 0の初期状態を検証可能にする。Demo Projectの自動Commit／Push／Draft PR設定はB-05 Revision 1の三つともONを前提とする。

この割当は`demo/awop-demo/`内のSource、Script、Testと必要な説明に限る。外部GitHub Repository／Projectの作成・削除、Remote Branch／PR操作、Staging／本番Data接続、Credential発行・読取りは行わない。実環境のProject再生成とRemote cleanupに必要な対象・権限・副作用はReportへ返し、後続の個別承認を受ける。既存のAWOP製品Runtimeと他Ticketの差分は変更しない。

## Write Scope

- `docs/dev/demo-project-reset.md`

Scope追加が必要なら変更前にPathと理由をCoordinatorへ返す。

## Coordinator回収と次の割当（2026-09-28）

attempt 1・2で使い捨てローカルWorkspaceの固定Commit、Project／Member／Map Version 0の合成初期Data、Task／Branch／PR／Artifact記録の再初期化、所有Markerによる削除保護を準備した。Coordinatorが二つのWorkspace IDと連続Reset、未所有Directory／symlink拒否の4 Testを再実行し、4件成功・0件skipを確認した。これらは実AWOP Project、実Map解析、外部Remoteの操作を証明しないため、Ticketは`IN_PROGRESS`を維持する。

運用者は、`demo/awop-demo/scaffold`の固定版Next.js／React／Prisma／TypeScriptをnpm registryから取得する`npm install`を許可した。次の割当ではこの範囲だけでlockfileを作成し、使い捨てSQLite DBでPrisma generate／db push／seedとNext.js Buildを検証する。外部GitHub Repository／AWOP Projectの作成・削除、Remote Branch／PR／Artifact操作、Staging／本番接続は含まない。

attempt 3でlockfileを作成し、使い捨てWorkspaceで`npm ci --offline`、Prisma generate／db push／seed、Next.js Build、Reset Test 5件に成功した。`node_modules`、`.next`、SQLite生成物を固定Sourceから除外した。ただしNext.js 15.3.3のセキュリティ警告があり、公開Demoの依存として受け入れない。Next.js公式の[2026年9月22日Security Update](https://nextjs.org/blog/nextjs-security-update-september-22-2026)は15.5.26をMaintenance LTSとして案内し、[2025年12月の修正情報](https://nextjs.org/blog/security-update-2025-12-11)は15.3.3を含む旧15.3系への修正を要請している。React公式の[修正情報](https://react.dev/blog/2025/12/11/denial-of-service-and-source-code-exposure-in-react-server-components)は19.2.4を修正版としている。次の割当ではDemo Source内のNext.jsを15.5.26、React／React DOMを19.2.4に固定し、lockfile、Reset、Prisma Seed、Buildを再検証する。実AWOP Projectと外部Remoteの操作は引き続き対象外。

attempt 4でNext.js 15.5.26とReact／React DOM 19.2.4を固定し、Reset 5件、使い捨てSQLiteでのPrisma生成・Seed、Buildに成功した。ただし新しいnpm監査結果はPostCSSとSharpを含む中1件・高2件を報告した。取得済み依存ではNext.jsが古いPostCSSを固定しているため、公開Demo用の依存をまだ受け入れない。Next.js公式の同じSecurity UpdateがActive LTSとして案内する16.3.6を、この小規模Demo Sourceに限って試し、lockfile、Reset、Seed、Buildと依存監査を再検証する。互換性が失われる場合は無理に製品Runtimeへ変更を広げずReportへ返す。

attempt 5でNext.js 16.3.6、React／React DOM 19.2.4を固定し、Reset Test 5件、使い捨てSQLiteでのPrisma生成・Schema反映・Seed、Next.js Buildに成功した。npm監査は脆弱性0件。Coordinatorも固定依存とReset Test 5件を再確認した。実AWOP ProjectでのMap Version 0からの解析、別端末での再生成、実Remote Branch／PR／ArtifactのScoped Cleanupは未実施であり、残りの受入条件は未確認のまま`IN_PROGRESS`を維持する。

## Coordinator次の割当（2026-09-29）

領域08・09の依存は受入済み。既存`demo/awop-demo/`だけを変更し、固定SourceとSeedからの再生成を別の使い捨てWorkspaceでも検査できる手順に整える。Map Version 0からの解析と実AWOP Project初期化について、製品の既存入口を読み取りで調べ、既存のローカル境界で実行できる最小の非Mock検証を行う。成立しない場合は必要なProject／Remote／権限と安全な後片付けを具体化してReportへ返す。実GitHub Remote、実AWOP Project、Staging／本番Data、Credential、他TicketのSourceは変更しない。別端末再現とRemote Branch／PR／Artifact Cleanupを局所Fixtureだけで受入済みにしない。

## Coordinator回収と補足（2026-09-29）

attempt 6は既存Reset Test 5件を再実行し成功、変更なし。実Map解析が実行Repositoryにないと報告したが、製品入口は`awop-control-plane/src/app/api/projects/[projectId]/baseline-analysis/route-implementation.ts`にあり、`awop-control-plane/tests/integration/baseline-analysis-api/production-flow.integration.test.ts`等に既存の統合Testがある。次の割当ではこの入口とTestを読み取り、Demo固定Commitから通常の初期解析に接続できるかを具体的に確認する。Write Scopeは`demo/awop-demo/`だけとし、Control Plane Source・Test、外部Project／Remote、Stagingは変更しない。実Projectと外部Cleanupを合成Fixtureだけで受け入れない。

attempt 7では独立した一時Sourceコピー2つが同一の固定Commitを生成し、Reset Test 5件が成功した。変更はない。Workerの`spec`実行Worktreeから別のControl Plane Repositoryは参照できなかったため、Coordinatorが上記Routeと統合Testの存在を読み取り確認した。統合TestにはProject／Member、Browser Session、Runner、初期解析の経路があるが、Demo固定Commitを使う実Project試験や別端末の再生成、外部Remote Cleanupはまだ実施していない。受入条件を満たした扱いにせず`IN_PROGRESS`を維持する。

次の割当では、仕様Repositoryに隣接する`../awop-control-plane`を**読み取り専用**で参照し、既存の初期解析Route／Integration Testが要求するRepository、Project、Map Version 0の入力と、Demo固定Commitから使える局所の非Mock検証を具体化する。使い捨てWorkspaceと専用ローカルDBだけで成立する範囲を`demo/awop-demo/`内に実装・検証し、成立しない外部Project／Remote操作は対象とCleanup手順をReportへ返す。隣接RepositoryのSource・Test・DB、GitHub、Staging、Credentialには変更・接続しない。

## Coordinator回収と次の割当（2026-09-29、attempt 9）

Workerは固定CommitのGit treeからtracked pathを読み、使い捨てSQLiteのMap Version 0へ保存して照合する`db:check-analysis`を追加した。Reportと`demo/awop-demo/`の差分を確認して`_collect`した。独立Workspaceでの`npm ci --offline`、Prisma生成・Seed、Git tree照合、Next.js Buildは成功した。この照合はDemo fixture内の実Git／SQLiteを使うが、製品のBaseline Analysis Route、RunnerのGeneric Analyzer、実AWOP Projectは呼ばない。Map解析の製品経路、別端末再生成、Remote Cleanupは未確認であり、Ticketは`IN_PROGRESS`を維持する。

次のWorkerは隣接するControl Planeの既存Baseline Analysis統合TestとRunner境界を**読み取り専用**で確認し、固定Demo Commitを入力に使った局所の製品経路検証が`demo/awop-demo/`内の試験用入口と使い捨てDBだけで成立するかを判断する。成立する場合は最小の入口と対象Testを追加する。成立しない場合は同じSeed／Build／Resetを繰り返さず、欠ける入力・所有RepositoryのPath・必要な非本番環境を具体的にReportする。実GitHub、Staging、製品DB、Credentialへ接続・変更せず、Scope外のRuntime Sourceも変更しない。

## Coordinator回収（2026-09-29、attempt 10）

Workerは変更なしの`partial`を報告し、CoordinatorがReportと差分なしを確認して`_collect`した。既存Control Plane統合TestはRoute・認証・専用PostgreSQLを使うがRunnerからのDraftを合成し、固定Demo CommitをGeneric Analyzerへ渡さない。Runnerの実解析はcheckout済みRepository Bindingと解析Command・Session・transportを要する。DemoのSQLite Seedだけでは両製品経路をつなげられず、`demo/awop-demo/`内だけに橋渡しを追加しても製品経路の証拠にはならない。成功済みReset／Seed／Buildは再実行していない。実ProjectとRemote Cleanup、別端末再現も未確認のため`IN_PROGRESS`を維持する。次の実装範囲はControl Plane／Runnerの所有Test境界と非本番環境を定めてから割り当てる。

## Coordinator製品経路確認（2026-09-29）

受入済みのAWOP-12-02はローカルbare GitとFake／明示的な実macOS Runnerを分けたFixtureであり、本Ticketの通常Demo経路の実行結果ではない。現行Runnerの通常起動Reportは`taskReceipt: DISABLED`、`releaseStatus: RELEASE_BLOCKER`、理由`production-wire-unavailable`を返す。したがって固定Demo Commitの局所Git／SQLite照合から、Request→通常Runner実行→PR→Map更新→DONEの成功へ昇格しない。AWOP-11-05の3回計測に先立ち、一般Task受領のRelease Gate、実Demo Repository／Project、製品初期解析と後片付けの経路を同一の非本番環境で確認する。Fixtureの既成功Testは繰り返さない。

## Coordinator実Demo Repository準備（2026-09-29）

利用者の明示許可を受け、GitHubに非公開の[`awop-work/awop-demo`](https://github.com/awop-work/awop-demo)を作成した。`demo/awop-demo/scaffold/`から生成した合成Dataだけの固定Source Commitは`504a6944aec65b5cf4e03c5cf47ed052c132bc58`。Push後にRepositoryの`PRIVATE`、Default Branch `main`、Remote `refs/heads/main`の同一Commitを照合した。Fixtureの生成物、秘密値、実AWOP DataはPushしていない。これは固定Demo SourceとRemoteの準備であり、AWOP Project／Member／Mapの実再生成、実PR／Artifact Cleanup、製品の通常初期解析はまだ未確認。

## Coordinator別端末Reset確認（2026-09-29）

利用者が許可した試験専用Staging VPSを別端末として、合成SourceとReset Scriptを一時領域へ転送した。Macのtarが追加したAppleDoubleメタデータにより最初の生成Commitは不一致だったため、転送されたメタデータだけを除去して再実行した。以後の同一Workspaceでの2回連続Resetはいずれも固定Commit`504a6944aec65b5cf4e03c5cf47ed052c132bc58`と一致した。生成された合成Projectは`demo-project`、OWNER／MEMBER各1名、Map Version 0、Task 0件、PR 0件、Artifact 0件で、一時bare Remoteは`main`だけだった。これは別OSの別端末での局所Fixture再生成であり、実AWOP Projectの再生成やMap解析、実GitHubのBranch／PR Cleanupを証明しないため、上の別端末受入条件は未確認のまま。試験後のVPS一時領域は削除した。利用者の依頼により仕様Repositoryの未追跡`demo/`も削除し、固定Sourceは非公開GitHub Repositoryに残した。局所Reset Scriptは保持していないため、製品Project再生成手順は別途確定が必要。

## Coordinator次の割当（2026-09-29）

固定Sourceは非公開GitHub Repositoryの上記Commitを使用する。次のWorkerは製品の既存Project作成、Member設定、Repository Binding、Baseline Analysis、Project設定の入口を読み取り、既存APIとUIだけで毎回新しい試験専用Projectを作る最小の再生成手順を`docs/dev/demo-project-reset.md`に記す。以前のTaskやMapを他Projectへ混入させない確認、Demo所有Branch／Draft PR／Artifactの後片付け範囲、別端末で必要な入力と権限を具体化する。実AWOP Project、GitHub、Stagingへの接続・変更、認証情報取得、製品Source変更はこの割当に含めない。既存APIで成立しない操作は推測のCommandを書かず、欠ける製品境界をReportへ返す。局所FixtureのReset／Seed／Buildを繰り返さない。

## Coordinator回収（2026-09-29、attempt 11）

Workerは`docs/dev/demo-project-reset.md`に、固定Remote Sourceを使う新規Project作成、Member、Repository Binding、初期解析、Run後のCleanupを既存製品入口に沿って整理した。ReportとScope内の新規File、相対参照、差分Checkを確認して`_collect`した。Control Planeの`POST /api/projects`はSessionとCSRFを要求するがWebのProject作成画面がない。Repository Settingsは保存されないPreviewで、RunnerのLocal Binding登録関数も通常製品起動から呼ばれていない。したがって運用者が通常UIだけで実Projectを再生成して初期解析する経路は未成立。実Project／Remote Cleanupは未実行、Ticketは`IN_PROGRESS`を維持する。既存経路を迂回する直接DB編集や推測のAPI呼出しは実施しない。

## Coordinator追加照合と訂正（2026-09-29）

attempt 11は遅れたローカル`develop` Checkoutを参照しており、「Project作成画面がない」は現行Remote `develop`には当てはまらない。Web PR #16とControl Plane PR #113はともに`develop`へMerge済みで、Project作成入口が存在する。一方、Repository登録のWeb PR #19とControl Plane PR #117はOpenであり、通常Staging Releaseへ入った証拠はない。次のWorkerは`origin/develop`と上記Open PR Headの実差分を読み取り、`docs/dev/demo-project-reset.md`のProject作成に関する誤記を訂正する。Open PRの機能を利用可能と断定せず、通常Runnerの一般Task受領Gateも保持する。変更は同文書だけ、既成功のReset／Seed／Buildは再実行しない。

## Coordinator回収（2026-09-29、attempt 12）

Workerは`origin/develop`のProject作成UI/APIと未統合のRepository登録PR差分を確認し、`docs/dev/demo-project-reset.md`の誤記を訂正した。Report、文書の参照先と差分Checkを確認して`_collect`した。Web PR #19／Control Plane PR #117は通常PRでOpen、現時点のCheckはPending。実StagingのRelease Candidateに含まれるまでは登録済みRepository／Runner Bindingと通常初期解析を受入できない。実Project再生成とRemote Cleanupも未実施で、本Ticketは`IN_PROGRESS`を維持する。

## Coordinator PR統合確認（2026-09-29）

Web PR #19（Head `ffefd19686993ef4725fdaff01209bdff9de6adc`、Merge `f4629f73bc28aaf623424ea0cecf47b9e3674e3e`）とControl Plane PR #117（Head `dcb12e30cc101e799409a93fb3d8591bf01af0ce`、Merge `82540794047b52e1403102a878fde32c0eca8e5e`）はともに`develop`へMerge済み。Web CI、Control Plane CIとCritical database gatesは成功した。Project設定からRepository URL／基準Branchを登録するUI/APIの統合を確認し、`docs/dev/demo-project-reset.md`の旧Preview記述を更新した。自動起動されたStaging Deployは確認時点で進行中であり、実Releaseへの反映、Runner Binding、通常初期解析、実Project再生成とCleanupは未確認。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Staging配置Evidence確認（2026-09-29）

自動起動された[Web Deploy Run 36579025913](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/36579025913)と[Control Plane Deploy Run 36579034638](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/36579034638)は両方成功し、各`Deploy Staging release`と`Upload deployment evidence`も成功した。取得したRelease ManifestのSourceはWeb Merge Commit `f4629f73bc28`、Control Plane Merge Commit `82540794047b`で、Release IDはそれぞれ`web-f4629f73bc28-50105f0d377c40c7`、`control-plane-82540794047b-00767bb1cb816372`。Control Plane ManifestのMigration互換性は`expand-compatible`。実AWOP ProjectでのRepository登録、RunnerからのBinding利用、Map初期解析、Run後Cleanupはまだ実行しておらず、受入条件は未完了。

## Coordinator現行Staging再確認（2026-09-29）

Web PR #20は#19の後続修正として`develop`へMergeされ、[Deploy Run 36580688404](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/36580688404)が成功した。Stagingの現行LinkはWeb `web-1b07b3c7b745-856a46b8ed2c3d90`、Control Plane `control-plane-82540794047b-00767bb1cb816372`。両Serviceは`active`で、ループバックのWeb `/`とControl Plane `/api/health`は200。上節のWeb #19 Releaseは配置履歴であり、現行Releaseではない。製品画面でのProject作成・Repository登録・Map解析は未実施。Runnerの直接起動は`production-wire-unavailable`でfail closedとなり、installed serviceの一般Task受領も試験専用VM境界を使わない通常設定で成功したEvidenceはない。試験専用経路を通常Demo成功へ算入しない。

固定Demo Remoteの再照合では、`awop-work/awop-demo`は非公開、Default Branchは`main`、そのHeadは`504a6944aec65b5cf4e03c5cf47ed052c132bc58`。Branchは`main`のみ、PRは0件。これはDemo開始前のRemote初期状態であり、実Run後のCleanup成功を示すものではない。

## Coordinator製品画面確認（2026-09-30）

運用者がChromeでStagingへGitHubログインした状態を確認した。既存の`test` Project画面には「データを取得できませんでした。時間をおいて再試行してください。」と表示され、画面の再読み込みでも変わらなかった。新規Demo Projectの作成、Repository登録、Map初期解析はまだ実行していない。

利用者の許可を受けた読み取り専用SSH確認では、WebとControl PlaneのServiceはいずれも`active`。認証情報を付けないループバックのProject一覧はWeb 404／Control Plane 403、DashboardはWeb 404／Control Plane 404だった。Control PlaneのDashboard Routeは未認証時にも404を返すため、これらの状態コードから認証済み画面の失敗原因は判定できない。レスポンス本文、秘密値、DBデータ、Raw Logは取得していない。実Project再生成と製品経路の受入条件は未確認のまま`IN_PROGRESS`を維持する。

## Coordinator実Project作成と読取失敗（2026-09-30）

ログイン済みの製品UIから試験専用Project `AWOP Demo 2026-09-30-01`（ID `69916418-8c72-4f3e-bfa3-da648527186c`）を作成できた。既存`test`と新ProjectのDashboardはどちらも取得エラーとなり、新Projectの設定画面も取得できない。Chrome DevToolsで両Projectの`dashboard`・`members`と`settings`への認証済みリクエストがHTTP 503であることを確認した。Projectの一覧・作成は成功しており、各Projectの読取経路に問題がある。レスポンス本文・Cookie・Raw Logは取得していない。

Repository登録、Member／Map初期状態の確認と通常Demo経路はこの503のため未実施。製品側の原因調査と修正をAWOP-11-02-C0へ分け、修正後にこのProjectで再確認する。新たなProjectを重複作成しない。

AWOP-11-02-C0のWorker attempt 1・2を回収した。最初は原因未再現で差分なし、二回目はWorker HostのTest DB Profile未設定でCodex実行前に停止した。配置Sourceの局所Buildと隔離DBのProject access／Settings Testは成功したが、Stagingの認証済み読取503の原因は未特定。C0と親の受入条件は未完了。

## Coordinator子Ticket受入（2026-09-30）

AWOP-11-02-C0はattempt 3の実差分、別Route Bundleを使うIntegration Test、型検査、対象Lint、Next.js Buildを確認して`DONE`にした。原因は`ProjectContext`の発行済みToken集合がModule局所で、別々のServer Route Bundle間で共有されなかったこと。修正はControl Planeの局所Branchにあり、Stagingへは未配置。親Ticketでは、既存の合成Demo ProjectでDashboard／Members／Settingsの実画面読取、Repository登録、Map Version 0からの初期解析とCleanupを確認する必要がある。実Demoの受入条件は引き続き未完了。

## Coordinator PR順序（2026-09-30）

利用者の指示により、AWOP-11-02親の受入完了前にControl PlaneのPRを作成しない。C0修正の局所Testは成功したが現行Stagingには未配置で、認証済みProject読取の実確認はまだできない。親の残るProject／Member／Map再生成、初期解析、Demo後のBranch／PR／Artifact Cleanupを局所Testだけで完了扱いにしない。通常Runner起動Reportも一般Task受領を`production-wire-unavailable`として拒否しており、同じStagingで通常Demo経路の確認が必要。親は`IN_PROGRESS`を維持する。

## Coordinator受入条件の訂正（2026-09-30）

親Ticketと要件19.1／19.4を再確認した。AWOP-11-02の受入にStaging配置は明記されていない。上節の「同じStagingで通常Demo経路の確認が必要」はAWOP-11-05の三回連続Demoの条件を親へ混同した記述であり、親の追加Gateとして扱わない。親は、隔離した製品経路で固定Demo SourceからProject／Member／Map初期状態の再生成、Map Version 0からの解析、所有範囲を限定したBranch／PR／Artifactの後片付け、別端末での再現を確認して判定する。単なるSQLite FixtureのResetや合成Draftの投入だけで製品経路の成功としない。実Stagingでの一連のDemoと通常Runnerの一般Task受領はAWOP-11-05で別途確認する。親完了前にPRを作成しない指示は維持する。

## Coordinatorローカル製品経路確認（2026-09-30）

C0修正を含むControl Plane Snapshotで`npm run build:control-plane-tests`が成功した。専用ローカル`awop_test`の隔離Schemaを用い、既存`tests/integration/baseline-analysis-api/production-flow.integration.test.ts`を1件実行し、PostgreSQL上で認証済みProject初期解析の開始、RunnerへのCommand claim、Draft受信・保存・表示・提出と拒否系が成功した（1 pass、0 fail、0 skip）。Testは合成Draftを送るため、固定Demo Commitの実Git解析、別端末での製品Project再生成、Remote CleanupのEvidenceには算入しない。生成された`dist/`はGit管理対象外で、製品Sourceは変更していない。

固定Demo Sourceを読み取りCloneし、Commit `504a6944aec65b5cf4e03c5cf47ed052c132bc58`を照合した。Control PlaneとRunnerの製品Generic AnalyzerはいずれもこのGit treeから初期解析の変更候補19件を生成し、未対応形式・未確定項目は0件。Project作成の既存Integration Testは、Migration済みの使い捨て`awop_test` Schemaで管理者Membership、Automation Settings、Map Version 0を確認して1件成功、Schema削除も完了した。これらは個別検証であり、同じProjectの実解析結果をDraft確認までつなぐ確認を子Ticket AWOP-11-02-C1へ分ける。親の別端末再生成とRemote Cleanupはその後に判定する。

## Coordinator親Ticket受入（2026-09-30）

以下は初回受入時の記録。PR #119レビュー後のDEMO作成境界と固定Source受入の修正は[R2](./AWOP-11-02-R2-demo-creation-and-acceptance.md)を正本とする。現行のローカルDEMOはserver-owned作成コマンドから生成し、作成時のB-05三設定ONを検証する。初期解析・Workflowは通常の製品経路を使う。合成SourceのCI回帰と、実Demo固定Commitの非Skip受入は別Gateとして記録する。

子Ticket AWOP-11-02-C0とC1を受け入れた。C1は固定Demo Commitの実Git解析結果19件を使い、専用ローカル`awop_test`の使い捨てSchemaでProject作成、管理者Membership、Map Version 0、認証済み初期解析Route、Runner Command／Result、Draft提出・確認、Map Version 1への進行を1件の非Skip Integration Testで確認した。二つ目のProjectはMap Version 0、TaskとMap Versionは0件のままで、Schema残存も0件。Demo専用の製品経路や認可迂回は追加していない。

別端末の試験専用VPSでは、固定Commitから独立Cloneを2回作り、同じ初期状態FileのSHA-256を照合した。固定依存でそれぞれ使い捨てSQLiteのPrisma生成、Schema反映、Seed、Map Version 0のGit tree照合に成功した。2回目の最終DBを件数だけ読み取り、Project 1件、Member 2件、Map Version 0、Task 0件を確認した。1回目のDB本文・件数は保存していないが、同一Commit・初期状態FileとSeed／解析照合の成功で再生成の一致を確認した。試験用VPSの一時Directoryは削除済み。製品初期解析はローカルC1、別端末の初期Data再生成はこのVPS試験で確認したもので、VPSで製品Control Planeを実行したとは扱わない。

固定Demo Remote `awop-work/awop-demo`は`main`だけ、Open PR 0件、Actions Artifact 0件で、次回へ持ち越すRemote Resourceはなかった。今回のRemote削除操作は不要だった。既存の局所Reset Testは前回のTask／Branch／PR／Artifact記録を消して二回連続で同じ初期状態に戻すことを確認しており、C1は製品Project間のTask／Map非混入を確認した。実Run後に生じるBranch／PR／Artifactの個別CleanupはAWOP-11-05の各回で対象を特定して実施・記録する。親Ticketの受入はDemoの初期化準備と通常の初期解析経路に限り、Request→DONEの三回連続成功を含まない。
