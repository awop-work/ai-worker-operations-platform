# AWOP-10-08-C0: 合成Load Dataと負荷境界のコード検証

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.5、18.6、[12](../../../requirements/12-acceptance-scenarios.md) AC-23、[13](../../../requirements/13-decisions.md) B-04、B-09
- 対応AC：AC-23、20.1（コード契約）。Release ReadinessのB-09 Gateは別途維持
- 親チケット：AWOP-10-08
- 依存：AWOP-10-01、AWOP-13-07、AWOP-13-20、AWOP-02-09、AWOP-06-09、AWOP-06-09-R4（安全操作の製品経路）、B-04 Revision 2

## 目的

承認済みB-04のProject 1 GiB、添付25 MiB、構造化Artifact1 MiBを入力に合成Dataを生成し、専用Test DBと試験用RouteでProject単位・サービス全体のAdmission、予約安全処理、Project公平性、必須Artifact未保存時の完了拒否を検証する。実VPSの容量実測は2026-09-29の運用判断により受け入れ条件から外す。

## 実行境界

- 所有Repository：`awop-control-plane`。まず合成Dataと計測・Load Testをローカルで実装、検証する。変更先は計測用Script／Testと、計測に必要と確認できたControl Planeの既存境界に限る。
- B-09のProduction閾値・上限値と2 GB／4 GB容量合否は決定しない。実Stagingへの追加Load、VPS設定変更、外部Resource作成、Credential操作は本Ticketの受け入れ条件に含めない。
- AWOP-10-03-R6のBackup cadence／Retention変更と、進行中PRの別領域の差分は変更しない。

## Write Scope

- `scripts/load/`
- `tests/load/`
- `src/control-server/observability/operational-metrics.ts`
- `src/control-server/task-assignment/queue/queue-admission.ts`
- `src/control-server/task-assignment/queue/queue-scheduler.ts`
- `src/control-server/task-assignment/task-state-lifecycle.ts`
- `src/control-server/task-assignment/task-state-repository.ts`
- `src/control-server/task-assignment/implementation-done-fact-repository.ts`
- `prisma/models/task-workflow.prisma`
- `prisma/migrations/`内の本契約用の新規Migration
- `src/control-server/persistence/task-plan-repository-input.ts`
- `src/control-server/persistence/task-plan-repository-mapping.ts`
- `src/control-server/persistence/task-plan-repository-storage.ts`
- `src/control-server/workflow/integration-confirmation-contract.ts`
- `src/control-server/workflow/integration-confirmation-production-composition.ts`
- `tests/unit/awop-04-01-D0-task-state-process-contract.test.ts`
- `tests/integration/awop-03-06-task-plan-task-scope.test.ts`
- `src/control-server/persistence/map-change-set-apply-repository.ts`
- `tests/integration/awop-08-09-c1-map-domain-e2e.test.ts`

この範囲だけで要件を満たせない場合は、変更前に必要な追加Pathと理由をCoordinatorへ返す。

## Coordinator継続確認（2026-09-28）

Worker attempt 1は安全な`awop_test`接続元をHostへ渡せず実行前に終了し、差分はなかった。attempt 2では複数Projectの合成Data、Admission／公平Scheduler／安全系Queue、B-04のQuota境界FixtureとローカルMemory／Disk計測を追加し、対象Test 52件と型・Lint検査に成功した。DBを使ったQuota／Task完了境界、HTTP API負荷、実Staging容量は未確認で、B-09のProduction判定も未決定のままである。新規の手書き`.mjs`入口はToolingをTypeScriptで実装する規約に合わないため修正が必要。同じTicketを`IN_PROGRESS`で継続する。

Worker attempt 3で入口をTypeScriptへ変更し、loopback専用`/api/health`計測と必須Artifact未保存時の合成境界を追加した。sandboxではHTTP Testのloopback待受が禁止され1件skipされたため、Coordinatorが許可されたローカルloopback環境で再実行したところ、応答Bodyの合計Byte数の期待値不一致で1件失敗した。DB実接続、実API応答、実Staging容量は引き続き未確認。ローカルDockerには専用`awop_test` DBが存在するが、安全な接続元はWorker Hostへまだ渡されていない。TypeScript化は完了し、失敗Testの修正を同じTicketで継続する。

Worker attempt 4はHTTP Fixtureの200／503 Bodyを個別に合算する期待値へ修正した。Coordinatorがloopback待受可能なローカル環境で同じHTTP Testを再実行し、3件成功・0件skipを確認した。合成Data・型・Lintの局所検証は継続成功。専用`awop_test`の存在は確認したが、DB-backed Quota／Task完了Testは未実施で、実Control Plane API応答と2 GB Staging容量も未計測のまま残る。

Coordinatorは専用`awop_test`の既存Artifact Storage Integration Testを、認証値を出力せずに実行し、19件成功・0件skipを確認した。これは既存Storageの実DB境界の回帰Evidenceであり、本Ticketの新しいDB負荷計測や必須Artifact未保存Taskの永続状態確認を代替しない。

Worker attempt 5は専用DB向けの上限制御付き計測と必須Artifact未保存時の永続状態Testを追加した。型・LintとローカルTestは成功したが、Worker HostではDB接続値を渡せずDB Testはskipされた。Coordinatorが専用ローカル`awop_test`で当該Testを実行し、1件成功・0件skipを確認した。10回のProject Quota試行では境界内1件を保存、上限超過9件を拒否し、拒否された必須Artifactは未保存、Taskは`REVIEW`のまま永続化されていた。実API経路、残るQuota境界の実DB計測、2 GB Stagingの負荷・継続運転・再起動・Backup容量は未確認。B-09のProduction判断は未決定のまま継続する。

Worker attempt 6は`local-test-db`環境Profileの接続元検査でCodex実行前に停止し、差分はない。専用ローカル`awop_test`でのCoordinator検証は成功済みであり、このHost実行条件はTicketの外部Blockerではない。残るローカル実装をDBなしの割当で継続し、必要な実DB TestはCoordinatorが安全な専用DBで実行する。

Worker attempt 7は同じ合成Fixtureから添付25 MiBと構造化Artifact 1 MiBの境界を、実Artifact Repositoryで検証するDB Testを追加した。Workerの型・LintとDBなしTestは成功。Coordinatorが専用ローカル`awop_test`で更新後のDB Testを実行し、1件成功・0件skipを確認した。Project 1 GiB境界は1件保存・9件拒否、添付と構造化Artifactはそれぞれ上限ちょうどで保存、上限+1 byteで拒否され、拒否後のMetadata・Body書込み・Cleanup行は残らなかった。必須Artifact未保存Taskは`REVIEW`のまま維持された。ローカルControl Planeの実API計測は、認証設定不足で開発Server起動が終了したため未実施。実Stagingの2 GB容量・継続運転・再起動・Backup容量も未確認で、B-09判断は未決定のまま継続する。

## 次のWorker割当境界

- 既存の合成計測と専用`awop_test`検証を維持し、実Control Plane／StagingでC0のAPI、Queue、DB、Memory、Disk、公平性、安全系操作を計測するために不足する入口を、既存の`src/` APIと計測経路を確認して特定する。実装できる最小の有界な計測入口と局所TestをWrite Scope内で追加する。実行User、入力Data、認証・権限、最大件数・期間、停止条件、後片付けとEvidence項目を明示する。
- この割当は準備とローカル検証に限る。実Stagingへの負荷、VPS再起動・設定変更、外部Resource／Credential操作、GitHub Actionsは行わない。実APIの安全な入力・権限・Cleanupを既存境界から確定できない場合、推測で実行せず不足する前提をReportへ返す。
- C1のSoak／再起動／4 GB判定とB-09承認をC0の合成Test結果で代替しない。

## 実Stagingの事前確認（2026-09-28、読み取り専用）

運用担当の許可を得てStaging VPSの構成とサービス状態だけを確認した。CPUは2 vCPU、OSの`MemTotal`は1,676,284 KiB、約200 GBのFilesystemは約13.1 GB使用・約186.2 GB空きで、Artifact Volumeも同じFilesystemにある。Web、Control Plane、PostgreSQL、Caddyはいずれもactiveで、WebとControl PlaneのRelease切替先を識別できた。これは負荷前の基準値であり、API／Queue／DBの負荷、Soak、再起動、Backup容量の合否を示すものではない。設定値、秘密情報、Raw Log、DBの利用者Dataは読んでいない。

運用担当は2026-09-28に、このStagingは試験専用で他の利用者や保持すべきDataがなく、AWOP-10-08用の合成Dataを追加してよいと回答した。これは合成Data投入の許可であり、実Loadの上限・停止条件、VPS再起動、4 GBへの構成変更、外部Backup送信の承認を代替しない。

## Coordinator回収（2026-09-28、attempt 8）

