# AWOP-05-06-C0: Operation Journal Schemaと永続化

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6
- 対応AC：AC-08、20.1共通安全確認
- 親チケット：AWOP-05-06
- 依存：AWOP-05-05、IP-01のOperation ID契約

## Write Scope

- `src/local-runner/operation-journal.ts`
- `tests/unit/awop-05-06-operation-journal.test.ts`
- `tests/integration/awop-05-06-journal-persistence.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-06-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/main.ts`、Transport／Session、Credential Store／Keychain、Checkpoint、Server側Command Outbox、Prisma Schema／Migration、`package.json`、既存tsconfig、新しいTicket固有tsconfig、Ticket statusは変更しない。既存の共有Operation Identityを再利用し、追加Scopeが必要な場合は実装を広げずCoordinatorへ返す。

## 目的

受信したOperationと実行結果を再起動後も追跡できるJournal Schemaと永続化境界を固定する。

## 対象

- [x] operation ID、payload hash、Task、Execution、Session、復元世代を保存する
- [x] RECEIVED、STARTED、SUCCEEDED、FAILED、UNKNOWNを表現する
- [x] Journalの作成、読取、更新を耐久化する

## 対象外

- 副作用IntentとResultの実行順制御
- 重複受信時の再送判定
- crash障害注入

## 受け入れ条件

- [x] Runner再起動後も受信済みoperation IDと状態を参照できる
- [x] payload hashと実行Identityを同じJournal Recordから検証できる
- [x] 不正な状態値や必須Identity欠落を保存できない

## 検証

- [x] Journal SchemaのUnit Test
- [x] 永続化と再起動読取のIntegration Test

## Coordinator Review

既存Summary、実差分、受入条件、局所Validationを再確認した。Operation identity／status schema、atomic JSON persistence、再起動相当の読取、不正値のfail-closedを確認し、変更は本TicketのWrite Scope内である。`npm run typecheck:runner`、対象Unit／Integration Test、対象ESLint、`git diff --check`の成功Evidenceを確認した。
