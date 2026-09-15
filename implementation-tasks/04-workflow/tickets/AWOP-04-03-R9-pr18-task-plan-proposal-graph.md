# AWOP-04-03-R9: PR #18 Task Plan proposal graph correction

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（Task Plan proposal graph／server-owned参照）
- 対応要件：`requirements/04-workflow.md` §7.3、§7.8、`requirements/10-deployment-and-quality.md` §18.2、`requirements/13-decisions.md` A-20
- 対応AC：AWOP-04-03 AC-01、AC-03、AC-19、D2「重複提案を重複Taskへ変換しない」
- 親チケット：AWOP-04-03
- 先行Follow-up：AWOP-04-03-R8（DONE）
- 受入Evidence依存：AWOP-04-03-R13（R9 Integration Testのfresh typecheck／compiled artifact）
- 対象PR：[Control Plane #18](https://github.com/awop-work/awop-control-plane/pull/18)
- 対象Head Branch：`codex/awop-04-03-parent-pr`
- 所有Repository：`awop-control-plane`
- 依存：AWOP-04-02-D2、AWOP-04-03-D2、AWOP-04-03-R6、AWOP-04-03-R8（すべてDONE）

## 目的

`TASK_PLAN` Proposal内で新規作成するTask identityと、すでにServerに存在するTaskへの参照を分離する。Proposal graph内の新規Taskをstrict validationで正しく解決し、検証成功後に既存のTaskPlanRepositoryで一度だけ保存する。

## 修正判断

現行Headのstrict server-reference validationは、`payload.tasks[].taskId`と`dependsOnTaskIds`をすべて既存Taskとして`readTask()`へ渡している。`SupervisorProposalTask.taskId`はoptionalで、TaskPlanRepositoryは`prepared.taskId ?? taskIdFactory()`により新規Task IDを受け付けるため、明示IDを持つ新規Task Aと、Aへ依存する新規Task Bを含む正常なPlanを`NOT_FOUND`として拒否している。これはSupervisorがTaskを作る判断を担う§7.3とTask Plan保存契約に反するため、R8を再オープンせず本Follow-upで修正する。

## Write Scope

- `src/control-server/request/supervisor/supervisor-proposal-validation.ts`
- `src/control-server/persistence/task-plan-repository.ts`（保存入力または依存関係接続の追加が必要な場合だけ）
- `tests/unit/awop-04-03-r9-task-plan-proposal-graph.test.ts`
- `tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts`

実装時はこのRepository相対Pathの範囲だけを変更する。R8のServer-owned境界、R6のReservation／Prisma Schema、R7のReconciliation、CI Workflow、Runner／Protocol、UI、main、PR Merge／Pushは変更しない。`task-plan-repository.ts`の追加変更が不要なら触れない。追加Pathが必要な場合は理由と必要Pathを`partial` Reportの`followup_requests`へ返す。

## 対象

- [x] Plan内で明示されたTask IDをproposal-localな新規Task nodeとして一意性検証する
- [x] `dependsOnTaskIds`が同じProposal内の新規nodeなら内部参照として解決し、既存DB Taskの読込を要求しない
- [x] Proposal graph外の依存IDだけをProject-scopedなServer-owned Task readerで再読込し、欠落・越境・identity不一致を拒否する
- [x] 既存Task Planを更新するProposalでは、Plan identityと既存Server-owned Task参照の検査を維持する
- [x] strict validation成功後、明示IDを持つ新規Task AとAへ依存する新規Task Bを含むPlanをTaskPlanRepositoryで一度だけ保存する

## 対象外

- R8の一般Proposal boundary、Claim／Gate／Snapshot／Version検証
- Reservationの永続化、Task handoff、再起動Reconciliation、CI Workflow、Prisma Schema／Migration
- Supervisor prompt、Conflict Engine、Human Gate、Runner／Protocol、UI

## 受け入れ条件

- [x] 新規Task A／BがDBに存在しなくても、Aへ明示`taskId`を付け、Bの`dependsOnTaskIds: [A]`を含む`TASK_PLAN`がstrict validationを通る
- [x] Proposal内の重複Task ID、自己依存、循環、存在しないproposal-local依存を理由付きで拒否する
- [x] Proposal graph外の既存Task依存は同一ProjectのServer-owned recordだけを受け付け、欠落・別Project・読込失敗をfail-closedにする
- [x] validation成功後のTask Plan保存は一度だけ行われ、A／BのTask IDと依存関係が保存入力へ正しく渡る。保存失敗時に成功済み扱いへならない
- [x] 既存のTask Plan参照検証、R8の関連回帰、変更対象TypeScript、対象Lint、`git diff --check`が成功する

## 検証

- [x] Unit Test（proposal-local node、内部依存、外部依存、重複／循環／欠落／越境）
- [x] 専用`awop_test` DB Integration Test（子Task未作成のA／B Plan、strict validation後の一度だけの保存、Task件数と依存関係）
- [x] 変更対象TypeScript検査、対象ESLint、`git diff --check`

## Coordinator受入Evidence

- R9 attempt-02: graph validation変更、Unit Test、`npm run typecheck:control-plane-tests`、`npm run typecheck`、`git diff --check`成功。CoordinatorのR9／R8／D1 Unit回帰は21件成功。
- R9 attempt-03: DB fixtureのRequest statusをcanonical `APPROVED`へ修正。R9 Unit 5件、test typecheck/build、対象ESLint、diff check成功。
- Coordinator DB Gate: 専用local `awop_test`をreset後、compiled R9 Integration 2/2成功、fail/cancelled/skipped/todo各0。`DATABASE_URL`のawop_devと`TEST_DATABASE_URL`のawop_testがloopback上で分離していることを実行前に検証。

## 実装メモ

Worker payloadを既存Taskの認可根拠にしない。新規nodeのidentityはProposal graphの一部としてServer側で検査し、graph外の参照だけを既存のProject-scoped readerへ渡す。既存TaskPlanRepositoryのID生成・保存契約を再利用し、不要な互換層や新しいTask状態を追加しない。