Workerは`GET /api/health`だけを対象に、順次実行・最大1,000件・合計60秒・個別5秒・応答1 MiBの上限と結果集計を追加した。型・Lintは成功。Worker Hostではloopback待受のTestがskipされたため、Coordinatorが同じTestをloopback可能環境で再実行したところ5件中4件成功・1件失敗した。25 ms期限のTestが開始リクエスト数を厳密に1件と仮定しており、境界付近では2件になる。実Control Planeの起動条件と認証付きProject／Runner／Task操作は未確認で、合成計測を実環境Evidenceと扱わない。時間境界Testの修正後に再検証する。

## Coordinator回収（2026-09-28、attempt 9）

時間境界の件数固定Assertionを修正した。Coordinatorがローカルloopback待受可能な環境で対象HTTP Testを再実行し、6件成功・0件skipを確認した。これはローカル`/api/health`計測入口の検証であり、認証付き操作、Queue・DB・Resourceの実負荷やB-09判断のEvidenceにはならない。C0の残る計測入口と実行前提をattempt 10で確認する。

## Coordinator回収（2026-09-28、attempt 10）

Workerは合成ID、認証付きAPI候補、件数・時間・同時実行・応答Byte上限、停止条件、後処理、記録する観測値を`scripts/load/README.md`に整理した。現行の合成GeneratorはDB・Session・Runner Credential・Queue済みTaskを作成せず、Request作成APIもTaskをQueueへ投入しない。したがって認証付きRunner／Task／Queue実測を安全に開始できるFixtureとCleanup経路がまだない。このattemptでは文書だけを変更し、実負荷は行っていない。2 GB Stagingの計測とB-09判断は未実施のまま`IN_PROGRESS`を維持する。

## Coordinator次の割当（2026-09-28）

運用者は、実利用者Dataと分離した専用ローカルTest DBでの合成User／Project／Runner Session／Queue済みTaskと安全な後処理手順の準備を依頼した。次のWorker割当は既存`tests/load/`と`scripts/load/`の試験専用Sourceに限り、現行の認証・Repository・Queue契約を確認して、合成IDだけをSeed・終了時検査・Cleanupできる最小のFixtureを作る。対象DB名を検査し、明示的なTest専用Activationを必須にする。既存DB全体のReset、実利用者Data、外部Remote、Staging、Credentialの発行・出力、製品認証・Queue実装の変更はしない。Worker Hostは前回`local-test-db` Profileの接続元検査で停止したため`none`で実装し、必要なDB検証はCoordinatorが専用`awop_test`で行う。既存公開Contractだけで安全なSeed／Cleanupが成立しない場合は推測して書き込まず、必要Pathと理由をReportへ返す。

attempt 11は変更なしで`blocked`を報告したが、外部承認待ちではない。`tests/load/database-persistence-measurement.test.ts`は既にloopbackの`awop_test`を検査し、UUID付きの専用SchemaへMigrationを適用し、合成User／Project／TaskをSeedして、終了時にそのSchemaだけを削除する。この試験専用Schema内に限り、実測入力の合成行を直接Seedしてよい。API／Queueの挙動計測は製品経路を通し、Seedを製品のProject／Task作成計測と取り違えない。`tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts`にはRunner Sessionと公平Admissionの既存Fixtureがある。次の割当ではこの2箇所を読んで、まず専用Schemaの合成User／Project／Runner／Task／Queue準備とCleanupの局所Testを`tests/load/`内で実装する。Browser SessionやRunner Credentialを安全な既存契約で追加できない場合でも、準備できる範囲を実装し、残る具体的なContractだけを報告する。Stagingと実Credentialの操作はしない。

## Coordinator回収（2026-09-28、attempt 12）

Workerは`tests/load/database-queue-fixture.test.ts`と`scripts/load/README.md`に、UUID専用Schema内の合成User／Project権限／Runner／接続Session／READY Task／QUEUED EntryとSchema単位の後片付けを追加した。WorkerのTypeScript型・Lint検査は成功したが、HostのDB Testはopt-inなしでskipされた。Coordinatorがローカルloopbackの専用`awop_test`に対してopt-in Testを実行し、1件成功・0件失敗・0件skip、専用Schema削除のAssertion成功を確認した。認証付きAPI実測のためのBrowser Session／Runner CredentialとAPI側で共有する試験専用HMAC解決器、Queue操作後の安全な後処理は未実装。実Staging計測とB-09判断も未完了であり`IN_PROGRESS`を維持する。

次の割当は`tests/load/`と`scripts/load/`に限定する。既存の認証Service／局所API Test構成を読んで、一時HMAC解決器を共有する試験専用のBrowser Session／Runner Credentialと認証付きローカルAPI実測入口を安全に組めるか確認する。実測する操作、合成Projectの分離、件数・期間上限、Queue Claim／Cancel／完了後の後片付けを明示し、作れる範囲をTestで確認する。製品認証・Queue本体は変更しない。成立しない契約や追加Pathがあれば具体化してReportへ返し、外部Staging操作は行わない。

## Coordinator回収（2026-09-28、attempt 13）

Workerは一時HMAC鍵を共有する試験専用Runner Credentialと実Route Handlerへのloopback一回計測を追加した。Coordinatorが専用`awop_test`でDB opt-in Testを実行し、2件成功・失敗0件・skip 0件を確認した。認証付きCommand Outbox Claimは空Outboxを返し、Queue EntryはQUEUEDのまま、Claim／Lease／Execution／Outboxは0件で終わる。これはRunner認証の計測であり、Task Queueの公平Scheduler、Project／Repository認可、Heartbeat・Cancel等の安全処理やStaging容量の計測ではない。

次の割当は既存`tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts`のDB Fair Dispatch／Claim／rollback経路と`src/control-server/task-assignment/queue/`を照合し、合成複数Projectの実DB Scheduler／Admissionを`tests/load/`の専用Schemaで有界に計測できるか確認する。Taskを実行・Remoteへ送信せず、Test専用Schema全体の削除と零件AssertionをCleanup境界とする。Heartbeat、Cancel、Lease失効、safe stop、Result／Reportは既存の安全系Queueを通す合成計測と実Routeの差を明示する。可能な最小の計測と局所TestをWrite Scope内に追加し、不可なら不足する製品経路・追加Path・受入依存を具体的にReportへ返す。Staging操作はまだ行わない。

## Coordinator回収（2026-09-28、attempt 14）

Workerは専用Schemaの3 Projectに対し、DB Queue Admission拒否・Claim rollback・Fair Dispatch・Safety Queue 6種の局所計測を追加した。Workerの型・Lintは成功したが、HostのDB Testはskip。Coordinatorが専用`awop_test`でopt-in Testを実行すると2件中1件成功、1件失敗、skip 0件だった。失敗はSafety handoffを意図的にrollbackした後、`commandOutbox`の`PENDING`行を期待するAssertionが`null`を受けた箇所で再現した。製品Queueの実状態とTest Fixtureの期待先を照合して同じTicket内で修正する。実Staging容量・Soak、B-09は未確認のまま`IN_PROGRESS`。

## Coordinator回収（2026-09-28、attempt 15）

WorkerはHeartbeatの永続先がRunnerSessionで、他のSafety操作はCommand Outboxである契約に合わせ、Heartbeatを先にdispatchし、CANCEL handoffのrollback後にOutboxの`PENDING`を検査するよう修正した。Coordinatorが専用loopback `awop_test`のDB opt-in Testを実行し、2件成功・失敗0件・skip 0件と専用Schema削除を確認した。合成3 ProjectのDB公平Dispatch、Atomic拒否、Claim rollback、安全系6種の優先処理は局所証拠として成立。実Control Plane全体の負荷、Stagingの2 GB容量、Soak／再起動、B-09判定は未確認であり、Ticketは`IN_PROGRESS`を維持する。

## Staging配置との照合（2026-09-28）

許可済みの読み取り専用SSHでStagingのControl Plane配置先を確認した。稼働Releaseは`532983cef9d0`、Control PlaneとPostgreSQLはactive、OSのメモリ総量は1,716,514,816 byte、availableは1,077,518,336 byte、Filesystem空きは186,182,107,136 byteだった。これは負荷前の基準値である。ローカルGitの当該Release treeにはRunnerの`commands/claim`と`messages`のRouteがなく、現行ローカルTreeとの差分に2 Routeが含まれる。試験用SourceをそのままStagingの製品APIとして扱えない。次のWorker割当では、現行Releaseで可能な計測経路、必要なRelease更新・試験専用Artifact、外部操作とCleanupを`scripts/load/README.md`へ具体化する。必要なら試験用の有界な入口をWrite Scope内で準備するが、未承認のDeploy／Upload／負荷実行は行わない。

現行Staging Releaseと`origin/develop`は同じCommitで、Backupは24時間cadence／成功3世代保持の旧Contractである。`origin/main`のAWOP-10-03-R6 Commit `5ac01d4`は12時間／5成功世代へ更新済みだが、Stagingには配置されていない。C1と親のB-04 Revision 2容量検証を旧Releaseで合格扱いにしない。Staging更新は対象差分・Deploy手順・外部変更の承認を別途確認する。

