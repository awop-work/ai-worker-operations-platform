# AWOP-06-09-R2: PR #17 公平Scheduler接続・受領Eligibility原子性修正

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（実運用Scheduler接続／受領Transaction原子性）
- 対応要件：`requirements/06-task-assignment.md` §9.1・§9.4、`requirements/07-conflict-and-gates.md` §10.4・§10.8、`requirements/10-deployment-and-quality.md` §18.2・§18.6、`requirements/13-decisions.md` A-25／B-09
- 対応AC：AWOP-06-09の公平Scheduler・安全処理予約・Atomic受領AC、20.1共通安全確認
- 親チケット：AWOP-06-09
- 対象Ticket：AWOP-06-09
- 対象PR：[Control Plane #17](https://github.com/awop-work/awop-control-plane/pull/17)
- 対象Head Branch：`codex/awop-06-09-parent-pr`
- 対象Head（起票時）：`e17d25bf78e49af22d9771972701ca247dd0a850`
- Base：`f81efc274f3ec21d666272ae807411d015ed6069`
- 依存：AWOP-06-09、AWOP-06-09-R1、AWOP-06-05、AWOP-02-07
- 所有Repository：`awop-control-plane`

## 修正判断

PR #17の最新レビュー（Head `e17d25b`、High 2件）は、親Ticketと要件が要求する安全不変条件に反する必須修正である。既存R1の受領Admission・Safety Queue修正を再実装せず、今回の実行経路接続と直列化境界だけを正式Follow-upへ分離する。

- `queue-scheduler.ts` の公平選択が実運用のdequeue／dispatch境界へ接続されず、SafetyOperationQueueもHeartbeat、Cancel、Lease失効、safe stop、Result／Report受領を重い処理より先に通す入口へ接続されていない。現在のままでは一つのProjectの高負荷処理が他Projectまたは安全操作を飢餓させ得る。
- `claim-reservation-transaction.ts` は通常受領で`readEligibility()`をReceipt境界のLockより前に一度だけ読み、Lock取得後に再検証しない。Permission、Membership、Conflict、Runner条件などの変更が読取と書込みの間にCommitすると、古いEligibilityのままClaim／Lease／Reservationを作成し得る。

## 目的

実運用のdequeue／dispatchがProject公平SchedulerとSafetyOperationQueueを必ず経由し、通常Taskより安全操作を先に処理できることを保証する。通常受領は、同じ直列化範囲で最新Eligibilityを再確認し、競合する変更をfail-closedにして部分状態を残さない。

## Write Scope

- `src/control-server/task-assignment/queue/queue-scheduler.ts`
- `src/control-server/task-assignment/queue/queue-repository.ts`
- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`
- `src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts`（実運用の受領入口を接続する場合に限る）
- `src/control-server/task-assignment/runner-selection/runner-selection.ts`（最新EligibilityのLock内再確認に必要な最小変更に限る）
- `tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts`
- `tests/unit/control-server/task-assignment/queue/queue-admission.test.ts`
- `tests/unit/control-server/task-assignment/queue/claim-reservation-admission.test.ts`（Conflict fence統合後のUnit double互換性を検証する場合に限る）
- `tests/unit/control-server/task-assignment/queue/queue-repository.test.ts`（存在する場合）
- `tests/unit/awop-06-02-claim-reservation-transaction.test.ts`
- `tests/unit/awop-06-03-claim-reservation-faults.test.ts`（Receipt境界の新しいLock後Eligibility順序へ期待値を更新する場合）
- `tests/unit/awop-06-04-child-task-receipt-transaction.test.ts`（Group outer transactionの競合retryを検証する場合に限る）
- `tests/integration/awop-06-09-project-fair-admission/`
- `tests/integration/awop-06-02-claim-reservation-transaction.test.ts`
- `tests/integration/awop-06-04-child-task-receipt-transaction.test.ts`（Conflict fence統合後のChild receipt fixture接続を検証する場合に限る）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-09-R2/`（担当Workerの本Ticket用Summaryだけ）

上記以外のPathは変更しない。`.github/workflows/ci.yml`、`tsconfig.control-plane-tests.json`、Prisma Schema／Migration、Web／Runner／Protocol、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は対象外とする。CI／Test収集の共有変更はAWOP-06-09-R1で受入済みのため、今回再度触らない。B-09の実測前にProductionの具体的な上限、待機時間、Scheduler重みを追加しない。

## 対象

- [x] 実運用のdequeue／dispatch入口がProject公平Schedulerを権威ある選択境界として使い、Project内のFIFO・依存・Conflict・Change Reservationの順序を維持する
- [x] Heartbeat、Cancel、Lease失効、safe stop、Execution Result／Report受領がSafetyOperationQueue（または同等の予約安全容量境界）へ必ず入り、新規Task、解析、Map、Artifactなどの重い処理に飢餓させられない
- [x] 通常受領のEligibility判定を、Receipt境界のLock内で再読するかSerializable＋retryへ統一し、Permission、Membership、Role、Dependency、Conflict、Queue順、Runner／Repository Binding、Runner空き枠の競合変更をfail-closedにする
- [x] Eligibilityが受領中に変わった場合、Claim、Lease、Change Reservation、Execution、Outboxを部分作成せず、既存の安定した拒否理由と再試行情報を返す
- [x] 同じProjectのFIFO、別Projectを比較しない境界、Safety操作の重複・順序・再送規則、B-09未決定値を保持する

## 受け入れ条件

- [x] 実運用のdequeue／dispatchが公平Schedulerを通ることをIntegration Testで示し、高負荷Projectがある状態でも複数Projectの候補がラウンドロビン等の決定的公平規則で選ばれる
- [x] SafetyOperationQueueのHeartbeat、Cancel、Lease失効、safe stop、Result／Report受領が重いTaskより先に処理され、Safety操作がProject公平選択で飢餓しないことをIntegration Testで示す
- [x] 受領中にPermission／Membership／Conflict／Runner条件などを変更するRaceで、古いEligibilityによるClaim、Lease、Reservation、Execution、Outboxが一つも残らず、拒否がfail-closedになる
- [x] 正常受領、同時受領、再送、rollbackで既存のAdmission・FIFO・Conflict・Change Reservationの意味と重複境界を変えない
- [x] B-09の実測前にProduction上限、Safety予約容量、Scheduler初期値・合否閾値を固定しない
- [x] 変更対象のUnit／Integration Test、Typecheck、ESLint、`git diff --check`が成功する。Repository-wide CIとPR #17の最新Head／CIはCoordinatorが別途確認する

## 検証

- [x] Queue Scheduler／Safety ingressのProject公平・Safety優先Unit Test
- [x] 実運用dequeue／dispatch経路の複数Project公平性・Safety非飢餓Integration Test
- [x] Eligibility再読またはSerializable retryのPermission／Membership／Conflict／Runner変更Race否定Integration Test
- [x] Claim／Lease／Reservation／Execution／Outboxのrollback、同時受領、重複再送Regression Test
- [x] 変更対象Typecheck、ESLint、`git diff --check`
- [x] PR #17の最新Head／CI（Coordinator確認）

## Coordinator統合操作

Workerの変更を元の#17 Head Branchへ反映し、baseとの差分、実運用入口の接続、Race否定Evidence、CIを確認する。Merge、force push、無関係な共有CI変更はこのFollow-upの受入範囲に含めない。

## 最新CI回帰（2026-09-14）

PR #17 Head `6ed3408`では通常checkとAdmission Unitは成功したが、必須のAWOP-06-04 child receipt database gateで9件中7件が失敗した。Child receiptの正常受領が`REJECTED`になり、並行受領の勝者が0件、再送ケースでdeadlock（PostgreSQL `40P01`）が発生している。最新main統合で追加されたConflict Decision fence／Child receiptの同一Transaction接続を確認し、要件を緩めずに最小修正と実DB回帰を行うこと。
