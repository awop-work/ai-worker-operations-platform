# AWOP-06-09: Project公平なAdmissionと安全処理予約

- 状態：BACKLOG
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/06-task-assignment.md` 9.1、9.4、`requirements/07-conflict-and-gates.md` 10.4、10.8、`requirements/10-deployment-and-quality.md` 18.2、18.6、`requirements/13-decisions.md` 21.1 A-25、21.2 B-09
- 対応AC：AC-23、20.1
- 依存：AWOP-13-20、AWOP-06-05、AWOP-02-07
- 所有Repository：`awop-control-plane`

## 目的

Project単位とサービス全体のAdmissionをboundedにし、Heartbeat等の安全処理を保護しながら、Project公平に実行候補を選ぶ。

## Write Scope

- `src/control-server/task-assignment/queue/`
- `src/control-server/task-assignment/eligibility-reasons-contract.ts`
- `src/control-server/health.ts`
- `tests/unit/control-server/task-assignment/queue/`
- `tests/integration/awop-06-09-project-fair-admission/`

実装時はこのRepository相対Pathの範囲だけを変更する。既存のProject内FIFO、依存、Conflict、Change Reservationの正本を再実装せず、既存Admission Transactionへ接続する。

## 対象

- [ ] Runnable Queueと高負荷Job QueueのProject単位・サービス全体の上限を、投入、受領、Claim、Lease、ReservationのAtomic判定へ接続する
- [ ] 上限到達時に部分状態をCommitせず、安定した理由Codeと再試行可能時刻を返す
- [ ] Heartbeat、Cancel、Lease失効、safe stop、Execution Result／Report受領を予約容量または分離Queueで高負荷Task・解析・Map・Artifact処理より先に扱う
- [ ] 複数Projectの候補から公平に選び、一つの高負荷Projectが他Projectを飢餓状態にしないScheduler境界を実装する
- [ ] Project内のFIFO、依存関係、Conflict、Change Reservationを維持し、Project間の意味比較を行わない。別Canonical IdentityのForkは同じProjectまたは別Projectに独立所属でき、同じProjectの場合だけRepository横断判定に含める
- [ ] 上限、同時実行数、予約容量、待機・再試行値をB-09の実測前にProduction値として固定しない

## 対象外

- Canonical Repository Identityと登録／移動（AWOP-02-09で扱う）
- 既存AWOP-06-05のProject内FIFO、依存、Queue orderingの再設計
- Web画面、Local Runner process制御、外部Git操作、分散Controllerの導入
- AWOP-10-08のLoad／Soak実測とB-09の最終数値決定

## 受け入れ条件

- [ ] Projectまたはサービス全体の上限到達時、受領または投入が拒否され、Claim、Lease、Reservation、Outboxの部分状態を残さない
- [ ] 拒否は安定した理由Codeと再試行可能時刻を返し、受理済みHeartbeat、Cancel、Lease失効、safe stop、Result／Reportを暗黙に破棄しない
- [ ] 高負荷Taskを持つ一つのProjectが、他Projectの実行可能候補を飢餓状態にしない
- [ ] Project内では既存FIFO、依存、Conflict、Change Reservationの順序と判定を変えない
- [ ] 別Canonical IdentityのForkを同一Projectと別Projectへ配置した場合、同一Projectの場合だけRepository横断のConflict、依存、FIFO、Change Reservation判定を行う
- [ ] 同一入力のAdmission結果とFairness判定が決定的で、再送や同時実行で二重受領しない
- [ ] B-09の測定前に具体的なProduction上限や待機値を決定しない

## 検証

- [ ] Admission理由、Project fairness、予約容量のUnit Test
- [ ] Project上限・サービス上限・同時受領のDatabase／Concurrency Integration Test
- [ ] 高負荷Projectと低負荷Projectの飢餓防止、Safety operation優先、再試行時刻の否定／障害Test
- [ ] Transaction rollback、重複再送、同一Project FIFO・依存・Conflict維持のTest
- [ ] `git diff --check`とControl Serverの局所Validation

## 実装メモ

既存のProject-local Queue orderingとEligibilityを再利用し、Service-wide SchedulerはProjectごとの候補を公平に選ぶ薄い境界として実装する。Productionの具体値はAWOP-10-08-C0／C1の2 GB・4 GB実測とB-09承認に委ね、未決定値をSchema defaultや暗黙の定数へ入れない。