## Coordinator回収（2026-09-28、attempt 16）

Workerは`/api/health`だけを対象にしたStaging向けのopt-in・順次GET計測入口を追加した。最大1,000件・60秒・個別5秒・応答1 MiBで、Credential、Body、Redirectを伴わない。Mock Fetchで対象Test 8件、Load Script型検査、対象Lintに成功し、実Staging RequestやDeployは実行していない。現行Staging ReleaseにRunner command-claim／messages RouteがないこともSourceと照合した。これは安全な計測準備であり、実API／Queue／DB容量、2 GBのLoad、B-09の実測Evidenceは未完了のため`IN_PROGRESS`を維持する。

## Coordinator次の割当（2026-09-29）

明示依存AWOP-10-01／13-07／13-20／02-09／06-09とB-04 Revision 2は成立済み。既存の合成Dataと局所DB計測を維持し、B-04のProject合計1 GiB・確認済み添付25 MiB・構造化Artifact1 MiBの3境界について、現行製品の保存判定を読み取りで調べる。既存Write Scope内の`tests/load/`と`scripts/load/`から再現できる拒否、非自動削除、必須Artifact未保存時の未完了、Quota対象外Dataの否定Caseを追加し、可能な範囲を局所検証する。製品境界の修正やWrite Scope追加が必要なら、実装前に対象Pathと理由をReportへ返す。B-09数値は決めず、実Staging負荷、Deploy、VPS設定、Credential、外部Data操作は行わない。

## Coordinator回収と次の割当（2026-09-29、attempt 17）

Workerは完全Diff、Raw Log、Build Artifact、未加工SessionをArtifact Quota入力から拒否する局所Testと、当該合成IDがArtifact Metadataへ保存されないDB Assertionを追加した。Coordinatorが専用loopback `awop_test`で更新後のDB Testを再実行し、1件成功・失敗0件・skip 0件を確認した。Project 1 GiBは上限内1件保存・超過9件拒否、添付25 MiBと構造化Artifact1 MiBは上限ちょうど保存・+1 byte拒否、必須Artifactは未保存でTaskは`REVIEW`だった。ただし現在のDONE拒否Testは`integrationConfirmed=false`も入力しており、必須Artifact未保存だけでDONEが拒否される証拠ではない。Quota対象外DataのBackup除外も未計測。

B-04の「完了必須Artifactを保存できないTaskは完了させない」を製品経路で満たすため、Write ScopeへTask DONE predicateと永続化境界の3既存Sourceを追加した。次の割当では、必須Artifactの定義・Taskへの対応付け・現在のDONE Factを調べ、未保存だけを理由とするDONE拒否を`tests/load/`で先に再現する。既存Contract内で成立する最小修正を行い、専用Testを追加する。必須Artifactの事実を安全に取得するContractが存在しない場合は推測のFlagを追加せず、必要な契約と追加PathをReportへ返す。Staging操作とB-09数値判断は含まない。

## Coordinator回収と契約決定（2026-09-29、attempt 18）

attempt 18は変更なし。Task Plan／Task／Artifact MetadataにTaskごとの必須Artifact宣言がなく、既存DONE predicateは保存事実を参照しないことを確認した。これは既存Contractにない前提であり、Workerの`blocked`報告を回収したが、Coordinatorが契約を確定できるためTicketは`IN_PROGRESS`で継続する。

運用担当は、**承認済みTask Planに完了必須Artifactの種類と必要数を記録し、Taskに紐づく保存済みArtifactと照合する**方針を選択した。新規・改訂Planの承認結果を永続化する既存経路を用い、DONE時は同じProject／Taskの保存済みArtifactだけを必要数へ算入する。必須種別が一つでも不足すれば他のDONE条件が真でも拒否し、Task状態を変更しない。既存Planに宣言がないTaskには推測で必須Artifactを追加しない。追加の権限や別Project Artifactの参照を許さない。

次の割当では上記契約を最小の既存Plan／Task永続化経路へ接続し、専用DBで「他のDONE条件がすべて真でArtifactだけ不足」「必要数保存済み」の両方を非Skipで検証できるTestを追加する。Migrationは前進のみとし、既存Dataの必須要件を推測して埋めない。必要な追加Pathは実装前にReportへ返す。WorkerはStaging、外部GitHub、Credential、B-09判定を扱わず、DB実行はCoordinatorに委ねる。

## Coordinator回収と次の確認（2026-09-29、attempt 19）

Workerは承認済みTask Planの必須Artifact種別・必要数をTaskへ保存し、同じProject／Taskの未削除Artifact Metadata数をDONE判定に加えた。Migrationは既存Taskを空配列にし、過去の必須要件を推測しない。対象の型検査、48件の局所Test、ESLint、Prisma Schema検査・生成は成功。Coordinatorが専用loopback `awop_test`の隔離SchemaでDB opt-in Testを実行し、1件成功・失敗0・skip 0。必要数2のうち1件のみではDONEを拒否し、2件保存後はDONEへ遷移した。Quota境界と対象外DataのMetadata非保存も同じTestで確認した。実Staging容量・認証付きAPI／Queue／DB負荷・Backup除外とB-09判断は未確認のため`IN_PROGRESS`を維持する。

次の割当では`isTaskDone`を呼ぶ他の製品経路を読み取りで点検し、特に`src/control-server/persistence/map-change-set-apply-repository.ts`のMap反映からDONEへ進む場合に、必須Artifact不足のときTask状態と`completedAt`が永続化されないことを確認する。現在のWrite Scope内のTestで再現できれば追加し、製品Source変更が必要なら対象Pathと理由を先にReportへ返す。既存の合格済み検証を同じSnapshotで全面再実行しない。Staging操作は含まない。

## Coordinator回収と次の割当（2026-09-29、attempt 20）

WorkerはMap Change Set Applyの分岐を読み取りで確認した。必須Artifactを見ない既存の`isTaskDone`呼出しが`eligible=true`を返し、Taskが`REVIEW`なら先に`completedAt`を更新する。ActorまたはAssigneeがいる場合は後続のTask State Repositoryが必須Artifact不足を拒否して外側Transactionがrollbackするが、両方がない場合はDONE遷移に入らず、`REVIEW`のまま`completedAt`が保存され得る。attempt 20の変更はなく、Ticketは`IN_PROGRESS`で継続する。

上記のSourceと既存Map E2E TestをWrite Scopeへ追加した。次の割当ではActor／Assigneeなし、他のDONE条件は真、必須Artifactだけ不足する`REVIEW` Taskで、Map反映後もTask状態と`completedAt`が完了扱いにならない回帰Testを先に追加し、必要最小限の修正を行う。必須Artifactを満たした場合の既存DONE経路も維持する。実Staging負荷・Deploy・Credential操作は行わず、専用DBの非Skip実行が必要ならCoordinatorへ返す。

## Coordinator回収と非Skip検証（2026-09-29、attempt 21）

WorkerはMap Applyから`completedAt`の先行書込みを外し、Task State RepositoryのDONE成功時だけ設定する変更とActor／Assigneeなしの回帰Caseを追加した。対象型・Lintと局所Unitは成功したが、Worker環境でMap E2Eはskip。Coordinatorが専用loopback `awop_test`の一時SchemaへMigrationを適用して非Skip実行したところ、追加Caseより前の既存Assertionで`evaluateIncrementalConsistency`の実結果`APPROVAL_CANDIDATE`に対し旧期待値`APPLY`を要求して失敗した。Test 0 pass／1 fail／0 skip。一時Schemaは削除済み。変更箇所の受入Evidenceはまだ得られていない。

次の割当では既存E2E Fixtureと現行Map契約を照合し、仕様を緩めずにこのTestを回帰Caseまで到達させる最小修正を`tests/integration/awop-08-09-c1-map-domain-e2e.test.ts`内で行う。古い期待値を無根拠に書換えない。製品Sourceの追加修正が必要なら理由とPathを先にReportへ返す。専用DBの非Skip実行はCoordinatorが同じ隔離Schema方式で再試行する。Staging操作は行わない。

## Coordinator回収と非Skip検証（2026-09-29、attempt 22）

Workerは合成Integration Evidenceに確認時刻とSnapshotに対応するCOMMIT／REMOTE Content manifestを加え、`APPROVAL_CANDIDATE`の判定を緩めずに既存E2E Fixtureを修正した。Coordinatorが差分を確認し、専用loopback `awop_test`の隔離SchemaへMigrationを適用してMap E2Eを非Skip実行した結果、1件成功・失敗0件・skip 0件。一時Schemaは削除済み。Actor／AssigneeのないTaskで必須Artifact不足時に`REVIEW`と`completedAt=null`を維持する回帰Caseと、既存のDONE経路を含む局所検証は通過した。実Staging負荷・2 GB容量・認証付きQueue／DB計測・B-09入力は未確認のため、Ticketは`IN_PROGRESS`を維持する。

