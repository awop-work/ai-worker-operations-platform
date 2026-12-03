# AWOP-09-04-C1-I1: Human Gate Browser API・固定DTO

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 種別：C1 Integration Follow-up
- 対応要件：`requirements/07-conflict-and-gates.md` 12.4、`requirements/09-interface-and-artifacts.md` 14.1、15.1、15.2
- 対応AC：AC-11、AC-22
- 親チケット：AWOP-09-04-C1
- 関連親チケット：AWOP-09-04
- 依存：AWOP-07-07-C0、AWOP-07-07-C1、AWOP-07-07-C2、AWOP-09-01（すべてDONE）
- 所有Repository：`awop-control-plane`

## 目的

既存のHuman Gate Domain、認可、決定／再提出Repositoryを、Web BrowserがSession Cookieで利用するProject-scopedな同一Origin APIのRoute／Read／固定安全DTO境界として実装し、AWOP-09-04-C1のInbox／判断／差し戻し／再提出／再エスカレーション画面を推測なしで実装できる契約を固定する。

## Write Scope

- `src/app/api/projects/[projectId]/human-gates/route.ts`（Project-scoped Human Gate一覧GETだけ）
- `src/app/api/projects/[projectId]/human-gates/[humanGateId]/route.ts`（対象Gateの操作POSTだけ）
- `src/app/api/projects/[projectId]/human-gates/route-input.ts`（Browser入力の固定判別Unionと厳格な入力検証だけ）
- `src/app/api/projects/[projectId]/human-gates/route-serialization.ts`（Human Gateの安全なBrowser DTO投影だけ）
- `src/control-server/persistence/human-gate-read-repository.ts`（既存Human Gate SchemaをProject Scopeで読むRead Port／Prisma Adapterだけ）
- `tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts`
- `tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-04-C1-I1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

上記以外のPath、または既存のHuman Gate Domain／認可／決定Repository／再提出Repositoryの変更が必要になった場合は実装を広げず、`partial` Reportで理由と必要な先行境界を返す。Process-owned Compositionへの接続は[AWOP-09-04-C1-I2](./AWOP-09-04-C1-I2-human-gate-browser-composition.md)のWrite Scopeとし、本Ticketでは変更しない。共有Worktreeに存在する他Ticketの既存差分は変更・削除・今回のCommitへの混入を行わない。

## 固定するBrowser契約

- `GET /api/projects/{projectId}/human-gates` は既存のSession Cookie、Project Scope、`PROJECT_VIEW`認可で一覧を返す。Responseは `{ "gates": HumanGateBrowserItem[] }` のみとし、現在SessionのUserが承認者であるGateを先に並べ、その後は既存の開設順を維持する。
- `HumanGateBrowserItem` は `schemaVersion`、`humanGateId`、`projectId`、`taskId`、`status`、`judgmentTarget`、`choices`、`evidence`、`currentApproverId`、`history`、`openedAt`、`closedAt`、`returnRequirements`、`version` の固定Fieldだけを持つ。`judgmentTarget`、EvidenceのValue、履歴の文字列は検証済みの安全なJSON／Textだけを投影し、Secret、Credential、Raw Log、Command出力、Local Path、未加工の永続Reasonは返さない。
- `POST /api/projects/{projectId}/human-gates/{humanGateId}` はCSRF検証後、次の判別入力だけを受け付ける。`APPROVE`／`REJECT`は`expectedVersion`と`comment`、`RETURN`はそれらに加えて`missingInformation`、`requiredWork`、`requiredEvidence`、`resubmissionCondition`、`ESCALATE`は`targetApproverId`、`RESUBMIT`は`evidence`と`resubmissionConditionSatisfied: true`を必須とする。`projectId`、`actorId`、`actorRole`、権限、Gate状態はBrowser入力から受け取らない。
- 操作は既存の`HumanGateDecisionRepositoryPort`／`HumanGateResubmissionRepositoryPort`へ委譲し、Session User、Project Scope、`TASK_EXECUTE`、Membership、現在承認者、Restore Generation、`expectedVersion`をServer側で束縛する。`RESUBMIT`は同じHuman Gate IDを再利用し、条件付き承認、新しいGate、Adminによる強制担当者変更、自動承認を追加しない。
- 成功時は既存の安全DTOで更新後のGateと操作結果を返す。入力不正、CSRF拒否、Project／Membership／Approver拒否、既存状態遷移拒否、Version競合、Store unavailableは既存RouteのFail-closedなHTTP／安全Code境界へ写像し、内部Stack、SQL、Raw Reason、Secretを返さない。

## 対象

- [x] 既存Human Gate rowをProject／Gate IDへ束縛して読むRead Portと安全な一覧Projectionを追加する
- [x] 同一Originの一覧GETとGate操作POSTのRoute factory／依存関係境界を既存Auth／CSRF／Project authorization Contractで利用できる形にする
- [x] APPROVE、REJECT、RETURN、ESCALATE、RESUBMITを既存Repositoryへ正確に写像し、更新後DTOを返す
- [x] Browser APIの正常系、Project／Membership／Approver境界、CSRF、stale Version、同じGate IDの再提出をUnit／専用`awop_test` Integrationで検証する

## 対象外

- AWOP-09-04-C1のWeb画面、Browser API Client、UI Testの変更
- Human Gate Domain、認可規則、TaskのWAITING状態機械、決定／再提出Repositoryの業務規則変更
- 新しいSchema／Migration／外部API Token／Runner／Protocol、Project Adminによる強制担当者変更
- Routeからの直接DBアクセス、永続Reasonのそのままの公開、条件付き承認、自動承認／自動解除／期限切れ処理
- `AWOP-09-04-C1`または`AWOP-09-04`のTicket status、`EXECUTION_ORDER.md`、親Web PRへの直接変更

## 受け入れ条件

- [x] Project参加者の一覧GETが、現行Human Gateの現在承認者、判断材料、選択肢、履歴、差し戻し条件、Versionを固定DTOとして返し、Project外／未参加User／不正Reason／未提供Storeでは存在や内部値を推測できない
- [x] 一覧GETはGET対象とAudit、Task、Gate、Decisionの状態を変更せず、同じProject内のGateだけを返す
- [x] 承認者以外、`TASK_EXECUTE`権限を持たないUser、Inactive／退出Member、別ProjectのGate、非OPEN／stale Versionの操作をServer側で拒否する
- [x] APPROVE／REJECT／RETURN／ESCALATEが既存の同じHuman Gate状態遷移とAudit／Concurrency境界を通り、条件付き承認を受け付けない
- [x] RETURN後のRESUBMITが必要なEvidenceと再提出条件を検証し、同じGate IDをOPENへ戻す。Task完了やBrowser側の表示だけで承認・解除しない
- [x] Browser入力に含まれないSession User、Project Scope、認可、Membership、Restore GenerationをServer側で確定し、ResponseとErrorにSecret、Credential、Raw Log、Command出力、Local Pathを含めない
- [x] AWOP-09-04-C1のWeb adapterが追加Endpoint／DTO推測なしでこの契約を利用できるRoute境界になっており、Process-owned Composition接続をI2へ引き渡せる

## 検証

- [x] Unit Test：固定入力、unknown／extra field拒否、安全DTO投影、Project binding、状態／Version／Approver拒否、全5操作のRepository写像
- [x] 専用`awop_test` DB Integration：一覧GET、各操作、RETURN→同じGate IDのRESUBMIT、Audit／Version／Project Scopeの結果
- [x] CSRF、未認証、未参加／Inactive Member、権限なし、別Project、stale Version、Store unavailable、不正JSON／不正Reasonの否定系
- [x] 対象Typecheck、対象Lint、`npm run db:validate`、`git diff --check`

## 実装メモ

既存Routeの`authenticate`、Project authorization、CSRF、`readProduction...Dependencies`、Fail-closed Response規則を再利用する。GETは読み取り専用Read Portを使い、POSTは既存のTransactional Repositoryへ委譲する。DTOのFieldと入力判別はRoute境界に固定し、Control PlaneのDomain／PersistenceへBrowser固有の状態や権限判定を持ち込まない。専用DB GateをSkipで終えず、Coordinatorが同一Snapshotで実DB Evidenceを確認する。

## Coordinator開始ゲート（2026-09-17）

- `AWOP-07-07-C0`、`C1`、`C2`はHuman GateのDomain、承認者／再提出、認可／Repository raceを`DONE`として受入済みであり、`AWOP-09-01`も本番Compositionを`DONE`として受入済みである。
- `AWOP-09-04-C1` attempt-01の`partial` Reportで、UIから利用できる同一Origin Human Gate GET／POST APIと固定DTOが未提供であることを確認した。C1のWrite Scopeは新Endpoint／DTOを禁止しているため、欠落境界をこのIntegration Follow-upへ分離する。
- C1-I1は`awop-control-plane`所有で、C1のWeb画面Scope、C2のProject／Runner設定Scope、AWOP-09-03-C0-I1の共有Composition Scopeと重複しない。Route／Read／DTO受入後にCoordinatorがI2へ引き渡し、I2受入後にC1を`none`／`web`で再Dispatchする。C1-I1／I2専用PRは作成しない。
- 実行開始時の共有Worktreeにある他Ticketの既存差分は予約対象外として保持し、C1-I1のReport／Commit／受入差分へ混在させない。Transportの`UNAVAILABLE`表示は停止理由にしない。

## Coordinator回収記録（2026-09-17、attempt-01）

- Runtime RootのWorker-1 Reportを確認し、`_collect AWOP-09-04-C1-I1`で`REVIEW / partial`として回収した。Human Gate一覧／操作Route、厳格入力、固定安全DTO、Project-scoped Read AdapterとUnit／Integration Testの変更Pathが報告された。
- Unit 6/6、対象Typecheck、Control Plane Test Typecheck、Lint（既存Warning 2件）、`npm run db:validate`、`git diff --check`は成功した。専用`awop_test` IntegrationはDB未有効のためLoad後Skipであり、full Web Typecheckの生成Client wrapperは共有Permission Errorとなったが、直接TypeScript検査は成功している。
- 専用`awop_test`の非Skip Integration Evidenceが未取得のため、I1は`IN_PROGRESS`を維持する。推測で完了扱い／`_accept`／`_block`にはせず、専用DBを有効化して対象Integrationを再実行する。

## Coordinator回収記録（2026-09-17、attempt-02）

- Runtime RootのWorker-1 Reportを確認し、`_collect AWOP-09-04-C1-I1`で`REVIEW / blocked`として回収した。Worker Hostの`local-test-db`環境プロファイルが利用不可または安全でない状態で、Codex実行前に停止しており、変更Pathと製品検証はない。
- これはTicket固有の外部／前提条件Blockerではなく、再試行可能な実行環境エラーである。`_block`は実行せず、I1を`IN_PROGRESS`のまま保持する。

## Coordinator DB Gate（2026-09-17）

- `local-test-db`自体が未使用だったわけではなく、今回のWorker Host attempt-02では、そのプロファイルへ渡す起動時の専用DB設定が成立しなかった。過去の利用実績と矛盾しないため、I1を`_block`にはしない。
- Coordinatorは既存のローカル設定から開発DBとテストDBの識別子だけを確認し、認証情報を出力・保存せず、子プロセスの`DATABASE_URL`／`TEST_DATABASE_URL`を専用のloopback `awop_test`へ明示的に束縛した。開発DBへ向く値はこの検証へ渡していない。
- 専用`awop_test`をFresh SchemaへResetしてMigration 00〜37を適用後、I1の専用Integrationを`RUN_DATABASE_INTEGRATION=1`で非Skip実行した。結果は4/4 passed、failed 0、skipped 0、todo 0で、一覧のProject Scope、RETURN→同じGate IDのRESUBMIT、stale Version拒否、別Project非漏洩を確認した。Test側のFixture cleanupも完了している。
- `npm run db:test:reset`のwrapperはこのWorktreeの固定`node_modules/.bin/prisma`解決でDB操作前に失敗したため、同じ専用DBを明示した`npm exec --offline -- prisma migrate reset --force --skip-seed --schema=prisma`でGateを実施した。これは製品コードの失敗ではない。
- I1はWorker attempt-01の実装差分、Coordinator DB Gate、次の静的再検証を同じSnapshotで突き合わせてから受入判定する。現時点の状態は`IN_PROGRESS`を維持する。

## Coordinator回収記録（2026-09-17、attempt-03）

- Runtime RootのWorker-1 Reportを確認し、`_collect AWOP-09-04-C1-I1`で`REVIEW / completed`として回収した。変更PathはI1の7 Pathだけで、attempt-02の実行環境停止後に追加された製品外のScope変更はない。
- Worker-1は追加のSession shape、空Evidence、Read時のGate ID再束縛、nullable commentの安全投影をI1 Scope内で確認・補正した。Compiled target Unit 9/9、TypeScript、対象Lint、`npm run db:validate`、`git diff --check`は成功した。LintのWarning 2件は本Ticket外の既存Warningである。
- 専用`awop_test`の非Skip DB GateはCoordinatorが同じSnapshotで実行済みで、4/4 passed、failed 0、skipped 0、todo 0、Fixture cleanup完了を確認した。Unitで全5操作のRepository写像、DBで一覧／Project Scope／RETURN→同じGate IDのRESUBMIT／Audit／Version／stale／別Project境界を確認し、既存Decision／Resubmission Repositoryの状態遷移・Concurrency検証を引き継ぐ。
- `npm run typecheck:web`相当のwrapperは共有generated-client permission errorが残るが、直接TypeScript検査は成功している。Process-owned CompositionはWrite Scopeどおり`AWOP-09-04-C1-I2`へ引き渡す。I1の受入条件と検証Evidenceを満たしたため、Coordinatorは`_accept AWOP-09-04-C1-I1`を実行する。
