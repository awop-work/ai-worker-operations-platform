# AWOP-05-10-R35: Runner受領意思と実効状態の永続化・API

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- 優先度：P1
- 見積もり：3人日
- 対応要件：requirements/05-local-runner.md 8.2、初回自動有効化と手動一時停止維持の利用者承認
- 依存：AWOP-05-10-R30（DONE）、AWOP-05-10-R34（DONE）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop

## 目的

初回設定完了に基づく受領同意、手動一時停止、実効状態を区別して永続化する。OwnerのWeb操作とDeviceの設定完了／接続照合を別の認証境界にし、手動停止を再接続やRepository追加で解除しない。R36／R37は下記固定契約のMockで並行開始できるが、受入とE2Eは本Ticket成功へ依存する。

## 共有契約（R36／R37正本）

全成功Responseは`{runnerId,status,intent,version,reason}`。statusは`AVAILABLE|PAUSED|OFFLINE`、intentは`UNCONFIGURED|ENABLED|MANUALLY_PAUSED`、versionは非負整数、reasonは`READY|SETUP_REQUIRED|MANUAL_PAUSE|NOT_READY`。reason READYは実効AVAILABLEに限る。NOT_READYは接続・ローカル実行準備・安全確認待ち。未確認をAVAILABLEと表示しない。REVOKED／DISABLEDは利用可能なRunnerとして返さない。

Web: `GET /api/auth/me/runners/[runnerId]/availability`（OwnerのApplicationSession）と`POST`（同認証＋既存CSRF）を提供。POSTは厳密に`{action:"PAUSE"|"RESUME",expectedVersion:number}`だけを受け、OwnerはSession由来。PAUSEはintent MANUALLY_PAUSED、status PAUSEDを同一Transactionで保存し新規受領を止める。RESUMEは設定完了確認済みのみintent ENABLEDへ変更し、Runner側照合前はPAUSED／NOT_READYとする。競合409、未認証401、Owner違反403または秘匿404、設定未完了・失効・不正入力を拒否する。

Device: `POST /api/runner/v1/availability`をcanonical configured HTTPS OriginとDevice Bearer認証で提供。COMPLETE_SETUPのBodyは厳密に`{action:"COMPLETE_SETUP",runnerId,projectId,repositoryId,repositoryRunnerBindingId}`。ローカル保存が成功したRunnerだけが送る確認として扱い、Device OwnerとACTIVE Project binding／ALLOWED Repository grant／Repository有効性・現在の所属／実行権限をTransactionで再検証。設定完了の永続記録を保存しUNCONFIGUREDだけENABLEDへ変える。MANUALLY_PAUSEDを変えない。これだけで実効AVAILABLEにはしない。

RECONCILEのBodyは厳密に`{action:"RECONCILE",runnerId,projectId,repositoryId,repositoryRunnerBindingId,sessionId,restoreGeneration}`。Runnerがローカル設定・Git識別と既存の安全Gateを確認し、現在のSession接続後に送る。Serverも現在の有効Device／Session／RestoreGeneration／新鮮な接続（Heartbeat 30秒以内）／Grant／Owner／Project権限を確認し、設定完了済みかつintent ENABLEDの場合だけ実効AVAILABLEへする。手動停止は成功Response PAUSED／MANUAL_PAUSE、未設定はPAUSED／SETUP_REQUIREDとして維持する。失効・古いSession・権限剥奪は拒否。初回完了とRECONCILEは安全に再送でき、Web PAUSEとの競合で手動停止を上書きしない。

BodyにlocalRoot・Caller Owner・Token・hostname・任意の状態を受けない。全応答no-store。エラーBodyは`{error:string}`、400不正、401認証、403権限、404対象なし、409競合／開始条件不成立、503検証不能。R36／R37はHTTP状態で失敗を扱い、秘密値やRaw logを表示しない。

## 実装条件

Runnerに最小の受領意思（初期UNCONFIGURED）と設定完了記録を追加し、既存versionとTransaction／write fenceを利用する。Migrationは加算的で既存Runnerを推測で自動ENABLEDにせず、現在のExecutionやGrantを変更しない。接続直後は実効PAUSEDとしてローカル確認を待つ。既存Cancel cleanup／Restore／認証／認可Gateを解除するAPIを作らず、Runner側の安全照合と既存Server受領Gateを保持する。PAUSEと新規Claimの競合はCanonical receipt経路で検証し、Task／Executionの取消しや既存Sessionの失効に流用しない。

## Write Scope