## 次のWorker割当（attempt 23）

既存の`tests/load/`と`scripts/load/`を優先し、C0で未確認のBackup対象外Data（完全Diff、Raw Log、Build Artifact、未加工Session）を既存Backup選択経路と照合する。現在のWrite Scopeで可能な否定Testと、合成Project／Task／Runner／Artifactを使う認証付きAPI・Queue・DBの有界な実測入口を、重複や推測を避けて完成させる。保存・Backup選択を確認できない場合は対象Source Pathと必要な追加Write Scopeを先にReportへ返す。実Staging、VPS再起動、外部Backup、Credential、GitHub Actionsには接続・変更せず、B-09数値を決めない。既に成功したMap E2E全体を同じSnapshotで繰り返さず、変更箇所に必要な局所Testを行う。

## Coordinator回収（2026-09-29、attempt 23）

WorkerはBackup Capture境界に合成の完全Diff、Raw Log、Build Artifact、未加工Sessionを入力し、4種ともprovenance発行前に拒否される局所Testを追加した。対象Testは1件成功・失敗0件・Skip 0件、型・Lint・差分検査も成功。CoordinatorがReportと`tests/load/`、`scripts/load/README.md`の差分を確認して`_collect`し、対象Testも独立して1件成功・失敗0件・Skip 0件を確認した。これはCapture境界の検証であり、本番のArtifact選択元とDatabase Snapshot選択器の実装・DB内容は検証していない。今回の変更はDB経路に触れておらず、attempt 19で成功済みの専用DB Testを同じSnapshotで繰り返さない。認証付きHTTP測定は空Command ClaimのみでQueue Schedulerを通らず、Stagingの2 GB容量・B-09入力も未確認のため`IN_PROGRESS`を維持する。

## Staging Release更新の照合と次の割当（2026-09-29）

AWOP-10-02-C0の読み取り専用照合で、稼働中Control Planeは`372812c43da5d886f453c1e7d065cc2fccbe1742`と確認した。旧Artifactと稼働中Releaseの内容一致も確認済み。ローカルGitの同CommitにはRunnerの`commands/claim`と`messages`のRouteがある。`scripts/load/README.md`にある`532983cef9d0`とRoute欠落は2026-09-28時点のInventoryであり、現在の稼働Releaseの説明として使わない。ただしRouteの存在だけでは認証付きTask Queue Schedulerと完了・Cancelの安全な実測経路は成立しない。

次のWorker割当は既存Write Scopeの`scripts/load/`と`tests/load/`を使い、固定Release `372812c43da5d886f453c1e7d065cc2fccbe1742`に対して実施可能なStaging C0測定手順を具体化する。合成Data、認証・権限、対象Route、最大Request／期間／同時実行／Body、server／DB／Disk観測、停止条件、Task終端・Cancel、Cleanup検証を明示し、現行の有界な計測入口で実行できる範囲と不足する製品Contractを分ける。必要な入口を既存Scope内で安全に作れるなら局所Testまで行い、製品Source／Backup選択元の追加Pathが必要なら理由と最小範囲をReportへ返す。StagingへのDeploy／負荷／DB書込み、VPS再起動、Credential操作、外部Backup、B-09決定はWorkerが行わない。

## Coordinator回収と次の割当（2026-09-29、attempt 24）

Workerは稼働Release `372812c43da5d886f453c1e7d065cc2fccbe1742`に合わせてRunbookを更新し、3 Project・4 Runner・11 Taskのローカル合成Profileを追加した。局所Generator実行、合成Test 3件、HTTP計測Test 8件と差分検査は成功。CoordinatorはReportとProfile・Runbookを確認して`_collect`した。Profileはメモリ内だけでStaging DBへ書き込まず、StagingへのRequestも未実施。認証付きTask Queue Schedulerの外部入口、Taskの終端／Cancel後の確認経路、本番Backup選択元は未確認のまま。既存のhealth GETを2 GB容量Evidenceとして扱わない。

次の割当は既存の`tests/load/database-fair-dispatch-measurement.test.ts`と`tests/load/database-persistence-measurement.test.ts`を起点に、実Stagingホスト上の**製品DBとは別の`awop_test` Database内の専用Schema**だけで安全に実行できる有界なQueue／Quota測定入口を`scripts/load/`と`tests/load/`に準備する。製品のpublic Schemaや実利用者Dataへ接続しないことを接続前に検査し、最大操作数・時間・中止・Schema削除後の零件確認・結果の秘匿を局所Testで確認する。これは製品APIの実測とは区別する。既存の専用`awop_test`安全制限を緩めず、Staging専用の明示opt-inと対象DB検査を設ける。DB作成、Credential取得、VPS配置、実Staging測定はCoordinatorの運用手順・許可後に限り、Workerは実行しない。現行Write Scope外が必要なら対象Pathと理由をReportへ返す。

## Coordinator回収と実DB検証（2026-09-29、attempt 25）

WorkerはStagingホストの専用`awop_test`用に、接続先と明示opt-inを確認し、Queue 9回・Quota 10回・同時実行1・最大60秒・合成Schema 2件のCleanupを制限する入口を`partial`で報告した。CoordinatorがReportと対象Source／Testを確認して`_collect`した。局所の型・Lint・入口Test 6件は成功。続いてCoordinatorが既存のローカルDocker内の専用`awop_test`へ実接続し、同じ入口を実行した。31.85秒でQueue 9回、Quota 10回（境界内1件保存・超過9件拒否）が完了し、Project訪問順1→2→3、部分状態0件、拒否Body書込み0件、必須Artifact不足Taskは`REVIEW`を維持した。入口が所有するSchema 2件は削除済みで、残存Schema／Relationは0件。独立したDB問い合わせでも`awop_load_*` Schema残存0件を確認した。接続URL・Credential・Raw出力は記録しない。

これはローカルDBの実測であり、Staging 2 GBホストの資源容量、認証付き製品API、継続運転、Backup容量の判定ではない。Stagingには現時点で専用`awop_test` DBとこの計測用Sourceがなく、稼働Releaseには変更を加えない。次の運用作業では試験専用DBと隔離したSource・依存を準備し、同じ有界入口をStagingホストで実行する。CPU／Memory／DB／Diskの同期観測と製品APIのTask lifecycle計測も別途必要であり、B-09は未決定のまま`IN_PROGRESS`を維持する。

その後、Staging VPSに製品DBとは別の`awop_test`を作成し、隔離した一時Sourceと既存Releaseから独立コピーした依存でPrisma Clientを生成した。稼働Releaseと製品DBは変更していない。Stagingホスト上で同じ有界入口を実行し、10.03秒でQueue dispatch 9回、Quota試行10回（境界内1件保存・超過9件拒否）を完了した。Project訪問順1→2→3、Safety Queue 6件の遅延32.47～36.85 ms、Queue dispatch 3.88～35.72 ms、Quota latency 2.77～25.93 ms、拒否後の部分状態・Body書込み・自動削除は0件だった。必須Artifact不足Taskは`REVIEW`を維持した。入口のCleanupと独立DB照合で`awop_load_*` Schema残存0件、Control Plane loopback Health 200を確認した。計測前後のOS available Memoryは1,167,384,576→1,195,241,472 byte、Swap使用は188,526,592→197,255,168 byte、`awop_test` DBサイズは7,602,703→9,739,287 byteだった。これらは短時間のDB合成試験であり、CPU時系列、製品API、Soak、Backup容量、2 GBでのProduction容量判定を代替しない。

試験後、VPSの`/var/tmp/awop-10-08-c0-measurement`と`/tmp`のSource Bundle／作業Directoryを削除し、存在しないことを確認した。独立した依存コピー約819 MBは残していない。試験専用`awop_test` DB自体は今後の検証用に保持し、public SchemaのUser Table 0件を確認した。B-09は未決定で、Ticketは`IN_PROGRESS`を維持する。

## 次のWorker割当（attempt 26）

Stagingの隔離DB Queue／Quota計測は完了した。次は既存の`tests/load/test-only-runner-api-server.ts`と合成User／Project／Runner Session／Task／Queue Fixtureを起点に、専用`awop_test` Schemaだけで**空でないQueueからの認証付きProduct Route Claimと安全な終端／Cleanup**を有界に計測する入口を`scripts/load/`と`tests/load/`へ追加する。実際のRouteとQueue Schedulerを通った事実、Project分離、Claim／Lease／Outbox／Executionの残存0件、Heartbeat／Cancel等を実測できる範囲と未対応のContractを区別する。最大件数・同時実行・期間・Body、停止時のSchema削除と零件照合、Credential・Raw出力の非表示を維持する。Workerは型・LintとDBなしの局所Testを実施し、専用DBの非Skip実行はCoordinatorへ返す。製品Source変更が必要ならPathと理由をReportへ返し、独断でScopeを増やさない。WorkerはStaging／GitHub／製品DBに接続せず、実Staging再試験と資源観測はCoordinatorが担当する。

