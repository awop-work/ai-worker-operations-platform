# AWOP-07-03-C0: Conflict Decision結果と永続化

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.5、10.7
- 対応AC：AC-04、AC-05、AC-15
- 親チケット：AWOP-07-03
- 依存：AWOP-07-02

## Original Write Scope（既存成果、Review Follow-upでは予約しない）

- `src/control-server/conflict/conflict-decision.ts`（新規）
- `src/control-server/persistence/conflict-decision-repository.ts`（新規）
- `prisma/models/conflict-decision.prisma`（新規）
- `prisma/models/task-workflow.prisma`（Conflict Decision relation追加だけ）
- `prisma/schema.prisma`（Project／RestoreGenerationのConflict Decision relation追加だけ）
- `prisma/migrations/00000000000013_awop_07_03_conflict_decision/`（新規Migration一つ）
- `tests/unit/awop-07-03-conflict-decision.test.ts`（新規）
- `tests/integration/awop-07-03-conflict-decision-persistence.test.ts`（新規）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-03-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`src/control-server/conflict/conflict-input.ts`、`conflict-snapshot.ts`、`conflict-physical-overlap.ts`、`conflict-semantic-impact.ts`、既存Migration、既存Test、API、Queue／Claim／Reservationの適用処理、`package.json`、既存tsconfig、新しいTicket固有tsconfig、Ticket statusは変更しない。既存Conflict Input／SnapshotとAWOP-01-04のProject／Version／Restore Generation境界を再利用し、五種類のDecision結果・理由・解除条件・入力Snapshotの検証とProject-scoped永続化に閉じる。Migration連番や追加RelationがScopeに収まらない場合は実装を広げずCoordinatorへ返す。

## Group実行Context

- Canonical Group：`AWOP-07-03`
- Integration target：`main`
- Base SHA：`05414c8644871bacca3df16dcd7f15aaaa93b2b5`
- Group Branch：`coordination/awop-07-03-conflict-decision-recovery`
- Branch owner：Coordinator
- Group Worktree：本Group専用Worktree
- 実行方式：同一Group内を子Ticket順に一Workerずつ実行する。C0受入後にC1、C2へ進む
- Scope境界：本TicketのWrite Scopeだけを変更し、進行中の`AWOP-05-08-I1`および未開始の`AWOP-09-08-C0`とは分離する

## Coordinator再開判断（2026-09-05）

- 既存SummaryとCoordinator ReviewにはC0の実装・局所Validation成功が記録されているが、Result Commitは`未Commit`であり、現行`main`および全Local Refに本TicketのSource、Repository、Prisma Model／Migration、Testが存在しないことを確認した。
- Formal Ticketを実Repositoryの状態へ合わせて再開する。既存Summaryは履歴として保持し、現行`main`を基準に同じ受け入れ条件を満たす差分を復旧する。
- 先行依存`AWOP-07-02`はFormal DONEで、Conflict Input／Snapshot／判定実装が現行`main`に存在する。外部Blockerはない。

## 目的

Conflict Engineの五種類の結果、根拠、解除条件、入力SnapshotをVersion付きで保存する。

## 対象

- [x] NO_CONFLICT、DEPENDENCYを定義する
- [x] WAITING_FOR_TURN、CONFIRMED_CONFLICT、NEEDS_HUMAN_DECISIONを定義する
- [x] Task Groupの単一AssigneeをConflict Decisionの結果種別や入力必須条件として導入しない
- [x] 競合相手、対象Node、根拠、解除条件を保存する
- [x] 判定者、日時、入力Snapshot IDを保存する

## 受け入れ条件

- [x] 五種類の結果を理由とVersion付きで保存できる
- [x] Decisionから入力Snapshotを追跡できる
- [x] 根拠・解除条件欠落を有効Decisionとして扱わない

## 検証

- [x] 結果Schema Unit Test
- [x] DB Integration Test

## PR #82 Review訂正（2026-09-05）

別Project Decisionの存在oracle、stale Restore Generation保存、Snapshot hash未再計算、Task／Node／actorのSnapshot非bindingを要件差分として確認した。既存成果は保持し、Follow-up `AWOP-07-03-C0-R1`の受入後に本Ticketの再受入を行う。

## Coordinator Scope訂正（2026-09-05）

- `requirements/07-conflict-and-gates.md` 10.5、10.7でConflict Engineが保存・再確認する境界は、Task Contract、Map、Task Impact、依存関係、Queue、Claim、Change Reservation、解析結果である。
- 明示Assignee、Membership、Role／Permission、Runner／Repository Binding、実行枠の受領判定は`requirements/06-task-assignment.md` 9.1〜9.3とAWOP-06-01以降の責務である。C0で未実装の06契約やTask Assignee Schemaを先行実装すると、AWOP-06-01のAWOP-07-03依存と循環する。
- AWOP-13-14で追加された過剰なSnapshot必須文言を、要件10.5の五種類の判定と10.7のVersion固定Conflict入力に合わせて訂正した。Task Groupの単一Assigneeを結果種別または入力必須条件として導入しないことは、現行の本Ticket Scope内で検証する。

## Coordinator Review

Report、Summary、実差分を突合し、五種類のDecision結果、理由・解除条件・非空の根拠、競合Task／対象Node、判定者、入力Snapshot ID／Hash、Project／Restore Generation境界が本TicketのWrite Scope内で定義・検証されていることを確認した。Task Groupの単一AssigneeはDecision結果種別・入力必須条件に導入していない。対象Unit 6件、`npm run db:validate`、`npx tsc -p tsconfig.json --noEmit --pretty false`、対象ESLint、`git diff --check`が成功した。

指定の`awop-local-postgres`へContainer設定をプロセ内だけで注入し、専用`awop_test`を安全Guard付きでresetした。空Evidence拒否制約追加後のMigrationをBaselineから`00000000000013_awop_07_03_conflict_decision`までForward適用し、DB Integration 2/2成功、skipなし、生成Client／Schema整合性を確認した。Repository全体回帰とPR CIはIntegration Gate／PR CIへ委譲する。

### Review Follow-up受入（2026-09-05）

`AWOP-07-03-C0-R1`のcompleted Report、Summary、実差分を再確認した。Project-scoped Decision read、current Restore Generation fence、Snapshot hash／identity再計算、Task／Node／actor bindingの否定系が本Ticketの保存契約を満たしている。結果Schema Unit 10件、対象Typecheck／ESLint、`npm run db:validate`、`git diff --check`、Coordinator専用`awop_test` DB Integration 3/3（skip 0）をEvidenceとして突合したため、本Ticketを`DONE`とする。