- `prisma/models/runner.prisma`
- `prisma/migrations/00000000000061_awop_05_10_r35_receipt_intent/migration.sql`
- `src/control-server/runner-transport/runner-availability.ts`
- `src/control-server/runner-transport/runner-authentication.ts`
- `src/app/api/auth/me/runners/[runnerId]/availability/`
- `src/app/api/runner/v1/availability/`
- `src/auth/server-bootstrap.ts`
- `src/auth/server-runtime-owner.ts`（依存配線のみ）
- `src/instrumentation.ts`（依存取得のみ）
- `src/control-server/task-assignment/cli-task-receipt-production.ts`（既存新規受領Gate／競合確認に必要な場合のみ）
- `tests/unit/runner-availability.test.ts`
- `tests/unit/awop-07-12-r6-runner-authentication.test.ts`（既存接続経路への最小更新）
- `tests/unit/awop-05-02-pairing.test.ts`（Runner fixtureの新規初期fieldのみ）
- `tests/unit/awop-05-02-runner-registration.test.ts`（Runner fixtureの新規初期fieldのみ）
- `tests/integration/awop-07-12-r6-runner-authentication.test.ts`（既存接続経路への最小更新）
- `tests/integration/runner-availability.test.ts`
- `tsconfig.control-plane-tests.json`
- `.github/workflows/ci.yml`（必須DBテストの収録のみ）

Scope不足や共有契約の矛盾は変更前にCoordinatorへ報告。他者差分・既存R30／Repository解除のBootstrap配線を保持。Protocol Repositoryや依存Package更新、実ユーザーDB reset、Runner実操作、Commit／Push／PRは対象外。

## 受け入れ条件

- [x] 固定契約・Owner認証・CSRF・Device権限と永続意思／設定完了が成立し、初回同意／手動停止／再開が区別される
- [x] 初回完了だけではAVAILABLEにせず、現在のSession照合成功だけが自動有効化する。追加Repository／再接続／再送が手動停止を上書きしない
- [x] 実DBで保存・再生成後の手動停止維持、PAUSE対RECONCILE／Claim競合、古いVersion／Session／Generation／資格失効／Grant取消し／所属離脱を検証する
- [x] 加算的Migration・型検査・対象テスト成功、Cancel cleanupなど既存安全Gateを迂回しないEvidenceを示す

専用awop_testだけを使用し開発DBをresetしない。HostのDB／環境事故はIN_PROGRESSで必要GateをCoordinatorへ引き渡す。

## attempt-01からの継続

Hostに専用DBのTEST_DATABASE_URLが渡らず、Codexは開始されなかった。業務Blockerではなく環境事故としてIN_PROGRESSを維持する。Profile noneで実装・局所検証を開始し、DB／Migration／競合テスト自体と実行条件を必ず用意する。Coordinatorが既存専用awop_testで必須DB Gateを実行する。DB未実行は明示し、Mockで代替しない。Sessionを再起動しない。

## attempt-02レビューと継続

partial ReportとAPI・受領意思module・再接続PAUSED化・加算的Migrationの差分を確認して回収。Scope不足の二つのUnit fixtureを上記Scopeへ追加する。receiptIntent UNCONFIGURED／setupCompletedAt nullを既存Runner fixtureへ追加し、typecheck:control-plane-testsと影響するUnit検証を完了する。既存成功済みProductionの検証を不要に繰り返さない。Coordinatorが並行して専用awop_testのMigration／必須DB検証を担当し、失敗があれば本Ticketの修正へ返す。npm run check全体は最終統合Snapshotの担当であり、局所fixture修正ごとの反復は不要。

## attempt-03回収と実DB Gateの修正

fixture二箇所の6行追加を確認してcompleted Reportを回収。型検査と29 Unit成功を確認。Coordinatorの専用awop_test Migrationは成功、R35／R6の実DB9件は6 pass／3 fail／skip 0。初回設定→Session照合、手動停止維持／再開待ち、古いVersion／Session／Generation／Heartbeat、PAUSE対RECONCILE、失効競合、R6接続の6件は成功。

失敗はtests/integration/runner-availability.test.tsのfixture問題。権限・失効ケースはRunner DISABLEDを保存し、既存runners_status_check（PAUSED／AVAILABLE／OFFLINE／REVOKED）に違反して否定検証へ到達していない。DBが実在するREVOKEDケースと資格・所属・Grantなどを検証し、存在しない永続状態をfixtureへ作らない。DB制約を緩めるMigrationは追加しない。DISABLEDの防御分岐を検証するなら既存UnitのMockで行う。