## Coordinator回収と次の割当（2026-09-29、attempt 26）

Workerは有界な認証付きClaim／Heartbeatと合成TaskのCancel検査を`partial`で報告し、CoordinatorがReportと対象差分を確認して`_collect`した。DBなしの対象Testは7件成功。Coordinatorが専用ローカル`awop_test`で非Skip実行したところ、最初のScheduler成功後に実RouteのClaim結果が期待の`CLAIMED`ではなく`EMPTY`となり失敗した。終了時の独立確認で`awop_load_*` Schema残存は0件。認証付きQueue計測は未成立であり、StagingへSourceを再配置・再実行しない。

次のWorkerは既存Write Scopeの`scripts/load/`と`tests/load/`だけで、SchedulerのOutbox作成からRunner Route Claimまでの入力・認証・Session・Project・時刻条件を追い、`EMPTY`の原因を特定して最小修正する。期待値だけを`EMPTY`へ緩めず、Queue公平性と安全なCancel／Cleanupの意図を維持する。DBなしの型・Lint・対象Testを実行し、専用DBの非Skip再検証はCoordinatorへ返す。製品Sourceの変更が本当に必要ならPathと根拠をReportへ返し、変更しない。GitHub、Staging、製品DBには接続しない。

## Coordinator回収と次の割当（2026-09-29、attempt 27）

Workerは合成FixtureへTask–Repository関連付け、Repository–Runner Binding、`TASK_EXECUTE`権限を追加し、Claim Leaseの時刻を実行時刻へ合わせて`partial`で報告した。CoordinatorがReportとFixtureを確認して`_collect`した。専用ローカル`awop_test`での非Skip再試験では認証付きClaimは先へ進んだが、3件の合成TaskのCancel段階で`TaskStateRepositoryError: TASK_STATE_REPOSITORY_PERSISTENCE_ERROR`となった。独立確認で`awop_load_*` Schema残存は0件。認証付きQueue／Cancelの全体計測は未成立であり、Stagingには再配置しない。

次のWorkerは既存Write Scopeの`scripts/load/`と`tests/load/`で、Cancelに必要な合成Execution／Claim／Lease／Task状態とRepositoryの前提を調べる。原因を特定してFixtureだけで整合するなら最小修正し、Fail ClosedとCleanupの検査を維持する。製品Sourceの欠陥が疑われる場合は具体的なPathと根拠をReportへ返し、Scope外を変更しない。型・Lint・DBなし対象Testを実行し、専用DBの非Skip確認はCoordinatorへ返す。GitHub、Staging、製品DBには接続しない。

## Coordinator回収と次の割当（2026-09-29、attempt 28）

WorkerはTask assigneeをClaimのProject Userと一致させ、Cancel前のAssertionを追加して`partial`で報告した。CoordinatorがReportと対象差分を確認して`_collect`し、専用ローカル`awop_test`を非Skipで再実行した。認証付きClaimは通過したが、Cancelで再び`TASK_STATE_REPOSITORY_PERSISTENCE_ERROR`となった。試験後の独立確認で`awop_load_*` Schema残存は0件。assigneeだけでは原因を解消していない。

次のWorkerは既存Write ScopeのTest／Fixture内に、専用DBで失敗時だけ合成Task・Claim・Lease・Execution・Outbox・Project権限の必要条件を**値を漏らさない集計とCode**で表示できる狭い診断を追加する。必要なら既存`cancelTaskInTransaction`の型付き失敗Code／fieldを局所Testから確認するが、製品Runtimeや認可を緩めない。Coordinatorの非Skip実行で原因を特定した後に最小修正する。型・Lint・DBなしTestを維持し、GitHub、Staging、製品DBへ接続しない。

## Coordinator回収と次の割当（2026-09-29、attempt 29）

WorkerはCancel失敗時だけ型付きCode／fieldと合成Dataの状態・件数・関連付けを表示する診断を追加し、型・Lint・DBなしTestに成功した。CoordinatorはReportと差分を確認して`_collect`した。直近3回の専用DB試験はいずれもCancelで失敗しており、今回開始した再試験は中断されて結果を得ていない。失敗試験を反復せず、まずCancelの永続化境界と合成Fixtureを静的に照合する。

次のWorkerは`cancelTaskInTransaction`が読むTask／Execution／Claim／Lease／Auditの前提と現行Fixtureを一つずつ照合し、`TASK_STATE_REPOSITORY_PERSISTENCE_ERROR`に対応する有力な原因を具体的なSource位置で示す。根拠のある最小修正だけを既存Write Scopeで行い、DBなしの対象検査を実施する。推測によるFixture変更や広い回帰Testを繰り返さない。専用DBの非Skip再実行は、修正候補のDiff確認後にCoordinatorが一度行う。WorkerはStaging／GitHub／製品DBに接続しない。

## Coordinator回収と次の割当（2026-09-29、attempt 30）

WorkerはCancelの前提を静的に照合し、Safety Commandを含む無効化期待数を修正した。Audit失敗の型付きCode／fieldを安全に診断できるようにし、DBなしTest・型・Lintに成功した。CoordinatorがReportと差分を確認して`_collect`した。専用ローカル`awop_test`の非Skip試験を一度実行すると、失敗Codeは`CANCEL_AUDIT_BOUNDARY_INPUT_INVALID`、fieldは`executionId`と特定された。その他のTask／Execution／Claim／Lease／Membership関連条件は診断上整合。独立DB照合で`awop_load_*` Schema残存0件。

次のWorkerは製品の`parseExecutionId`契約と合成Fixtureの`executionId`生成を照合し、FixtureのIDだけを正しい形式へ変更する。必要ならFixtureに対応する狭いTestを追加し、DBなしの型・Lintと対象Testを実施する。製品のAudit・認可・Cancel契約は緩めない。Coordinatorが修正Diffを確認してから専用DBで非Skip確認を行う。Staging／GitHub／製品DBへ接続しない。

## Coordinator回収と非Skip確認（2026-09-29、attempt 31・32）

attempt 31はWorker Hostの起動失敗で差分なし。CoordinatorがReportを回収し、同じTicketを再割当した。attempt 32で合成`executionId`を製品の`parseExecutionId`が受け付ける独立UUIDへ変更し、先に失敗する局所Test、修正後の成功、型・Lint・差分検査を確認した。CoordinatorがReportと差分を確認して`_collect`した。専用ローカル`awop_test`で非SkipのQueue／認証付きRunner Claim・Heartbeat／Cancel測定を1回実行し、2件成功・失敗0・Skip 0。3 ProjectのScheduler訪問順は1→2→3、実Routeの`CLAIMED`は3件、空応答は3件、Heartbeat受理は3件、Cancel開始は3件で、Claim／Lease／Execution／Outbox／Queued Taskの活動行は後処理前にすべて0件だった。Task 3件は終端Evidence待ちで`CANCELING`を維持し、完了と偽らない。独立DB照合で`awop_load_*` Schema残存0件。

これはローカル専用DBと試験用loopback Routeの証拠であり、Staging 2 GB容量、実製品API経由の全生命周期、Soak、Backup容量、B-09のProduction値判断ではない。C0の残る観測条件に向け、既に準備したStaging専用`awop_test`で同じ有界計測と同期Resource観測を行う。User／Project／Runner等の製品public SchemaをこのFixtureで変更しない。

## 次のWorker割当（2026-09-29、attempt 33）

attempt 32の局所修正と専用DB非Skip確認は完了したが、C0のStaging観測は残る。既存のStaging専用`awop_test`計測入口はQueue／Quotaの2 Passだけを実行し、認証付きRunner Claim／Heartbeat／Cancel計測を含まない。次のWorkerは`tests/load/database-fair-dispatch-measurement.test.ts`と既存の有界Staging計測入口を照合し、同じ試験専用DB・独立Schema・60秒以内・同時実行1・失敗時Cleanupの制限を維持したまま、認証付きPassをStagingで一度実行できる最小の入口を`scripts/load/`と`tests/load/`に準備する。既存Queue／Quotaの成功済みDB試験を無条件に再実行せず、追加する契約の局所Test・型・Lintだけを確認する。Secret、Raw出力、合成IDをEvidenceへ出さず、Claim／Heartbeat／Cancelの件数、Project順、公平性、安全系の欠落、活動行0件、Schema残存0件を確認できるようにする。WorkerはVPS、GitHub、製品DBへ接続しない。既存の60秒・操作数上限に収まらない場合は上限を緩めず不足条件をReportへ返す。Coordinatorが差分受入後に目的別許可を確認し、実Staging計測と同期Resource観測を行う。

## Coordinator回収（2026-09-29、attempt 33）

