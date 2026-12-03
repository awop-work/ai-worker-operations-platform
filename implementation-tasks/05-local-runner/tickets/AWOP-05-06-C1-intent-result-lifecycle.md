# AWOP-05-06-C1: IntentとResult lifecycle

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6
- 対応AC：AC-08、20.1共通安全確認
- 親チケット：AWOP-05-06
- 依存：AWOP-05-06-C0

## Write Scope

- `src/local-runner/operation-journal.ts`
- `tests/unit/awop-05-06-intent-result-lifecycle.test.ts`
- `tests/integration/awop-05-06-intent-result-persistence.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-06-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/main.ts`、Transport／Session、Credential Store／Keychain、Server側Command Outbox、Git実状態Reconcile、crash障害注入、既存C0 Test、既存Summary、Prisma Schema／Migration、`package.json`、既存tsconfig、新しいTicket固有tsconfig、Ticket statusは変更しない。既存のOperation Journal identity／persistence境界を再利用し、追加Scopeが必要な場合は実装を広げずCoordinatorへ返す。

## 目的

副作用開始前のIntentと完了後のResultをJournalへ順序付きで保存し、外部操作の不明状態を表現できるようにする。

## 対象

- [x] 副作用開始前にIntentを保存する
- [x] 完了後にResultとpre/post状態を保存する
- [x] Command、Test、Git外部操作の通知済み状態を記録する
- [x] 結果未確定時にUNKNOWNを維持する

## 対象外

- Server側Command outbox
- Git外部操作の実状態Reconcile
- crash障害注入

## 受け入れ条件

- [x] Intent保存前に副作用を開始しない
- [x] Result保存後に同じOperationの結果を再利用できる
- [x] Git外部操作の結果がUNKNOWNの場合に成功扱いしない

## 検証

- [x] 状態遷移のUnit Test
- [x] Intent／Result永続化のIntegration Test

## Coordinator Review

既存Summary、実差分、受入条件、局所Validationを再確認した。Intent先行保存、Resultとpre/post state、通知状態、UNKNOWN維持、再起動後のResult再利用を確認し、変更は本TicketのWrite Scope内である。`npm run typecheck:runner`、対象Unit／Integration Test、対象ESLint、`git diff --check`の成功Evidenceを確認した。crash／disk faultはC3のScopeとして分離されている。
