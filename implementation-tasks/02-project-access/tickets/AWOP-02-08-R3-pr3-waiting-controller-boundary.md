# AWOP-02-08-R3: PR #3 WAITING連携のRun Controller境界復旧

- 状態：BLOCKED
- 優先度：P0
- 見積もり：5人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（Controller／durable command境界）
- 対応要件：[02 Project、認証、権限](../../../requirements/02-project-access.md) §4.5、[04 Workflow](../../../requirements/04-workflow.md) §7.2、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) §15.1
- 対応ADR：[ADR 0002](../../../docs/adr/0002-database-table-definitions.md)、[ADR 0004](../../../docs/adr/0004-correlation-transport-contract.md)
- 対応AC：AWOP-02-08のactive Task安全停止／WAITING連携、20.1共通安全確認
- 親チケット：AWOP-02-08
- 先行Follow-up：AWOP-02-08-R1、AWOP-02-08-R2（ともにDONE）
- 対象PR：#3
- 依存：AWOP-04-02-D0、AWOP-09-02-C0、AWOP-05-09（DONE）

## PR実行Context

- Runtime Repository：`control-plane`
- Integration target：`main`
- Runtime base SHA：`dd4a3339b317c17567fd62015d300e7a489f6a18`
- 対象PR Head：`bd5a1432c8a162cbb08d0c266d706e973ab9e17f`
- PR Head Branch：`migrate/awop-02-08-project-access`
- PR：[ #3](https://github.com/awop-work/awop-control-plane/pull/3)

このFollow-upは、PR #3のproduction Project Access mutationからTask rowへの直接WAITING更新を除去し、Run Controllerとserver-side durable command／integration eventの境界へ戻す。#4／#5のFollow-upとは別Repository内の別Pathを対象にする。元PRのHeadへ反映する前に、Coordinatorが差分、受入条件、PR CIを再確認する。

## レビュー指摘の判定

### High：required-fix（現時点は先行条件待ち）

レビューでは、`PrismaProjectTaskWaitingEventPort.publish()`が`task.updateMany()`で`IN_PROGRESS`から`WAITING`へ直接変更し、STOP_WAITINGのdurableな連携Event／Commandを残さないため、Run Controller境界を迂回していると指摘された。

- `requirements/02-project-access.md` §4.5は、Project退出・権限喪失時にactive Taskを安全に停止してWAITINGへ移し、他Projectへ影響させないことを要求する。
- `requirements/04-workflow.md` §7.2は、Task／Execution、Lease、実行条件、状態遷移をRun Controllerが機械的に管理することを要求する。
- ADR 0002はTask表示状態をTaskの所有状態とし、期待Version・現在ExecutionをControllerが検証して遷移させ、Execution Eventの複製でTaskを更新しないと定める。Lease解放には安全停止確認が必要である。
- ADR 0004はControl Server／Run ControllerをTask状態の所有者とし、RunnerやProject Access Portが直接Task状態を確定させない境界を定める。

したがって、レビュー指摘は仕様に照らして有効なrequired-fixである。ただしR1は実Controller／Runner process停止を対象外としており、現行の`AWOP-04-02-D0`と`AWOP-09-02-C0`も未完了である。これらを実装済みと仮定した暫定Portや直接Task更新で閉じることはできないため、Ticketは先行条件が受入されるまで開始しない。

## Blocker判定

- `AWOP-04-02-D0`（Active ControllerとExecution管理）は`TODO`であり、Task／現在Executionの単一Controller所有と失効Execution拒否が未受入である。
- `AWOP-09-02-C0`（Runner Command耐久送信記録）は`TODO`であり、送信前のTransaction-bound durable Command／Outboxが未受入である。
- `AWOP-05-09`のRunner側停止・再接続契約はDONEだが、それだけではControl ServerのSTOP_WAITING発行とRun ControllerのTask遷移所有を代替できない。

上記はWorkerの実行失敗ではなく、現行正式Ticketの未完了先行条件である。依存が受入された後に、Write ScopeとGateを再確認してREADYへ戻す。

## 目的

Project Accessの失効Mutationは、対象Projectのactive Taskごとに現在Execution／Runner実行枠を識別できるtransaction-boundなSTOP_WAITING連携を耐久化し、Run Controllerが安全停止確認・Version検証・WAITING遷移を行う構成に戻す。表示だけがWAITINGで旧Executionが実行可能な状態を残さない。

## Write Scope

- `src/control-server/project-access/project-access-mutation.ts`
- `tests/unit/awop-02-08-project-access-handoff.test.ts`
- `tests/integration/awop-02-08-project-access-production.test.ts`
- `implementation-tasks/summaries/AWOP-02-08-R3/`（CoordinatorがReportからmaterializeするSummary）

Run Controller／Command Outboxの契約実装自体が必要になった場合は、このScopeへ勝手に追加せず、所有Ticketを確認してCoordinatorへ返す。Prisma Schema／Migration、`AWOP-04-02-D0`または`AWOP-09-02-C0`の本体、Runner process本体、UI、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。

## 対象

- [ ] ProductionのWAITING連携PortからTask rowの直接`updateMany`による状態確定を除去する
- [ ] 対象Taskの現在Execution、Runner session／generation、Project contextを含むSTOP_WAITINGのdurableなCommand／Integration Eventを、Project Access Mutationと同一Transaction境界へ接続する
- [ ] Run Controllerが安全停止確認、期待Version／現在Executionの検証、Task WAITING遷移、Lease／実行枠の解放を所有する契約へ接続する
- [ ] 同じEvent／Command IDと同じDigestのReplayは副作用を増やさず、異なる内容のConflictは拒否して部分状態を残さない
- [ ] 権限失効後に旧Executionが継続可能な状態へ残らないことを、active Executionを含む回帰Fixtureで確認する

## 対象外

- `AWOP-04-02-D0`のRun Controller本体、`AWOP-09-02-C0`のdurable outbox本体の先行実装
- Runner processの実装、Transport／Session、Schema／Migrationの新規設計
- Project Access以外の認可、UI、横断E2E、PRのMerge

## 受け入れ条件

- [ ] ProductionのProject Access PortがTask表示状態を直接変更せず、Run Controllerが消費できるdurable STOP_WAITING境界を使う
- [ ] STOP_WAITINGのCommand／EventがTask、現在Execution、Runner session／generation、Project context、Operation／Digestを失わず、関連するMembership／RBAC変更と同一Transactionでcommitまたはrollbackされる
- [ ] 正常系で安全停止確認後だけ旧Executionを継続不可にし、TaskをWAITINGへ遷移し、Lease／実行枠を解放する
- [ ] Replay、異なるPayloadのConflict、Version／Execution競合、callback失敗／rollbackを回帰し、重複副作用と部分的な権限状態を残さない
- [ ] 対象Project以外のTask、Membership、Runner Binding、Executionを変更しない
- [ ] 変更がWrite Scope内で、対象Unit／DB・API Integration、Typecheck、ESLint、`git diff --check`に成功する

## 検証

- [ ] Project Access handoff Unitで、直接Task更新がないこと、Command／EventのReplay／Conflict／Version競合を確認する
- [ ] 専用`awop_test`のproduction composition DB／API Integrationで、active Execution／Leaseを含む安全停止、旧Execution継続拒否、rollback、他Project不変を確認する
- [ ] Run Controller／Command Outboxの所有Ticketが提供する局所Contract Testを受入Evidenceとして参照する
- [ ] 変更対象Typecheck、ESLint
- [ ] `git diff --check`
- [ ] 対象PR HeadのPR CIでRepository-wide Gateを確認する

## Evidence

- 現時点の判定：High required-fix。PR #3 Head `bd5a1432`のレビュー本文、`requirements/02-project-access.md` §4.5、`requirements/04-workflow.md` §7.2、ADR 0002／0004を照合した。
- Blocker：`AWOP-04-02-D0`と`AWOP-09-02-C0`が未受入。Blocker解消後にWorker Report、実差分、AC、局所Validation、PR CIを追加する。