Workerは既存Staging専用`awop_test`計測入口へ認証付きRunner Claim／Heartbeat／Task CancelのEvidenceを接続し、`completed`で報告した。CoordinatorはReportと対象6ファイルを確認して`_collect`した。固定60秒・逐次実行・2つの専用Schemaだけの削除、接続先と明示opt-in、EvidenceのAllowlistを維持し、Claim結果6件、Heartbeat受理3件、Cancel開始3件、Safety Queue確認6件、後処理前の活動行0件、終端Evidence待ちTask3件を区別して記録する。Workerの型・Lintと追加入口Testは6件成功・失敗0・Skip 0。成功済みQueue／Quota専用DB試験は繰り返していない。

これは入口の局所検証であり、Staging 2 GBでの新しい実測ではない。RunnerからのCancel、Lease失効、safe stop、Execution Result／Report、終端Evidenceは未測定と明示する。次は目的別許可を確認し、VPS上の製品DBと分離した`awop_test`の専用Schemaだけで1回実行し、同時刻のCPU／Memory／Swap／Disk／DB観測とCleanup零件を照合する。C0の残るACを満たすかはその結果と未測定項目を分けて判断する。

## 実Stagingの有界計測（2026-09-29）

運用者がKAGOYA試験専用VPS上の`awop_test`で1回の計測、Source／依存の一時コピー、資源観測、後片付けを明示許可した。秘密ファイルと依存を除いた計測Source BundleのSHA-256を転送前後で照合した。一時コピーしたLinux依存を使い、Prisma Client生成とDBなし入口Testに成功。macOS由来の`._`副ファイルだけを一時Directoryから除去した。製品Release、製品DB、Caddy、サービス設定は変更していない。

明示opt-in、loopbackの`awop_test`、逐次・最大60秒・Queue 9回・Quota 10回の入口を**1回**実行し、17.09秒で成功した。QueueのProject訪問順は1→2→3、Safety Queue 6件の遅延は40.16～47.29 ms、Queue dispatchは4.48～46.46 ms。認証付きRunner Claimは3件、空応答3件、Heartbeat受理3件、Task Cancel開始3件で、Claim／Lease／Execution／Outbox／Queued Taskの活動行は後処理前にすべて0件。Task 3件は終端Evidence待ちの`CANCELING`であり、完了扱いしない。Project Quotaは境界内1件保存、超過9件拒否、添付25 MiB・構造化Artifact1 MiBの境界内保存と+1 byte拒否、拒否後Body書込み・自動削除0件を確認し、必須Artifact不足Taskは`REVIEW`を維持した。

同時観測窓の`vmstat`ではCPU使用率の最大が約1%、空きMemoryの最小が399,072 KiB、Swap使用の最大が152,832 KiBだった。前後のOS available Memoryは1,160,663,040→1,154,580,480 byte、Swap使用は156,499,968→150,667,264 byte、Filesystem使用は20,398,178,304→20,402,704,384 byte、`awop_test`容量は9,739,287→14,162,967 byte。独立したDB照合で`awop_load_*` Schema残存0件、Control Plane loopback Health 200。一時Source、約819 MBの依存コピー、監視記録、転送BundleはVPSから削除し、Local Bundleも削除した。

この17秒の隔離DB／試験用Route計測は、稼働製品APIの高負荷・Soak、RunnerからのCancel、Lease失効、safe stop、Execution Result／Report、Backup容量、再起動後回復の証拠ではない。監視窓のCPU値もProduction容量の合否判定には使わない。B-09のProduction値は未決定で、C0は`IN_PROGRESS`を維持する。

## 次のWorker割当（2026-09-29、attempt 34）

今回成功したQueue／Quota／Claim／Heartbeat／Task Cancelの入口と実Staging試験は繰り返さない。`tests/load/test-only-runner-api-server.ts`と既存のRunner Command／Message・Lease失効・safe stop・Result／Reportの製品Route／Repository契約を読み、C0で未測定の安全系操作を、既存の合成`awop_test` Schema内だけで有界に計測できる範囲を特定する。まずRunnerからのCancelとLease失効の入口・終端条件を静的に照合し、既存`tests/load/`と`scripts/load/`だけで整合した合成Fixtureと遅延・欠落Evidenceを追加できる場合は最小実装する。Result／Reportとsafe stopも同じ境界で実装可能なら追加し、成立しないものは必要なContract、Path、外部前提を具体的にReportへ返す。既存の試験結果を成功と読み替えず、Task 3件の`CANCELING`を終端済みと記録しない。

Workerは型・Lintと新しいDBなしTestだけを実行し、成功済みの専用DB計測・Staging実行・全体Testを繰り返さない。製品Source、Scope外の既存差分、GitHub、VPS、製品DB、Credentialへ触れない。専用DBの非Skip確認や追加の実環境操作はCoordinatorが差分と安全なCleanupを確認した後に判断する。60秒・逐次・専用Schemaの上限は緩めない。

## Coordinator回収と次の割当（2026-09-29、attempt 34）

WorkerはRunner安全系の経路を静的に照合し、コード変更なしの`partial`で報告した。CoordinatorがReportと差分なしを確認して`_collect`した。型・Lintは成功。専用DBとStagingの成功済み計測は再実行していない。既存FixtureのSafety Queue 6件はenqueueとACKの証拠であり、Runnerからの処理受領やTask終端の証拠ではない。前回のTask 3件は`CANCELING`のまま正しく扱う。

Coordinatorの経路確認では、通常のCommand Resultは`POST /api/runner/v1/messages`の`result`として受理され、Command ResultとOutbox ACKを保存する。既存の`tests/integration/awop-05-11-c1-task-transport.test.ts`には有効な合成Resultと重複受領のFixtureがある。Remote Cancelには別の`/api/runner/v1/remote-cancel/claim`と`/results`経路がある。これらの受領だけでTask終端は証明されない。Lease失効は`evaluateExecutionValidity`の`EXECUTION_EXPIRED`判定が見つかるが、現行Load Fixtureから終端処理を起動する入口は未特定。safe stopはWAITING Taskと一致するSTOP／CHECKPOINT Result証明を要し、現行Fixtureにない。

次のWorkerは対象を**通常Command Result受領のみ**に絞る。既存の認証付きClaim後、上記の製品RouteとC1 Integration Fixtureの形式に沿って、合成Resultを専用`awop_test` Schemaの試験用loopbackへ1件送る入口を`tests/load/`と`scripts/load/`の範囲で追加する。HTTP受理、Command Result保存、Outbox ACK、受領遅延、重複時の非増殖、後処理前の活動行とSchema Cleanupを確認し、Task終端やExecution Reportは主張しない。既存の60秒・逐次・件数・Body上限、明示opt-in、専用DB検査を維持する。必要な合成Command identity／Leaseが既存Fixtureと整合しない場合は、推測で変更せず具体的な不足契約をReportする。型・Lintと新規DBなしTestだけを実行し、専用DB・Staging・全体Testは再実行しない。製品SourceとScope外差分は変更せず、GitHub、VPS、製品DBへ接続しない。

## Coordinator回収（2026-09-29、attempt 35）

Workerは通常Command Resultのloopback送信器と、認証付きClaim後のResult受領・重複・活動行を照合する専用DB Testを追加して`partial`で報告した。Reportと`tests/load/`・`scripts/load/`の対象差分を確認して`_collect`した。DBなしTest 4件、型、Lintは成功。専用`awop_test`の非Skip試験は未実施のため、実Routeでの保存、Outbox ACK、重複非増殖、Schema Cleanupはまだ受入Evidenceではない。Stagingの成功済み短時間計測は再実行していない。Ticketは`IN_PROGRESS`を維持する。

Coordinatorが専用ローカル`awop_test`で新規のResult受領Testだけを非Skip実行したところ、Claim後のResult送信は`ACCEPTED`ではなく`HTTP_ERROR`となり失敗した。試験後にDBを独立照合し、`awop_load_*` Schema残存0件を確認した。現行AssertionではHTTP Statusを表示していないため、まずStatusと製品Routeの型付き拒否Codeを秘密値なしで特定し、既存の成功済みQueue／Quota計測やStaging実測は繰り返さない。原因に対応する狭い修正後だけ当該DB Testを再確認する。

## Coordinator回収と非Skip確認（2026-09-29、attempt 36）

Workerは製品Routeと既存C1 Fixtureを照合し、Result送信前の合成Executionを`STARTING`から`RUNNING`へ遷移させた。失敗時の診断はHTTP Statusと定義済み拒否Codeだけを残す。Reportと`scripts/load/`・`tests/load/`の対象差分を確認して`_collect`した。DBなし対象Test 5件、型・Lintは成功。Coordinatorが専用ローカル`awop_test`で新規Result Testだけを1回非Skip実行し、1件成功・失敗0・Skip 0を確認した。Resultは204で受理され、重複受領後もOperation Resultは1件、Outbox ACK成立、受領遅延197 ms。後片付け前のTaskは`IN_PROGRESS`、Claimは`ACTIVE`、Leaseは`HELD`、Executionは`RUNNING`で、終端済みとは扱わない。独立DB照合で`awop_load_*` Schema残存0件。Queue／QuotaやStaging実測は再実行していない。

