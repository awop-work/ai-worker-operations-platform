# AWOP-09-04-C2-I1: Project／Runner設定Read API・固定DTO

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（C2の既存Web差分と重複計上しない）
- 種別：C2 Integration Follow-up
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、15.3、16.1、`requirements/13-decisions.md` B-05、B-06
- 対応AC：AC-06、AC-13、AC-17、AC-19、AC-20、20.1共通安全確認
- 親チケット：AWOP-09-04-C2
- 関連親チケット：AWOP-09-04
- 依存：AWOP-09-04-C2（既存Web adapterの必要項目）、AWOP-02、AWOP-09-01
- 所有Repository：`awop-control-plane`

## 背景

AWOP-09-04-C2のattempt-02で、Project／Repository／Provider／Runner設定画面と同一Origin adapterは実装された。しかし、現行Control PlaneにはProject-scopedなRepository／Provider設定Read APIがなく、Runner配布Metadata／Downloadの承認済みServer Read境界も確認できないため、該当部分を`unavailable`として返している。C2のWrite ScopeはControl Plane API、Domain、認証・認可、Schema／Migrationを変更しないため、不足境界をC2へ混ぜず本Follow-upで扱う。

## Write Scope

- `src/app/api/projects/[projectId]/settings/route.ts`（Project設定Read-only GETのRoute factory／HTTP境界だけ）
- `src/app/api/projects/[projectId]/settings/route-input.ts`（Path／Query／固定入力の検証だけ）
- `src/app/api/projects/[projectId]/settings/route-serialization.ts`（固定安全DTOとFail-closed Error mappingだけ）
- `src/control-server/persistence/project-settings-read-repository.ts`（既存Project、Repository、Runner binding、Provider permission Read PortをProject Scopeへ束ねるRead-only adapterだけ）
- `tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts`
- `tests/integration/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-04-C2-I1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

`src/auth/server-bootstrap.ts`、`src/auth/server-runtime-owner.ts`はAWOP-09-03-C0-I1およびAWOP-09-04-C1-I2の共有Composition Scopeと重複するため変更しない。Process-owned Compositionへの接続が必要になった場合は実装を広げず、`partial` Reportで必要な接続点を返す。共有Worktreeに存在する他Ticketの差分は変更・削除・今回のCommitへの混入を行わない。

## 目的

Project参加者が、Session CookieとProject Scopeを保ったまま、既存のProject／Repository／Runner／Provider Read Portから設定画面に必要な安全DTOを取得できるようにする。Browser入力、URL上のProject ID、Provider Account、Runner Host情報を認証・認可や公開情報へ昇格させない。

## 対象

- `/api/projects/{projectId}/settings`のGETで、認証Sessionと`PROJECT_VIEW` Project Scopeを確定してからProject設定Readを返す
- RepositoryはProjectに束縛された正規化識別子、基準Branch、状態だけを返し、RepositoryのClone、Credential、絶対Path、Raw Logを返さない
- ProviderはProject側許可とRunner Owner側許可の組だけをToken-freeな`providerId`／`adapterId`と安全な状態へ投影し、Account／Credentialを返さない
- Runnerは既存のProject-scoped binding／registration Read Portから表示名、状態、再接続状態だけを返し、Host名、Local Path、Tokenを返さない
- B-05の現在値、B-06の検証済み配布Metadataを既存の承認済みRead境界から安全に取得できる場合だけ返す。Sourceが存在しない、未検証、未署名、notarization未確認の値は推測せず、明示的な`unavailable`として返す

## 対象外

- Project／Repository／Provider／RunnerのCreate、Update、Revoke、Install、Download、外部Service接続
- 新しいDomain状態、認可規則、Schema／Migration、Provider Account、Runner Token、配布物Upload、署名、notarization
- `src/browser/api-client.ts`、AWOP-09-04-C2のWeb画面／adapter、既存Dashboard／Role／Human Gate Route
- `src/auth/server-bootstrap.ts`、`src/auth/server-runtime-owner.ts`の共有Composition変更
- AWOP-09-03-C0-I1のDashboard Read Model、AWOP-09-04-C1-I2のHuman Gate Composition、Ticket status、README、`EXECUTION_ORDER.md`、main

## 受け入れ条件

- [ ] 未認証、未参加Project、Inactive／退出Member、別ProjectのRepository／Runner／Providerを存在推測なしで拒否する
- [ ] Responseの全`projectId`と各ResourceがURLのProject Scopeへ一致し、不正なRead Port結果はFail-closedとなる
- [ ] DTOはProject、Repository、Provider、Runner、B-05／B-06の各Resource状態を固定Fieldだけで返し、利用可能な値と未取得／Unavailableを区別する。推測値、ダミー値、空配列による成功偽装を行わない
- [ ] GETはProject、Repository、Runner、Provider permission、Audit、Taskその他の状態を変更しない
- [ ] Provider Account、Credential、Token、Secret、絶対Path、Raw Log、Command出力、内部Stack、SQL、Local PathをResponse／Errorへ含めない
- [ ] Project AのSession／許可がProject Bの設定Readへ使われず、Repository／Runner／Providerの各Project境界を専用Unitと専用`awop_test` Integrationで検証する
- [ ] Process-owned Composition未接続時は誤って本番成功を返さず、I2へ接続に必要な固定Dependencyを明示した`partial` Reportを返す

## 検証

- [ ] Unit Test：Session／`PROJECT_VIEW`／Project Scope、固定DTO、Resource状態、不正Read Model、Fail-closed、不開示境界
- [ ] Integration Test：専用`awop_test` DBで正常系、未参加／越境／不在の否定系、Read-only不変性をskipなしで検証する
- [ ] `npm run db:validate`
- [ ] 対象Typecheck、対象Lint、`git diff --check`

## 実装メモ

既存のProject／Repository／Runner／Provider Read Portを組み合わせ、RouteからPrisma Clientや環境値を直接参照しない。Repository表示名が永続化されていない場合は、承認済みの正規化識別子を明示された表示値として使えるか確認し、意味が変わる推測ラベルは作らない。B-05現在値やB-06配布Metadataの安全なSourceがない場合は、C2の画面が既に持つFail-closedの`unavailable`表示を維持する。必要なDomain／Persistence境界が未提供なら、新しい業務規則やSchemaを追加せず不足をReportする。

## Coordinator開始ゲート（2026-09-17）

- AWOP-02、AWOP-09-01、およびC2が利用する既存Project／Runner／Providerの受入済みRead Portを確認した。AWOP-09-04-C2 attempt-02はUI／adapterの実装と局所Validationを完了しているが、承認済み設定Read APIが未提供であるため、C2を`DONE`へ繰り上げる根拠にはしない。
- 本TicketはC2の禁止Scopeを拡張せず、Control PlaneのRead-only Route／DTO／adapterだけを所有する。Human Gate Browser APIはAWOP-09-04-C1-I1で`DONE`、共有CompositionはAWOP-09-04-C1-I2およびAWOP-09-03-C0-I1が所有するため、三者のPathを重複させない。
- Worker-1〜3が`IDLE`であることを確認し、`none`／`control-plane`でDispatch可能と判定した。専用DBはCoordinatorが同一Snapshotで補完する。Transportの`UNAVAILABLE`表示は停止理由にしない。

## Coordinator回収記録（2026-09-17、attempt-01）

- Worker-1のReportをRuntime Rootから確認し、`_collect AWOP-09-04-C2-I1`で`REVIEW / partial`として回収した。変更PathはRoute入力、固定DTO／Error serializer、Project settings Read adapter、専用Unit／Integration Testの6個で、TicketのWrite Scope内に限定されている。
- TypeScript 3構成、対象Lint、compiled Unit 5/5、`npm run build:control-plane-tests:compiled`、`npm run db:validate`、`git diff --check`は成功した。一方、専用Integrationは環境未設定により1件skipで、`npm run typecheck:web`はPrisma Client生成時の環境EPERMで実行できなかった。Workerの直接TypeScript検査は成功している。
- Process-owned Compositionへの接続が未実施で、本番GETは安全にUnavailableのままである。B-05／B-06の承認済みSourceも未提供のため、推測値は返さない。未充足ACが残るためTicketは`IN_PROGRESS`を維持し、`_accept`／`_block`は実行しない。
- 次の接続は既存の`AWOP-09-04-C1-I2`が所有する共有Compositionへ固定Dependencyを登録し、専用`awop_test` Integrationをskipなしで再実行する。C1-I2は`AWOP-09-03-C0-I1`の`server-bootstrap` Scope解消後まで`BACKLOG`で保持する。

## Coordinator補完検証（2026-09-17）

- Worker Reportの専用Integration skipを、Coordinator環境の専用loopback `awop_test`で再実行した。Session／Project Scope、越境拒否、Repository／Runner／Provider境界、Read-only不変性を含む対象Integrationは`1 passed / 0 skipped`で完了し、テスト用一時Schemaの残留もない。
- 実行環境では生成済みPrisma CLIの実行リンクが欠けていたため、既存依存物から検証中だけ復元し、検証後に撤去した。製品ソース、Package lock、開発用DBは変更していない。
- これによりC2-I1固有の未充足Validationは解消した。Process-owned Composition未接続は本Ticketの対象外で、ACどおりI2へ固定Dependencyを引き渡す。Coordinatorは同じTicketを再Dispatchし、Workerの`completed` Reportを回収してから`_accept`する。

## Coordinator最終受入記録（2026-09-17、attempt-02）

- Runtime Rootの`worker-1` Report（`attempt-02`、`outcome=completed`）とSummaryを確認し、attempt-01と同じ6 Pathの既存差分を再利用して追加変更がないことを確認した。Control Plane側のCommit `008c484`はTicketのWrite Scope 6 Pathだけを含み、親AWOP-09-04の単体PRへ集約されている。
- WorkerのTypeScript、対象Lint、Prisma schema validation、Unit 5/5、compiled Unit 5/5、`git diff --check`を確認した。Worker環境では専用DB未設定によりIntegrationがskipだったが、Coordinator補完検証で同一Snapshotの専用loopback `awop_test` Integrationを`1 passed / 0 skipped`として実行済みであり、一時Schema残留もない。
- Process-owned Compositionへの接続はTicket対象外のI2境界であり、未接続を本番成功として扱わないFail-closed条件を維持している。以上により本TicketのAC／Validationを受入し、`_accept AWOP-09-04-C2-I1`を実行して`DONE`へ遷移した。I2のComposition接続は後続Ticketで扱う。
