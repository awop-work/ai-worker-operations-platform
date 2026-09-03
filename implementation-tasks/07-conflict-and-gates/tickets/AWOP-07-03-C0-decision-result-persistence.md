# AWOP-07-03-C0: Conflict Decision結果と永続化

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.5、10.7
- 対応AC：AC-04、AC-05、AC-15
- 親チケット：AWOP-07-03
- 依存：AWOP-07-02

## Write Scope

- `src/control-server/conflict/conflict-decision.ts`（新規）
- `src/control-server/persistence/conflict-decision-repository.ts`（新規）
- `prisma/models/conflict-decision.prisma`（新規）
- `prisma/models/task-workflow.prisma`（Conflict Decision relation追加だけ）
- `prisma/schema.prisma`（Project／RestoreGenerationのConflict Decision relation追加だけ）
- `prisma/migrations/00000000000013_awop_07_03_conflict_decision/`（新規Migration一つ）
- `tests/unit/awop-07-03-conflict-decision.test.ts`（新規）
- `tests/integration/awop-07-03-conflict-decision-persistence.test.ts`（新規）
- `implementation-tasks/summaries/AWOP-07-03-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`src/control-server/conflict/conflict-input.ts`、`conflict-snapshot.ts`、`conflict-physical-overlap.ts`、`conflict-semantic-impact.ts`、既存Migration、既存Test、API、Queue／Claim／Reservationの適用処理、`package.json`、既存tsconfig、新しいTicket固有tsconfig、Ticket statusは変更しない。既存Conflict Input／SnapshotとAWOP-01-04のProject／Version／Restore Generation境界を再利用し、五種類のDecision結果・理由・解除条件・入力Snapshotの検証とProject-scoped永続化に閉じる。Migration連番や追加RelationがScopeに収まらない場合は実装を広げずCoordinatorへ返す。

## 目的

Conflict Engineの五種類の結果、根拠、解除条件、入力SnapshotをVersion付きで保存する。

## 対象

- [x] NO_CONFLICT、DEPENDENCYを定義する
- [x] WAITING_FOR_TURN、CONFIRMED_CONFLICT、NEEDS_HUMAN_DECISIONを定義する
- [x] Task Group自体に単一Assigneeを要求せず、子Taskごとの明示Assigneeと受領条件を入力Snapshotへ記録する
- [x] 競合相手、対象Node、根拠、解除条件を保存する
- [x] 判定者、日時、入力Snapshot IDを保存する

## 受け入れ条件

- [x] 五種類の結果を理由とVersion付きで保存できる
- [x] Decisionから入力Snapshotを追跡できる
- [x] 根拠・解除条件欠落を有効Decisionとして扱わない

## 検証

- [x] 結果Schema Unit Test
- [x] DB Integration Test

## Coordinator Review

Report、Summary、実差分を突合し、五種類のDecision結果、理由・解除条件・根拠、競合Task／対象Node、判定者、入力Snapshot ID／Hash、Project／Restore Generation境界が本TicketのWrite Scope内で定義・検証されていることを確認した。対象Unit 4件、Transactional Repository Integration 3件、`npx prisma validate`、`npm run typecheck:web`、対象ESLint、`git diff --check`が成功している。

指定の`awop-local-postgres`へContainer設定をプロセス内だけで注入し、専用`awop_test`を安全Guard付きでresetした。Baselineから`00000000000013_awop_07_03_conflict_decision`までのForward Migration適用成功と、生成Client／Schema整合性を確認した。Repository全体回帰とPR CIはIntegration Gate／PR CIへ委譲する。