次のWorkerは`tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts`と既存Remote Cancelの`claim`／`results` Routeを読み、C0で未測定の**RunnerからのCancel結果受領**を合成`awop_test`専用Schema内で有界に計測する入口を`scripts/load/`・`tests/load/`だけで追加できるか確認する。成立する場合は認証付き受領、遅延、重複時の非増殖、Taskの実状態、安全系欠落、Cleanupを狭いTestで検証する。成立しない場合は前提と必要Pathを具体的にReportする。成功済みResult／Queue／QuotaのDB TestとStaging実測を繰り返さず、型・Lintと新規DBなしTestに限る。製品Source、GitHub、VPS、製品DBへ接続・変更しない。専用DBの非Skip確認は差分確認後にCoordinatorが行う。

## Coordinator回収と非Skip確認（2026-09-29、attempt 37）

WorkerはRemote Cancelの認証付きClaim 1回、`UNKNOWN` Result 1回、同一Result再送1回を逐次・最大45秒で計測する試験入口を追加した。Reportと`scripts/load/`・`tests/load/`の対象ファイルを確認して`_collect`した。DBなしTest 6件、型・Lintは成功。Coordinatorが専用ローカル`awop_test`で新規Remote Cancel Result Testだけを1回非Skip実行したところ、Route実行前のFixture作成で失敗した。試験後の独立DB照合で`awop_load_*` Schema残存0件。Fixtureは失敗原因を一般的なSetup Errorで包むため、次は秘密値を出さず失敗したSeed段階と型付きDB Codeを特定してから修正する。成功済みResult／Queue／Quota TestやStaging実測は反復しない。Ticketは`IN_PROGRESS`を維持する。

Coordinatorは仕様Repositoryを最新`main`に維持したまま、既存Control Planeのcoordination Branchと一致する一時仕様Worktreeからattempt 38をDispatchした。しかし一時Worktreeの旧Toolingが`gpt-5.6-luna`のRouting metadataを記録し、現行Worker Hostは`gpt-6-luna`を要求して実行前に拒否した。製品差分はない。Hostはこの例外をReport化せず、attemptを`RUNNING`、worker-2を`BUSY`のまま残している。Ticketは外部前提による`BLOCKED`ではなく`IN_PROGRESS`を維持し、Host／attemptの安全な復旧後に同じFixture失敗の診断から再開する。

Coordinatorはattempt 38のWorker、試行番号、Phase、Report不在を確認し、Runtimeの割当Routingにあるモデル名だけを現行`gpt-6-luna`へ修正した。`_validate`は成功し、正式Ticketと製品差分は変更していない。利用者の指摘を受け、他のPaneを保ったままworker-2 Hostだけを再起動した。新Hostが同じattempt 38を`gpt-6-luna/max`で実行中であることを確認した。Reportを待って差分と局所検証を確認する。一時仕様Worktreeは、正本より古いTicket複製以外に固有差分がないことを確認して削除した。

## Coordinator回収と次の割当（2026-09-29、attempt 38）

WorkerはRemote Cancel Resultの合成Fixtureに、Seed段階と許可されたPrisma／SQL Codeだけを表示する診断を追加した。Reportと対象Testの差分を確認して`_collect`した。DBなしの対象Test 6件、型・Lintは成功。Coordinatorが専用ローカル`awop_test`で新規DB Testだけを1回実行すると、Route実行前の`seed:remote-cancel-target-binding`で`ASSERTION_FAILED`となった。独立DB照合で`awop_load_*` Schema残存0件。成功済みResult／Queue／Quota TestとStaging計測は繰り返していない。Ticketは`IN_PROGRESS`を維持する。

次のWorkerは`createRemoteCancelTargetBindingRepository(...).create`の返り値と、既存Remote Cancel統合Fixture・今回の合成Seedを静的に照合する。失敗が`binding.targetKind`の期待違いか、それより内側のAssertionかをSource位置で確定し、製品契約を変えず`tests/load/`内のFixture／Assertionだけを最小修正する。局所DBなしTest、型・Lintを実施し、専用DBの非Skip試験はCoordinatorに返す。成功済み全体Test・Staging計測を再実行しない。

## Coordinator回収と非Skip確認（2026-09-29、attempt 39）

WorkerはTarget Binding Repositoryの返り値を既存統合Fixtureと照合し、合成Sourceの`PULL_REQUEST`から返るTarget Kindが`UNINTEGRATED`であることに合わせて誤ったAssertionを1行修正した。Reportと対象Testを確認して`_collect`した。DBなしの対象Test 6件、型・Lintは成功。Coordinatorが専用ローカル`awop_test`で新規Remote Cancel Result DB Testだけを1回非Skip実行し、1件成功・失敗0・Skip 0を確認した。独立DB照合で`awop_load_*` Schema残存0件。成功済みResult／Queue／Quota TestとStaging計測は繰り返していない。この証拠はRemote Cancel Resultの受領とTask非終端を確認するもので、Lease失効、safe stop、Execution Reportの欠落・遅延やSoakを代替しない。

次のWorkerはC0に残るLease失効、safe stop、Execution Reportの受領・欠落を、既存の製品Route、状態遷移、Integration Fixtureと対応付ける。既存`tests/load/`の専用Schema・逐次・上限付き入口で実行できる経路だけを最小追加し、Task終端を未検証のまま成功と扱わない。入口が存在しない項目は必要なContractとPathを具体化してReportする。成功済みQueue／Quota／通常Result／Remote Cancel ResultのDB Test、Staging計測、全体Testを繰り返さず、追加分のDBなしTest・型・LintだけをWorkerが実施する。専用DBの非Skip確認はCoordinatorが差分とCleanupを確認後に行う。製品DB、GitHub、VPSには接続しない。

## Coordinator回収と非Skip確認（2026-09-29、attempt 40）

Workerは認証付きRunnerの`git-operation-report`を製品Routeへ1件送る有界計測と、Audit Event保存・Task非終端を照合する専用DB Testを追加した。Reportと`tests/load/`・`scripts/load/`の対象差分を確認して`_collect`した。DBなしTest 7件、型・Lintは成功。Coordinatorが専用loopback `awop_test`で新規DB TestだけをTAP形式で非Skip実行し、1件成功・失敗0・skip 0を確認した。HTTP 204、Audit Event保存、Taskは`IN_PROGRESS`、Claimは`ACTIVE`、Leaseは`HELD`、Executionは`RUNNING`であり、Report受領をTask終端と取り違えない。独立DB照合で`awop_load_*` Schema残存0件。成功済みQueue／Quota／Result／Remote Cancel DB TestとStaging計測は再実行していない。

この`git-operation-report`はGit操作のAudit受領であり、要件の`EXECUTION_REPORT`安全Queue consumerの証拠ではない。Workerの静的調査ではLease失効の製品producer／consumer、safe stop ResultからWAITING Lease解放への配線も見つからなかった。`AWOP-06-09`で受入済みの安全系契約と実経路の差を、製品側の追補として解消する。C0は`IN_PROGRESS`のまま、未接続の安全系を合成Queue enqueueだけで測定済みと扱わない。
製品側の追補は[AWOP-06-09-R4](../../06-task-assignment/tickets/AWOP-06-09-R4-safety-product-paths.md)へ分ける。C0の合成計測と実測のEvidenceは保持し、R4の製品経路が成立してから不足する安全系の測定を続ける。

## 並行割当の限定範囲（2026-09-29）

AWOP-06-09-R4の製品経路作業中は、同じ経路の実装・計測には触れない。B-04の完全Diff、Raw Log、Build Artifact、未加工SessionがControl ServerのQuotaとBackupの対象に入らないことについて、既存の`tests/load/database-artifact-measurement.test.ts`、`tests/load/backup-exclusion-measurement.test.ts`と製品の保存・Backup取得経路を照合する。既存Testで不足する否定系があれば、まず`tests/load/`内に最小の検証を追加する。製品側の変更が不可欠なら対象Pathと理由をReportし、この割当ではScope外へ変更を広げない。成功済みのQuota境界DB Test、Staging計測、安全系Testを再実行しない。GitHub、VPS、製品DB、Credentialには接続しない。この部分作業はR4の受入依存を解除しない。

## attempt 41 回収（2026-09-29）

