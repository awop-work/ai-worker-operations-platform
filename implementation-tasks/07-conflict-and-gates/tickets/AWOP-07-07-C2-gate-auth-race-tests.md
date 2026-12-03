# AWOP-07-07-C2: Human Gate認可・競争試験

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.6、12.4
- 対応AC：AC-04、AC-11、AC-22
- 親チケット：AWOP-07-07
- 依存：AWOP-07-07-C0、AWOP-07-07-C1

## Write Scope

- `src/control-server/gate/human-gate-authorization.ts`（既存のProject Authorization／Membership結果を用いて、現在の承認者・Project Scope・Membership状態・期待Versionを判断する副作用なし認可Contractだけ）
- `src/control-server/persistence/human-gate-decision-repository.ts`（既存`HumanGate`／`HumanGateDecision` Schemaを再利用し、Project Scope、承認者、期待Version、同時判断を一つのTransactionで確認する最小Repository Port／Prisma Adapterだけ。Auditは既存Append Portへ接続する）
- `tests/unit/awop-07-07-c2-gate-authorization.test.ts`（認可否定、退出済み承認者、stale Versionを検証する最小Unit Testだけ）
- `tests/integration/awop-07-07-c2-gate-auth-race.test.ts`（既存の専用`awop_test`基盤で同時判断の一方だけを成立させ、履歴とAudit参照を確認する最小DB Integration Testだけ）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-07-C2/`（Host回収が生成する本Ticket用Summaryだけ）

既存C0／C1 Domain・Approver・Resubmission、既存Project Authorization／Membership／Role／Audit実装、Task WAITING／Blocker mutation、Conflict Review／Task Impact、API／UI、Human Gate Schema／Migration、既存Fixtureの共通修正、既存Test、`package.json`、共有tsconfig、Ticket status、README、EXECUTION_ORDER、mainは変更しない。Human Gate既存Schemaで表現できない追加項目が必要になった場合は、Schema／Migrationを追加せずCoordinatorへ返す。追加Scopeが必要になった場合は実装を広げずCoordinatorへ返す。

## 目的

同時判断、stale画面、権限喪失、退出済み承認者を楽観排他と認可で拒否する。

## 対象

- [x] Gate判断時の権限を再確認する
- [x] 同時判断を楽観排他する
- [x] stale Versionと退出済み承認者を拒否する
- [x] Auditを確認する

## 受け入れ条件

- [x] stale画面や権限喪失後の判断を拒否する
- [x] 同時判断で有効な結果を一つにする
- [x] 退出済み承認者の判断を受け付けない

## 検証

- [x] DB同時判断Integration Test
- [x] 認可否定Test

## Coordinator検証メモ（2026-09-15）

Worker-1 attempt-01のReportを回収した。変更はWrite Scope内で、認可Unit Test、Lint、Repository残存部分のTypecheck／Build、DB validate／generate、差分検査は成功している。Coordinator環境の専用`awop_test`でDB同時判断Integration Testを実行したところ、両方の判断が`HUMAN_GATE_DECISION_STORE_UNAVAILABLE`で失敗した。原因は`humanGate.updateMany`の`where`に、現行Prisma Clientが認識しない`projectId_humanGateId`複合キーを指定していることだった。失敗を解消する修正Attemptを継続し、Ticketは`IN_PROGRESS`のままとする。これは外部／先行依存Blockerではないため`_block`しない。

Attempt-02では、既存Schema／Migrationを変更せず、`humanGate.updateMany`のProject／Gate識別条件を現行Prisma Clientの公開入力に合わせて修正し、同じ専用DB race testで「成功1件・競合失敗1件、Decision／History／Audit各1件」を確認する。新しいTestは追加しない。

Attempt-02の修正後、Coordinatorが専用`awop_test`で再実行したところ、同時判断の一方は成立したが、他方の`P2034`（Serializable transactionのwrite conflict）が`HUMAN_GATE_DECISION_STORE_UNAVAILABLE`へ変換され、期待するVersion Conflictにならなかった。原因はPrismaのKnown Request Errorがplain objectではないため、`prismaCode`が`P2034`を読み取れていないことと特定した。Attempt-03では既存のエラー変換境界だけを修正し、同じrace testを再実行する。新しいTestは追加しない。

Attempt-03のReportを回収後、Coordinatorが同じ専用`awop_test`でrace Integration Testを再実行した。2件すべて成功（専用DB要求、同時判断の一方だけの成立とDecision／History／Audit各1件）し、P2034はVersion Conflictへ変換されることを確認した。実差分は`human-gate-decision-repository.ts`と既存のC2 Test／認可実装のWrite Scope内で、追加TestやSchema／Migration変更はない。

## Coordinator受入記録（2026-09-15）

- [x] Attempt-03のReportとSummaryを回収し、`_collect AWOP-07-07-C2`を実行した
- [x] 認可Unit Test（4件）、対象Lint、DB validate／generate、`git diff --check`を確認した
- [x] 専用`awop_test`のDB race Integration TestをCoordinator実行で2件成功、skipなしで確認した
- [x] stale Version／権限境界／退出済み承認者の拒否、同時判断の一方だけの成立、Decision／History／Auditの各1件を確認した

Attempt-04は、上記Coordinator検証を受けたTooling上のoutcome整理だけを行う。既存のC2実差分、Test、Schema／Migration、他Ticketは変更せず、Reportを`completed`として返す。

Attempt-05も同じくoutcome整理だけを行う。専用`awop_test`の必須DB GateはCoordinatorがAttempt-03後に2/2成功（skipなし）で確認済みのため、Worker環境で再実行できないことを未確認事項として扱わない。既存のC2実差分、Test、Schema／Migration、他Ticketは変更せず、Reportを`completed`として返す。
