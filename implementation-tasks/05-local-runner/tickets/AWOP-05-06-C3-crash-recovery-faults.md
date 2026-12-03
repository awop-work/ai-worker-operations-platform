# AWOP-05-06-C3: Journal crash障害試験

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6
- 対応AC：AC-08、20.1共通安全確認
- 親チケット：AWOP-05-06
- 依存：AWOP-05-06-C0、AWOP-05-06-C1、AWOP-05-06-C2

## 目的

Intent、Result、通知の各境界でprocess停止や書込失敗を再現し、再起動後も副作用を重複適用しないことを確認する。

## 対象

- [x] Intent保存前後でprocessを停止する
- [x] Result保存前後でprocessを停止する
- [x] Result通知前後でprocessを停止する
- [x] disk errorと部分書込みを再現する

## 対象外

- FinalizerによるGit実状態照合
- Server側Command outbox

## 受け入れ条件

- [x] 再起動後にJournalから安全な再送可否を判定できる
- [x] UNKNOWNの外部操作を無条件に再実行しない
- [x] 障害試験で同じ副作用が二重適用されない

## 検証

- [x] process crash障害試験
- [x] disk error／部分書込み試験

## Write Scope

- `src/local-runner/operation-journal.ts`（C2の耐久化境界を引き継ぐcrash／disk faultの安全な分類または最小変更だけ）
- `tests/unit/awop-05-06-crash-recovery-faults.test.ts`（新規）
- `tests/integration/awop-05-06-crash-recovery-faults.test.ts`（新規）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-06-C3/`（新規Summaryのみ）

### Scope Constraints

- 既存のinjectable filesystem／atomic write境界を再利用し、障害再現と再起動後の安全な判定を局所的に検証する。必要な場合に限り、`operation-journal.ts`へ最小変更を加える。
- `main`、transport／session、credential／keychain、Server側Command outbox、Finalizer／Git照合、AWOP-05-09のReconnect／Process Group、既存C0〜C2のTest・Ticket・Summary、`package.json`、tsconfig群、無関係な実装は変更しない。
- Ticket専用のnpm script、tsconfig、恒久的な設定ファイル、未接続の抽象化は追加しない。
- DBは使用せず、既存のlocal fixture／mockと局所Testで検証する。Scope外の変更が必要になった場合はCoordinatorへ返す。

## Coordinator Review

Worker Report、Summary、実差分を確認し、変更Pathが新規C3 Unit／Integration TestとSummaryだけで本TicketのWrite Scope内であることを確認した。既存の`operation-journal.ts`に対するC0〜C2成果は変更されていない。

Coordinator側でC3 Unit／Integration Test 6件、`npm run typecheck:runner`、対象ESLint、`git diff --check`を再実行し、全件成功を確認した。TestはIntent保存前後、Result保存前後、通知前後、disk／partial／rename fault、UNKNOWN結果の再起動後再送、二重副作用防止を確認している。Repository-wide回帰は通常の子Ticketの責務外としてIntegration Gate／PR CIへdeferする。
