# AWOP-07-12-C1: 統合済み変更Revert Requestと終端

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5
- 対応AC：AC-18
- 親チケット：AWOP-07-12
- 依存：AWOP-07-12-C0

## Write Scope

- `src/control-server/workflow/finalizer/revert-request-terminal.ts`（統合済み変更のRevert Request内容、元Task／Snapshot／統合対象の関連付け、基準Branchへの直接Revert拒否、Revert統合確認後だけ終端可能とする最小契約だけ）
- `src/control-server/workflow/finalizer/index.ts`（C1契約の公開Facadeへの最小Exportだけ）
- `tests/integration/awop-07-12-c1-revert-request-terminal.test.ts`（Revert Request生成、直接Revert拒否、統合前Reservation保持、統合確認後の終端判定を検証する最小Integration Test）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-12-C1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

Git／GitHub CLI process、Remote操作、基準Branchの直接Revert、Schema／Migration、Cancel Reviewの既存永続化、UI、C0のRemote Close／Branch削除、C2のstale・通知喪失試験、無関係な既存Test、Ticket statusは変更しない。Revert RequestはFinalizerへの依頼契約として作成し、実行結果・Remote確認がない状態で元TaskをCANCELEDへ進めない。追加Pathが必要な場合は実装を広げず、必要範囲と理由を`partial` ReportでCoordinatorへ返す。

## 目的

基準Branchへ統合済みの変更は直接RevertせずRevert用Requestを作成し、その統合確認後に元Taskを終端する。

## 対象

- [x] 統合済み判定時にRevert用Requestを作る
- [x] 基準Branch直接Revertを禁止する
- [x] Revert統合までReservationを維持する
- [x] Revert統合後に元Taskを終端する

## 受け入れ条件

- [x] 統合済み変更を直接削除／巻き戻ししない
- [x] Revert統合前にReservationを解放しない
- [x] 元TaskとRevert Requestの関連を追跡できる

## 検証

- [x] Revert経路Integration Test

## Coordinator開始ゲート（2026-09-17）

- C0をCoordinator受入して`DONE`とし、C1の依存を解消した。AWOP-07-11のCancel／Reservation契約と、最新mainのIP-04 Integration Confirmation／Finalizer契約を再確認した。
- 所有Repositoryは`awop-control-plane`、Integration targetは`main`、Canonical Group Branchは`coordination/awop-07-12-parent-20260917`である。C1はRevert Requestの安全な内容固定、元Taskとの関連付け、統合確認前のReservation保持と終端拒否、確認後の終端判定だけを担当する。
- Git／GitHub CLI process、Remote操作、基準Branchの直接Revert、Schema／Migration、UI、C0／C2の実装と障害試験はScope外とする。`none`／`control-plane`で同じGroup BranchへDispatchする。

## Coordinator Review・修正依頼（2026-09-17）

- `_collect AWOP-07-12-C1` 後にReport、変更Path、専用Integration Testを確認した。TypeScript、専用Integration Test 3/3、対象ESLint、`git diff --check` は成功し、architectureはWorker環境のPrisma generate `EPERM`で未確認だった。
- 受入不可の理由は、`evaluateRevertRequestTerminal` が識別子一致と `status=CONFIRMED` だけで元Taskの`CANCELED`／Reservation解放を許可し、IP-04 Integration Confirmationのvalidated Remote Base Evidence（対象commit、base branch、Snapshot／repository一致、commit／remote内容照合）を要求していないこと。また、`createRevertRequest` も未検証のintegration statusを受け入れている。
- Integration Confirmationのvalidated result／evidenceを消費する入力境界へ修正し、Evidence欠落、`CONFIRMED`だがRevert統合commit欠落、識別子不一致、内容不一致では終端せずReservationを保持する否定Integration Testを追加するよう修正依頼した。Direct base-branch revert拒否とFinalizer-only依頼のScopeは維持する。
- `AWOP_AGENT_ID=coordinator npm run agents -- _request-changes AWOP-07-12-C1 ...` を実行し、Ticketを`IN_PROGRESS`へ戻した。同じCanonical Group BranchでC1のattempt-02へ再Dispatchする。修正完了までC2は開始しない。

## Coordinator Re-review・修正依頼（2026-09-17）

- attempt-02のReportを確認して`_collect AWOP-07-12-C1`を実行した。Focused TypeScript、Focused Integration Test 5/5、全体tsc、対象ESLint、`git diff --check` は成功した。
- しかし実差分はIP-04の実際の`IntegrationConfirmationConfirmed`結果（`outcome=CONFIRMED`、`integrationConfirmed=true`、`doneConditionsRechecked=true`、nested `evidence`）を消費せず、`taskImpactId`を含む独自のscalar閉包だけを受け付けている。実際のEvidenceの`confirmedAt`、`commitContent`、`remoteContent`、必要に応じた`pullRequestUrl`を検証できない。
- `confirmation`は識別子、digest、`revertedCommitSha`等だけで`CANCELED`を許可し、commit／remote内容のSnapshot照合、`confirmedAt`、done条件再確認、method／baseBranch一致を確認していない。成功テストもこの不正なscalar形を使っているため受入不可と判定した。
- validated result／evidenceの実形を成功経路へ接続し、未検証scalar、Evidence欠落・不一致、baseBranch／method不一致、Revert commit欠落では終端せずReservationを保持するよう再度修正依頼した。`_request-changes AWOP-07-12-C1`でTicketを`IN_PROGRESS`に保持し、attempt-03へ再Dispatchする。修正完了までC2は開始しない。

## Coordinator受入記録（2026-09-17）

- attempt-03のReportを確認して`_collect AWOP-07-12-C1`を実行した。変更はWrite Scope内の`src/control-server/workflow/finalizer/revert-request-terminal.ts`、`tests/integration/awop-07-12-c1-revert-request-terminal.test.ts`と、Group Branch上のFacade exportだけであり、他Workerの差分は取り込んでいない。
- IP-04のnested `IntegrationConfirmationConfirmed`／`evidence`形を入力として受け付け、`confirmedAt`、commit／Remote内容、Snapshot、method、baseBranch、識別子を検証する。未検証scalar、Evidence欠落・不一致、done条件未再確認、Revert commit欠落では`CANCELING`とReservation保持を継続し、直接base branch revertは拒否する。
- `coordination/awop-07-12-parent-20260917`へC1をCommit `ebfbf6c`として統合した。AWOP-07-11依存、最新main `f3887f0`、C0 Commit `0e4933e`を含む同一Group Branchで検証した。
- 専用Integration Test 6/6、`npm run typecheck:control-plane-tests`、対象ESLint、`npm run check:architecture`、`git diff --check`を成功確認した。C1を`DONE`として受入し、C2の開始依存を解消する。
