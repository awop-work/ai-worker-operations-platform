# AWOP-06-02-R1: PR #87 Review修正（Command必須／Reservation種別排他）

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（レビュー追補。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[06 Task受領](../../../requirements/06-task-assignment.md) §9.1、[07 競合とGate](../../../requirements/07-conflict-and-gates.md) §10.3
- 対応AC：AWOP-06-02のAC-03、20.1共通安全確認
- 親チケット：AWOP-06-02
- 対象Ticket：AWOP-06-02-C0、AWOP-06-02-C1、AWOP-06-02-C2
- 対象PR：#87
- 依存：AWOP-06-02-C0、AWOP-06-02-C1、AWOP-06-02-C2

## Group実行Context

- Canonical Group：`AWOP-06-02`
- Integration target：`main`
- Base SHA：`a5d68d6d7bd0595ee5bb24c30c2baa75f4206b85`
- Group Branch：`codex/awop-06-02-atomic-transaction`
- Group Worktree：PR #87専用Worktree
- Branch owner：Coordinator
- Review開始時点のHead：`9765359a2395abad450a5a71f304e2eea6b4c33b`
- PR：[#87](https://github.com/ka-akehi/ai-worker-operations-platform/pull/87)

## 目的

PR #87のレビューで確認された、Commandなしで占有だけを確定できる経路と、READ同士まで競合させるReservation排他を、受領Transactionの原子性と既存の競合規則に合わせて修正する。

## レビュー指摘と仕様突合

- `requirements/06-task-assignment.md` §9.1とAWOP-06-02-C1は、受領時の占有RecordとRunner開始Commandを同じTransactionで確定する。完成版の受領境界でCommandを省略できる現状は、占有だけを残せるため仕様と矛盾する。
- `requirements/07-conflict-and-gates.md` §10.3はREAD×READを実行可能、READ×WRITEとWRITE×WRITEを同領域で実行不可とする。Reservation種別を見ずに全重複を拒否する現状は仕様と矛盾する。

## Write Scope

- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`
- `prisma/migrations/00000000000020_awop_06_02_claim_reservation_transaction/migration.sql`
- `tests/unit/awop-06-02-claim-reservation-transaction.test.ts`
- `tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts`
- `tests/integration/awop-06-02-claim-reservation-transaction.test.ts`
- `tests/integration/awop-06-02-C1-command-outbox-transaction.test.ts`
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-02-R1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

Runner選択、Result認可、AWOP-06-07、Command送信／再送本体、Runner Journal、API、UI、Schema model、既存Migration、共有設定、`package.json`、tsconfig、Ticket状態、領域README、`EXECUTION_ORDER.md`は変更しない。新しいCommand種別やReservation状態を追加しない。

## 対象

- [x] 完成版の受領入力でSTART Commandを必須とし、欠落またはSTART以外をTransaction開始前に拒否する
- [x] Command outboxを占有Recordと常に同じTransactionで作成する
- [x] Reservation overlapを既存・新規のいずれかがWRITEの場合だけ拒否する
- [x] DBの同一範囲制約をREAD×READを阻害せずWRITE×WRITEを防ぐ形へ合わせる
- [x] Command欠落、READ×READ、READ×WRITE、WRITE×WRITEの回帰Testを追加する

## 受け入れ条件

- [x] Command欠落またはSTART以外の入力でTransactionが開始されず、占有Recordとoutboxが作成されない
- [x] 成功した受領ではClaim、Lease、Reservation、Execution、Task／Queue遷移、START Command outboxが全て揃う
- [x] 同一Repository・重複範囲のREAD×READは成功する
- [x] 同一Repository・重複範囲のREAD×WRITEとWRITE×WRITEは安定した競合理由で拒否される
- [x] Migration replayとPrisma current schemaの整合を維持し、変更がWrite Scope内である

## 検証

- [x] C0／C1対象Unit Test
- [x] C0／C1 DB Integration Test（Command原子性とReservation種別組合せ）
- [x] Prisma baseline forward整合Testと`npm run db:validate`
- [x] 変更対象Source／TestのTypecheckとESLint
- [x] `git diff --check`

## 実装メモ

Reservationの同一範囲DB制約はactiveなWRITE行だけを対象とし、READ×WRITEのpath-prefix排他は既存Repository lock下のTransaction確認で扱う。完成版受領APIではCommandをoptionalに戻さない。

## Coordinator Review

2026-09-06、attempt-03／04のReport、Summary、実差分を要件06 §9.1、要件07 §10.3および本TicketのAcceptance Criteriaへ照合した。START Command必須化、Command outboxの同一Transaction化、READ×READ許可、WRITEを含む重複拒否、active WRITE専用indexを確認した。対象Unit Test 22件、変更対象Typecheck／ESLint、`npm run db:validate`、baseline-forward整合Test、`git diff --check`が成功した。専用local `awop_test`の一意な一時Schemaへ21 Migrationをreplayした同一SnapshotでC0／C1 DB Integration 8件が成功し、一時Schemaのcleanupも成功した。