Workerは4種のLocal-only Artifactについて、製品Artifact RepositoryがDB TransactionとBody書込みより前に保存を拒否する否定Testを`tests/load/database-artifact-measurement.test.ts`へ追加した。Reportと対象Testを確認して`_collect`した。対象Test 5件・失敗0・skip 0、対象Typecheck・Lint・`git diff --check`は成功。既存のQuota計測入力除外Test、Backup Capture拒否Testと合わせ、通常の製品保存境界から4種がQuotaとBackupへ入らないことを確認した。外部環境、製品DB、成功済みのStaging計測は再実行していない。R4の製品安全経路とC0の残る実測は未完了のため、Ticketは`IN_PROGRESS`を維持する。

## 次のWorker割当（AWOP-06-09-R4受入後）

AWOP-06-09-R4は専用DBの対象Test 9件と通常Test Buildを照合して`DONE`。次は既存`tests/load/`の隔離Schemaと有界計測入口から、製品の認証付きRunner Result／safe stop、Lease失効のSafety Queue投入・dispatchについて遅延、拒否、欠落、部分状態を測る。R4の統合Testと既存のQueue／Quota／Claim／Heartbeat／Cancel／Result／Backup Testを重複実行せず、C0の未測定項目に必要な最小の計測と局所Testだけを追加する。書込みは既存Write Scope内とし、製品経路に不足があれば変更前にPathと理由をReportする。WorkerはDBなしの対象Testと型・Lintを実施し、専用`awop_test`の非Skip確認はCoordinatorが追加分だけ行う。Staging、GitHub、製品DB、Credentialには接続しない。Production閾値、Soak、再起動は決定・実施しない。

## attempt 42 回収と専用DB確認（2026-09-29）

Workerは認証付きResult／safe stop、Lease失効、容量上限拒否と再試行を、隔離Schema内で有界に計測する入口を`tests/load/`と`scripts/load/`へ追加し、Staging集計Contractへ安全な観測項目を接続した。Reportと対象Pathを確認して`_collect`した。DBなしの対象Test 14件、変更PathだけのTypeScript確認とLintは成功。Coordinatorが既存の専用ローカル`awop_test`で新規DB Testだけを非Skip実行し、1件成功・失敗0・skip 0、`awop_load_*` Schema残存0件を確認した。Result Routeは204／503／204／204、Safety Queueの投入・処理4件、欠落0、拒否したResultの残存0件、Queue遅延29～160 ms、Test全体427 msだった。これはローカルの製品Route／隔離DB計測であり、実Stagingの容量合否やProduction閾値ではない。

`tsc -p scripts/load/tsconfig.json --noEmit`は、以前のC0成果に含まれる`tests/load/authenticated-remote-cancel-measurement.test.ts`、`database-fair-dispatch-cancel-diagnostics.ts`、`database-fair-dispatch-measurement.test.ts`、`database-remote-cancel-result-measurement.test.ts`で型エラーとなる。次のWorkerはこの4ファイルだけを現在の型契約へ最小修正し、Load全体の型検査を通す。DB TestやStaging計測を再実行しない。型エラー修正と実Stagingの新安全経路計測が残るため`IN_PROGRESS`を維持する。

## attempt 43 回収（2026-09-29）

Workerは上記4ファイルの型契約を修正し、Load全体の`tsc -p scripts/load/tsconfig.json --noEmit`、対象Lint、差分検査に成功した。Reportと該当Pathを確認して`_collect`した。専用DBとStagingの計測は繰り返していない。次の実Staging受入では、以前成功したQueue／Quota Passを再実行せず、追加のSafety Product Passだけを専用`awop_test`の隔離Schemaで1回計測し、資源観測とSchema残存0件を確認する。これは現在の製品Releaseや製品DBを変更しない一時試験であり、対象・上限・後片付けを確定して運用者の目的別許可を得てから実施する。独立したProtocol Messageとしての`EXECUTION_REPORT`は存在せず、AWOP-06-09-R4で認証付き`result`の安全要約をExecution Result／Reportの製品経路として受け入れた。Staging集計の「未測定」表示がこの契約と矛盾しないか、実測前に確認する。Ticketは`IN_PROGRESS`を維持する。

## Coordinator実Staging確認（2026-09-29、Safety Product Pass）

運用担当が指定した1回の隔離試験を許可した。検査済みSource Bundleと稼働Releaseから独立コピーした依存を一時領域に配置し、接続先をLoopbackの専用`awop_test`へ限定した。試験はResult最大4件・Safety Queue処理最大4件・逐次・45秒の製品経路Testを対象とし、実行Processは終了コード0、経過13.67秒、最大RSS 421,920 KiB、User CPU 14.91秒、System CPU 0.73秒だった。試験前後のOS available memoryは1,200,100→1,168,364 KiB、Swap freeは4,821,796→4,826,160 KiB、Disk freeは172,308,580→172,305,948 KiB、専用DBサイズは10,746,903→12,532,759 byte。独立したDB照合で試験Schema残存0件を確認し、一時Directory・Source Bundleを削除した。製品DBと稼働Releaseは変更していない。

今回の出力収集ではTest内のTAP件数・Skip数・個別のSafety診断を保持できなかったため、終了コード0から204／503／204／204や欠落0件という個別結果を推測して受入Evidenceにしない。直前のローカル専用DB非Skip Testではこれらを確認済み。Staging実行前後のControl Plane Serviceは`inactive`で、Loopback Healthは接続不能だった。この短い隔離試験は稼働中の製品APIや2 GB同時負荷の容量判定を代替しない。C0は`IN_PROGRESS`を維持し、製品Service復旧、個別診断を保持できる計測、C1の実SoakとB-09判定を未完了として区別する。

運用担当の個別許可を得て、停止していた`awop-control-plane.service`を既存Releaseのまま1回起動した。起動Commandは成功し、Serviceは`active`、Loopbackの`/api/health`は200を確認した。実測終了後の復旧であり、上記隔離試験を稼働中製品Serviceの容量Evidenceへ読み替えない。

## 受け入れ範囲の改訂（2026-09-29）

運用担当は実VPS容量実測を撤回し、コード検証で親Ticketまで完了する方針を明示した。これ以前の節に記録したStaging容量、Soak、B-09判断の未完了は経緯として保持し、以下の現行受け入れ条件には含めない。実VPSの容量合格やProduction値は未確認のままである。追加のDB Testを繰り返さず、既存の非Skip成功Evidenceと最新の統合差分を確認して受け入れる。

次のWorkerは現在のControl Plane Session WorktreeのC0実差分、専用DBの非Skip成功Evidence、Load全体のTypecheck・対象Lintを現行条件へ照合する。変更のない成功済みDB／Staging Testを繰り返さない。コード上の不足があれば既存Write Scope内で最小修正し、変更した境界だけ検証する。Staging、GitHub、製品DB、Credentialには接続せず、実容量の数値を提案しない。すべてのコード条件を満たす場合は`completed`で報告する。

## 対象

- [x] Test Dataを生成する
- [x] 専用Test DB、試験用Route、Queue、Quotaの有界な計測入口を用意する
- [x] 複数ProjectのRunnable／高負荷Job Queue、同時実行、上限拒否、理由Code、再試行時刻、Scheduler公平性の合成Load Dataを生成する
- [x] Heartbeat、Cancel、Lease失効、safe stop、Execution Result／Report受領の製品経路と予約安全処理を専用DBのTestで確認する
- [x] Quota超過時の新規保存拒否、自動削除なし、必須Artifact未保存Taskの未完了を計測する
- [x] 完全Diff、Raw Log、Build Artifact、未加工SessionをQuota／Backup対象外として扱う

## 受け入れ条件

- [x] 数値要件を独断決定しない
- [x] Runner起動だけで重い解析を始めない
- [x] 最新の統合差分で対象Typecheck、Lint、専用DBの非Skip Testを確認できる
- [x] 高負荷Projectが他Projectの候補を飢餓状態にしないこと、Queue上限で部分状態を残さないことを観測できる
- [x] B-04の3種類のQuota境界と拒否結果を同じTest Dataから再現できる
- [x] B-09のProduction値と2 GB／4 GB容量合否を独断で決定しない

## 検証

- [x] 専用Test DBでの有界な合成Load Test
- [x] Project公平性、Admission上限、予約安全処理、拒否／再試行の計測Test
- [x] B-04のQuota拒否と対象外Dataの否定Test

## Coordinator受入照合（2026-09-29、attempt 44）

Workerの変更Pathはなく、ReportとControl Planeの差分を確認して`_collect`した。Load全体のTypecheck、対象4ファイルのLint、`git diff --check`が成功した。変更のない専用DB試験は再実行せず、attempt 32の認証付きClaim／Heartbeat／Cancel（2件成功、skip 0）、attempt 42のResult／safe stop／Lease失効の製品経路（1件成功、skip 0）、AWOP-06-09-R4の安全処理経路（対象9件成功、skip 0）を照合した。いずれも専用Schemaの残存0件を確認済み。Quota、必須Artifact、対象外Dataの既存成功Evidenceも上記に記録済みである。型修正はこれらの製品経路とDB Testを変更していない。実VPS容量とB-09のProduction値は未判定とする。
