# AWOP-03-05-D0: 不可変Contract Version Store

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/03-request-contract.md` 6.3、6.5、`requirements/13-decisions.md` A-16
- 対応AC：AC-01
- 親チケット：AWOP-03-05
- 依存：AWOP-03-01、AWOP-03-04、AWOP-02-07

## Write Scope

- `src/control-server/persistence/task-contract-version/`のTask Contract専用Version Storeだけ
- `tests/unit/awop-03-05-d0-contract-version-store.test.ts`
- `tests/integration/awop-03-05-d0-contract-version-store.test.ts`
- `tsconfig.repository-remaining.json`の本TicketのSource／Test include追加部分だけ
- `implementation-tasks/summaries/AWOP-03-05-D0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のTask Contract Schema、`task-contract-repository.ts`とそのMapping／Input、既存Prisma Schema／適用済みMigration、Requester Approval、Request遷移、Human Gate、Runner、Map、Cancel、横断E2E、共有設定やPackageは変更しない。追加Scopeが必要な場合は実装を広げずCoordinatorへ返す。

## 目的

Task Contract Rootと不可変Versionを分離し、承認対象の内容、作成者、時刻、Digestを追記型で保存する。

## 対象

- [x] Contract Rootと不可変Contract Versionを分離する
- [x] Version番号、作成者、作成日時、内容Digestを保存する
- [x] 新しい内容を既存Version上書きではなく新Versionとして追加する
- [x] 承認済みを含む既存Versionの更新・削除を拒否する
- [x] Version内容とDigestの整合を検証する
- [x] 最新の承認待ちVersionを識別できるRead契約を提供する

## 対象外

- Requester ApprovalとAPPROVED Transaction
- Human Gate、承認画面、Runner、Map、Cancel、横断E2E

## 受け入れ条件

- [x] 既存Versionを変更せず新しい内容は新Versionになる
- [x] Version番号、作成者、作成日時、内容Digestを確認できる
- [x] 承認済みVersionを更新・削除できない
- [x] 最新の承認待ちVersionを一意に識別できる

## 検証

- [x] Unit Test：Version採番、Digest、追記
- [x] DB Integration Test：更新・削除拒否、同時Version作成

## 実装メモ

汎用文書Version管理を作らず、Task Contract専用の追記型Version Storeに限定する。D1がRequester ApprovalとRequest遷移を同一Transactionへ接続する。

## Coordinator Review（2026-09-09）

- 実差分はTask Contract専用Version Store、Ticket専用Unit／Integration Test、repository-remainingのinclude、担当Summaryに限定され、既存Schema／MigrationやD1以外の範囲を変更していない。
- Worker Summaryと実差分を確認し、局所typecheck／Lint／build、Unit 6/6、`git diff --check`の成功を確認した。Coordinatorの専用loopback `awop_test` DB GateではCompiled Integration 4/4 PASS・0 skip、同時Version採番、更新／削除拒否、承認済みVersionの非公開、Fixture cleanup 8テーブル残存0を確認した。
- Contract Root／Version分離、Version metadata／Digest、追記型追加、不可変性、最新承認待ちVersionのRead契約を受入済みと判断する。外部／先行条件Blockerはない。
