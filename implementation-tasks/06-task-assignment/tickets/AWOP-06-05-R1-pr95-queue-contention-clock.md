# AWOP-06-05-R1: PR #95 Queue競合集合と信頼Clockの修正

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1、[07 ConflictとGate](../../../requirements/07-conflict-and-gates.md) §10.3、§10.4、§10.7、§12.3、[10 DeploymentとQuality](../../../requirements/10-deployment-and-quality.md) §18.2
- 対応AC：AWOP-06-05のQueue／FIFO／依存再評価AC、20.1共通安全確認
- 親チケット：AWOP-06-05
- 対象Ticket：AWOP-06-05
- 対象PR：#95
- 依存：AWOP-06-02、AWOP-07-03

## Group実行Context

- Canonical Group：`AWOP-06-05`
- Integration target：`main`
- 現main SHA：`2f907c2737f3565bd0a0f4dd368a4c761a52e0c7`
- Group Branch：`coordination/awop-06-05`
- Group Worktree：`/private/tmp/awop-06-05-group`
- Branch owner：Coordinator
- レビュー開始時点のPR Head：`124f5bb7eb878ace2aaa74c19ecd2a96d352d3f2`
- 修正開始時点のHead（現main通常マージ後）：`cf342743ff38d9bee496b7a5f522240c68bf5e7d`
- PR：[#95](https://github.com/ka-akehi/ai-worker-operations-platform/pull/95)

## 目的

Queue全体の単一Headではなく、実際に相互排他となる競合集合ごとに受領可能性を判定し、READ×READや物理・意味的に独立したWRITEを同時に受領できる状態にする。Queue時刻はControl ServerがTransaction内で確定し、入力からの任意の過去時刻でFIFOを壊せないようにする。

## レビュー指摘と仕様突合

- §10.3はREAD×READ、物理／意味的に独立したTaskを実行可能とし、同一対象のWRITE×WRITEだけを同時に実行させない。
- §10.4は同一対象を順番に変更する場合だけ、先行Taskを実行可能、後続Taskを`WAITING_FOR_TURN`とする。Queue全体の一つのHeadを要求していない。
- §10.7は受領・再開時にQueueと競合を再確認し、古い判定を使わないことを要求する。
- §12.3は通常FIFO待機の元時刻を維持し、実行可能前のBLOCKED／手動保留を末尾へ再投入するときだけ新しいQueue時刻を与える。
- §18.2は重複Claim／Reservationと再送による重複状態を防ぐことを要求する。
- PR #95の現実装は`evaluateQueue()`で全`ELIGIBLE`を一列にし、最初の一件だけを`receivable/isNext`としている。また`enqueuedAt`／`requeuedAt`を呼出し側から受け取り、既存のactive `(projectId, taskId)`制約の検証回帰もない。
- Schemaの部分一意制約`task_queue_entries_queued_task_key`は既存のbaseline migrationに存在するため、同じ制約を重複追加しない。既存制約を使ってactive行が一件に収束することを回帰で確認する。

## Write Scope

- `src/control-server/task-assignment/queue/queue-ordering.ts`
- `src/control-server/task-assignment/queue/queue-repository.ts`
- `tests/unit/awop-06-05-queue-ordering.test.ts`
- `tests/integration/awop-06-05-queue-ordering.test.ts`
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-05-R1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

`queue-contract.ts`、Prisma Schema／Migration、既存Task／Eligibility／Conflict／Claim／Lease／Reservation／Execution、公開API、UI、package設定、tsconfig、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。部分一意制約を新規Migrationで重複定義しない。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [ ] READ×READ、対象なし、異なる対象のWRITEを、それぞれ同時に`receivable`として返せる競合集合単位のQueue評価へ修正する
- [ ] 同一対象のWRITE×WRITEは最古の実行可能Taskだけを集合のHeadとし、後続を`WAITING_FOR_TURN`にする。複数対象が重なる集合も一つの競合集合として扱う
- [ ] Queue順・競合・依存・手動保留の再評価後も、独立Taskの受領可能性を直列化しない
- [ ] 初回enqueueと末尾requeueのQueue時刻をControl Server側のClockからTransaction内で確定し、任意の`enqueuedAt`／`requeuedAt`によるBackdateを拒否または無視する。Test用Clock注入は許可する
- [ ] 既存部分一意制約を使い、同じTaskのactive Queue行を二重作成する再送／同時実行が一件へ収束するか安全に拒否されることを確認する

## 対象外

- Conflict Engineの判定規則、Human Gate、TaskのClaim／Lease／Reservation本体
- 新しいSchema／Migration／Index、Queue公開API、UI、外部Service
- Queue全体のRepository-wide Full Check（最終SnapshotのPR CIへ委譲）

## 受け入れ条件

- [ ] 独立した二つ以上のeligible Task（READ×READ、対象の異なるWRITEを含む）が同時に`receivable: true`かつ`isNext: true`になり、Queue全体の先頭一件だけに制限されない
- [ ] 同一対象のWRITE×WRITEでは最古の競合集合Headだけが`receivable`で、後続は`WAITING_FOR_TURN`と先行Taskを示す
- [ ] 後続Taskが存在しても相互に競合しないTaskの判定が変わらず、依存未完了・Conflict再確認待ち・手動保留の安全停止を維持する
- [ ] 初回enqueueを過去の`enqueuedAt`で呼んでもControl Serverの確定時刻順になり、手動保留の末尾requeueを過去の`requeuedAt`で呼んでも既存FIFOを飛び越さない
- [ ] 同一Taskのactive Queue行は常に最大一件で、再送／同時実行の失敗後に孤立した二重active行やQueue順の不整合を残さない
- [ ] 変更がWrite Scope内で、対象Unit／DB Integration、Typecheck、ESLint、`git diff --check`が成功する

## 検証

- [ ] 独立READ×READ、独立WRITE×WRITE、同一対象WRITE×WRITE、重複対象WRITEのUnit Test
- [ ] 専用`awop_test`のQueue順・依存再評価・同時enqueue／requeue DB Integration Test
- [ ] Backdate初回enqueue／手動保留末尾requeueの否定系
- [ ] 既存部分一意制約を確認するactive行重複／同時実行回帰
- [ ] 変更対象Typecheck、ESLint
- [ ] `git diff --check`

## 実装メモ

`queuePosition`と`isNext`はQueue全体の順位ではなく、候補Taskが属する実際のmutually-exclusive contention set内の順位として扱う。複数の独立集合は同時にHeadを持つ。Queue timestampの本番値は呼出し側payloadではなくRepository内部Clockから取得し、時刻固定が必要なTestだけ依存注入する。