Claim両順序／Cancel cleanupの二件はdeleteFixtureでproject_automation_settings_project_id_fkeyに違反。Production bootstrapが合成Projectに作るProjectAutomationSettingsをProject削除前に、対象Project ID限定でcleanupする。DB resetや他fixtureの削除は禁止。cleanupが元のassertionを隠している可能性もあるため、修正後の三ケースをCoordinatorが再実行する。失敗の原因がProductionにあれば同Ticketで修正し報告する。成功済み六ケースとProduction不変なら全九件を繰り返さない。

## attempt-04回収と再検証

Reportと非法状態除去・対象Project限定cleanupの差分を確認して回収。Coordinatorは専用DBの三ケースだけ再実行し、0 pass／3 fail／skip 0。ProductionとMigrationは不変。cleanup違反は解消したが、次の未確認を解消するまでIN_PROGRESSを維持する。

- 権限・失効テストの期限切れfixtureでexpiresAtをnowへ変えているが、発行時issuedAtもnowのためrunner_device_credentials_state_check（expiresAt > issuedAt）に違反。issuedAt < expiresAt <= 認証clockとなる合法fixtureへ修正し、期限切れの401へ実到達させる。制約は変更しない。
- Claim両順序／Cancel cleanupはclaimTaskInTransactionがCLAIM_RESERVATION_INELIGIBLEで拒否し、成功Claim／cleanup確認へ到達していない。既存eligible fixture・isEligibilityInput／evaluateTaskReceiptEligibility／selection binding照合と比較し、入力不足・矛盾を特定する。eligibility helperをunknown＋二重castで通さず、可能な範囲でEligibilityInputとして型検査し、合法なfixtureが受領条件を満たすことを入口で検証する。Admission／認可／安全GateやProductionを安易に緩めない。修正した三ケースだけCoordinatorが再検証する。

今回logはGit対象外acceptance-artifacts/AWOP-05-10-R35/attempt04-db-tests.logへowner-only保持。秘密値・Raw Log・ローカル絶対Pathを外部Evidenceへ転載しない。

## attempt-05回収と再検証

partial Reportを回収し、期限切れfixture、永続Conflict Decisionの実fixture作成、型付け修正を確認。専用DB三件再実行は1 pass／2 fail／skip 0。資格・所属・Grant・Repository・Runner失効ケースは成功し、先行六件と合わせ七件の必須Evidenceを確認。Production／Migrationは不変。

残るClaim／Cancel cleanup二件はfixtureのmapNode.create時にmap_nodes_repository_scope_check違反。REPOSITORY_CODE_GRAPHのMap Nodeには既存制約に適合するRepository scopeが必要だが、現fixtureのrepository_idがnull。Map Version／Node／TaskImpactを既存実DB fixtureと照合し、対象の同じRepositoryを設定して合法な永続Conflict Decisionとする。型だけでDB実制約を代替しない。DB制約変更・reset・受領Gate緩和は禁止。修正二ケースだけCoordinatorが再検証する。

## attempt-06回収・DB Gate完了と最終引渡し

partial Reportと同一RepositoryのMap Node scope一行修正を確認して回収。Coordinator専用awop_testで残るClaim両順序／Cancel cleanup二件を再実行し2 pass／0 fail／skip 0、最終assertionまで到達。先行六件＋attempt-05の失効ケース一件＋本二件で必須九件の成功を確認。Production／Migrationはattempt-02から不変。Migration・認可・永続化・競合・取消整理Gateは実DBで確認した。logはowner-only acceptance-artifacts/AWOP-05-10-R35/attempt06-db-tests.logへ保持。

WorkerはこのCoordinator確認を引継ぎ、最終Source／Scopeと引渡し情報を読み取りで確認してcompleted Reportを返す。新しい製品変更、同じ成功済みTestの反復、DB接続や外部操作は不要。前回partialの唯一の残件である専用DB確認が解消したことを、Worker自身の実行結果と区別して明記する。既存Bootstrapの他者配線を保持する統合はCoordinatorが担当する。

## Coordinator受入確認

attempt-07 completed Reportを回収しSource不変を確認。API／永続化／認証・CSRF／Session／手動停止維持と既存安全Gate、実DB必須九件、型検査・局所Unit・LintのEvidenceを照合し、本Ticketの四ACを確認した。通常Checkout統合とR36／R37実結合・R38配布は別Gateとして残し、製品全体の完了とは扱わない。Commit／Push／外部公開、実ユーザー状態変更なし。
