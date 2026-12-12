# AWOP-02-08-R3: PR #3の直接Task更新除去と未実装期間のFail-Closed

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（Controller／durable command境界）
- 対応要件：[02 Project、認証、権限](../../../requirements/02-project-access.md) §4.5、[04 Workflow](../../../requirements/04-workflow.md) §7.2、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) §15.1
- 対応ADR：[ADR 0002](../../../decisions/0002-database-table-definitions.md)、[ADR 0004](../../../decisions/0004-correlation-transport-contract.md)
- 対応AC：AWOP-02-08のactive Task安全停止／WAITING連携、20.1共通安全確認
- 親チケット：AWOP-02-08
- 先行Follow-up：AWOP-02-08-R1、AWOP-02-08-R2（ともにDONE）
- 対象PR：#3
- 依存：AWOP-02-08-R1（DONE）、AWOP-02-08-R2（DONE）、AWOP-02-08-R4（DONE）、AWOP-05-09（DONE）

## PR実行Context

- Runtime Repository：`control-plane`
- Integration target：`main`
- Runtime base SHA：`dd4a3339b317c17567fd62015d300e7a489f6a18`
- 対象PR Head：`df7f0d10905c1332f5f1161470316e626eba8906`
- PR Head Branch：`migrate/awop-02-08-project-access`
- PR：[ #3](https://github.com/awop-work/awop-control-plane/pull/3)

このFollow-upは、PR #3のproduction Project Access mutationからTask rowへの直接WAITING更新を除去し、Run Controllerとserver-side durable command／integration eventの境界を迂回しない未実装期間の安全な扱いを定義・実装する。#4／#5のFollow-upとは別Repository内の別Pathを対象にする。元PRのHeadへ反映する前に、Coordinatorが差分、受入条件、PR CIを再確認する。

## レビュー指摘の判定

### High：required-fix（暫定安全策を先に受入）

レビューでは、`PrismaProjectTaskWaitingEventPort.publish()`が`task.updateMany()`で`IN_PROGRESS`から`WAITING`へ直接変更し、STOP_WAITINGのdurableな連携Event／Commandを残さないため、Run Controller境界を迂回していると指摘された。

- `requirements/02-project-access.md` §4.5は、Project退出・権限喪失時にactive Taskを安全に停止してWAITINGへ移し、他Projectへ影響させないことを要求する。
- `requirements/04-workflow.md` §7.2は、Task／Execution、Lease、実行条件、状態遷移をRun Controllerが機械的に管理することを要求する。
- ADR 0002はTask表示状態をTaskの所有状態とし、期待Version・現在ExecutionをControllerが検証して遷移させ、Execution Eventの複製でTaskを更新しないと定める。Lease解放には安全停止確認が必要である。
- ADR 0004はControl Server／Run ControllerをTask状態の所有者とし、RunnerやProject Access Portが直接Task状態を確定させない境界を定める。

したがって、レビュー指摘は仕様に照らして有効なrequired-fixである。`AWOP-04-02-D0`と`AWOP-09-02-C0`の本体をこのFollow-upで先取り実装はしないが、未実装期間に直接Task更新を残すことも許容しない。暫定期間は、active Taskの安全停止連携が必要なアクセス変更をFail-Closedで拒否し、同一Transaction内のMembership／RBAC／Binding／Browser／Audit変更をcommitさせない。Controller／Outboxが提供された後の正常なSTOP_WAITING連携は、両Ticketの契約を使う後続実装で置き換える。

## 未実装期間の扱い

- `AWOP-04-02-D0`（Active ControllerとExecution管理）と`AWOP-09-02-C0`（durable Command Outbox）は、Controller所有の正常系を提供する将来の契約であり、このFollow-upの着手依存にはしない。
- 両契約が未受入の間、productionのWAITING連携PortはTask rowを更新せず、durableなSTOP_WAITINGを発行したと偽装せず、active Taskが1件でも影響するProject Access変更を一時Unavailable／Rejectedとして失敗させる。
- 失敗はMembership／Role／Permissionの変更、Runner Binding／Browser Accessの失効、成功Audit、Task／Execution／Leaseの状態変更より前に同一Transactionをrollbackさせる。結果として、対象Taskを誤ってWAITINGと表示せず、旧Executionを動かしたまま認可だけを失効させる部分状態を残さない。
- active Taskが影響しない変更は既存のNo-Active-Task／Permission-Retained契約に従ってcommitできる。不明なTask状態、Port未接続、Port実装不備もFail-Closedとする。
- D0／C0の受入後は、このFail-Closed adapterを成功するController／Outbox Portへ置き換える。D0／C0の本体、Schema／Migration、Runner processは本TicketのScopeに含めない。

## 目的

Project Accessの失効MutationからTask rowへの直接WAITING更新を除去する。Run Controller／durable Outboxが未実装の期間は、active Taskの安全停止が必要なアクセス変更をFail-Closedで拒否し、Membership／RBACだけが先に変わる状態、表示だけがWAITINGになる状態、旧Executionが実行可能な状態を残さない。Controller／Outboxの正常系接続は後続Ticketで実装できる境界を保つ。

## Write Scope

- `src/control-server/project-access/project-access-mutation.ts`
- `tests/unit/awop-02-08-project-access-handoff.test.ts`
- `tests/integration/awop-02-08-project-access-production.test.ts`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-08-R3/`（CoordinatorがReportからmaterializeするSummary）

Run Controller／Command Outboxの契約実装自体が必要になった場合は、このScopeへ勝手に追加せず、所有Ticketを確認してCoordinatorへ返す。Prisma Schema／Migration、`AWOP-04-02-D0`または`AWOP-09-02-C0`の本体、Runner process本体、UI、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。

## 対象

- [x] ProductionのWAITING連携PortからTask rowの直接`updateMany`による状態確定を除去する
- [x] D0／C0が未実装の期間に、active Taskを含むProject Access変更を明示的なUnavailable／RejectedでFail-Closedにする
- [x] Fail-Closed時にMembership／Role／Permission、Runner Binding、Browser Access、成功Audit、Task／Execution／Leaseのいずれも永続化しないことを同一Transactionで確認する
- [x] active Taskがない変更は既存のNo-Active-Task／Permission-Retained契約を維持し、不明な状態とPort未接続は成功扱いにしない
- [x] 将来のController／Outbox PortだけがSTOP_WAITINGの成功、Replay、Conflict、Version／Execution競合を所有できる境界を残す

## 対象外

- `AWOP-04-02-D0`のRun Controller本体、`AWOP-09-02-C0`のdurable outbox本体の実装
- Controller／Outbox未実装期間に、直接Task更新で正常系を代替すること
- Runner processの実装、Transport／Session、Schema／Migrationの新規設計
- Project Access以外の認可、UI、横断E2E、PRのMerge

## 受け入れ条件

- [x] ProductionのProject Access PortがTask表示状態を直接変更せず、未実装期間にdurable STOP_WAITINGを発行したと報告しない
- [x] active Taskが影響するLeave／Role／Permission変更は、Unavailable／RejectedとしてFail-Closedになり、Membership／RBAC／Runner Binding／Browser Access／成功Audit／Task／Execution／Leaseの変更を一つもcommitしない
- [x] Fail-Closedの応答は、active TaskをWAITINGへ変更した成功結果を返さず、既存のRouteでは一時Unavailable相当（HTTP 503）へ到達し、再試行可能な契約として記録される
- [x] active Taskが影響しない変更は既存のCONTINUE契約を維持し、不明なTask状態、Port未接続、Port実装不備は成功扱いにしない
- [x] Test double／将来Portに対する同一Event／Command IDのReplay、異なるPayloadのConflict、Version／Execution競合の境界を直接Task更新なしで確認できる
- [x] 対象Project以外のTask、Membership、Runner Binding、Executionを変更しない
- [x] D0／C0が提供する正常系のSTOP_WAITING実装をこのTicketへ取り込まず、後続のController／Outbox統合へ置き換え可能なPort境界を維持する
- [x] 変更がWrite Scope内で、対象Unit／DB・API Integration、Typecheck、ESLint、`git diff --check`に成功する

## 検証

- [x] Project Access handoff Unitで、production Portが`task.updateMany`／`task.findUnique`によるWAITING確定を行わず、active Task時にFail-Closedとなることを確認する
- [x] 専用`awop_test`のproduction composition DB／API Integrationで、active Task時のLeave／Role／Permission変更がHTTP 503相当でrollbackし、Membership／RBAC／Binding／Browser／Audit／Taskが不変であることを確認する
- [x] active Taskなしの成功系、対象Project外の不変、未知状態／Port未接続のFail-Closedを回帰する
- [x] D0／C0の正常系実装は検証対象に含めず、後続TicketでPort契約を接続する前提をEvidenceへ記録する
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`
- [x] 対象PR HeadのPR CIでRepository-wide Gateを確認する

## Evidence

- 判定：High required-fix。PR #3 Head `d02eb607`のレビュー本文、`requirements/02-project-access.md` §4.5、`requirements/04-workflow.md` §7.2、ADR 0002／0004を照合した。
- 着手判断：R1／R2／R4とAWOP-05-09は受入済み。`AWOP-04-02-D0`／`AWOP-09-02-C0`は正常系統合の将来依存だが、未実装期間を安全に閉じるFail-Closed実装には依存しないため、BLOCKEDを解除してREADY化する。
- 実装Evidence：Worker Report `implementation-tasks/runtime/worker-host/worker-1/AWOP-02-08-R3/attempt-01/coordination-report.json` と収集Summaryを確認し、実差分はWrite Scope内の3ファイルに限定された。実装コミットは `6371a3df`、main取り込みによる統合コミットは `df7f0d109`。
- 局所Validation Evidence：Typecheck（control-plane-tests／repository-remaining）、対象ESLint、Jiti Unit 12件、`git diff --check`が成功。Compiled JSの直接Node起動はローカルProtocol symlinkのworkspace alias解決で失敗したが、CI標準のJiti経路では問題なく検証された。
- DB／API Integration Evidence：PR #3 CI run `34540565983`（Head `df7f0d109`）でmigration、通常Repository-wide check、AWOP-02-08 production DB gate、AWOP-03-05 D0/D1 DB gateが全て成功し、専用`awop_test`でactive Taskの503／rollbackとno-active-Task成功系を確認した。
- 境界Evidence：production WAITING adapterはTask rowを読み書きせずInvariant ViolationでFail-Closedし、将来PortのReplay／ConflictはTest doubleで確認した。D0／C0本体は実装していない。
