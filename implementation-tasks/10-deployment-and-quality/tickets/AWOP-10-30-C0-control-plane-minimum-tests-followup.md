# AWOP-10-30-C0: Control Plane残存Testの追加縮減

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 親チケット：AWOP-10-30
- 対応要件：既存要件・AC・公開Contract・Securityの機能保証を維持するTest整理
- 対応AC：AWOP-10-29-C0、既存Control Plane Ticketの受入条件
- 依存：AWOP-10-29-C0
- Execution Repository：`awop-control-plane`

## 目的

AWOP-10-29-C0で残したControl Plane Testを再監査し、現行機能の固有保証を担わない追加の重複・harness専用・実装詳細Caseだけを削除する。Testを追加せず、Product Source、Schema、Migration、公開Contractを変更しない。

## Write Scope

- `tests/`
- `package.json`
- `tsconfig.control-plane-tests.json`
- `tsconfig.import-alias-tool.json`
- `tsconfig.json`
- `tsconfig.repository-maintenance.json`
- `tsconfig.repository-remaining.json`

## 対象

- [ ] 全現行Testを要件／AC、公開Contract、Security、Persistence、Integration境界へ再分類する
- [ ] 完全に代替されるCase、製品挙動を観測しないCase、実装詳細だけのCaseを削除する
- [ ] 状態機械、認証・認可、DB／Migration、Concurrency、Recovery／Cleanupの唯一の保証を残す
- [ ] 削除PathとTest名、代替根拠または要件外根拠をReportへ記録する

## 対象外

- `src/`、`prisma/`、公開API、Schema、Migrationの変更
- 認証・認可、Persistence、Concurrency、DB境界の固有Testの根拠なし削除
- Test追加、Assertion弱体化、Skip追加、実DB以外への必須DB検証置換

## 検証境界の判断

今回の差分は`tests/integration/awop-08-01-map-integrity.test.ts`内のTest専用database error normalization helper Caseの削除だけであり、Product Source、Prisma Schema、Migration、公開API、実DB処理の変更を含まない。そのため、専用`awop_test`への接続・ResetをこのTest整理の受入条件にはしない。変更に直接関係するTest、既存の型・Build・Lint・参照監査を確認し、Product DB／Migration境界を変更するTicketでのみ専用DBゲートを要求する。

## 受け入れ条件

- [x] 全Testの保持・削除・判断不能分類と根拠がある
- [x] Product要件／AC、Security、否定系、Concurrency／Recovery／Persistence／Migrationの固有保証が残る
- [x] Test discovery、設定、script、Fixture cleanupが壊れていない
- [x] `src/`、Schema、Migration、公開Contractの差分がなく、新規Testがない
- [x] 対象Test、typecheck、build、lint、差分に直接関係する境界、`git diff --check`を確認する

## 検証

- [x] Test登録数・Path・要件／AC対応の削除前後比較
- [x] 対象Test入口、typecheck、build、lint
- [x] 差分に直接関係するTest境界、否定系、Security、Concurrency、Recovery確認
- [x] 削除参照検索と`git diff --check`

## Coordinator実行記録

- Group：AWOP-10-30
- Integration target：`main`
- Group Branch：`coordination/awop-implementation-maintainability-20260914`
- 所有者：Coordinator
- Worktree：Group Branchの`awop-control-plane` Runtime worktree

## Coordinator受入Evidence

- Worker-1のattempt-02 ReportとSummaryを受入根拠として確認した。実差分は`tests/integration/awop-08-01-map-integrity.test.ts`のTest専用database error normalization Case削除だけで、Product Source、Prisma Schema／Migration、公開API、実DB処理、他のTest追加・変更はない。削除したCaseは`classifyDatabaseError`／`SafeDatabaseError`というTest fixture helperだけを検証しており、Map integrity、DB target safety、Project-scoped migration、Security／Persistence／Concurrency／Recoveryの製品観測ではない。対応する固有Testとcleanupは残っている。
- Test inventory／削除参照監査、`npm run typecheck`、`npm run build:repository`、`npm run lint`（既存warning 1件）、`npm run db:validate`、対象Map Test（15 pass、0 fail、DB依存の未変更Case 1 skip）、`git diff --check`は確認済み。集約`npm test`の8件は今回の差分外にあるAWOP-04-05 Worker Result fixtureの既存失敗で、今回の変更対象Testは通過している。今回の差分はTest専用Case削除のみのため、専用DB接続／Resetの追加確認は受入条件外とした。
- attempt-03はCoordinatorが不要な再Dispatchを行った後に停止した実行エラーであり、`changed_paths`は空。成果・受入根拠には使用せず、attempt-02の差分とEvidenceだけを採用する。
