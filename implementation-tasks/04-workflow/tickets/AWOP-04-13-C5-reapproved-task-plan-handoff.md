# AWOP-04-13-C5: Requester再承認からAssigneeの停止Task計画への接続

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：requirements/03-request-contract.md 6.5、requirements/04-workflow.md 7.3〜7.9、requirements/07-conflict-and-gates.md
- 対応AC：AC-08、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-X1、AWOP-04-13-P1
- 所有Repository：control-plane

## 第1フェーズの終了と引き継ぎ（2026-12-14）

再承認後の計画見直しを第2フェーズの[AWOP-17-11-C3](../../17-phase-2/tickets/AWOP-17-11-C3.md)・[C4](../../17-phase-2/tickets/AWOP-17-11-C4.md)へ引き継ぎ、第1フェーズの作業を終了した。

[旧版の実装記録](../../summaries/tickets/04-workflow/AWOP-04-13-C5/20261008T130913Z-worker-3-attempt-01.md)では停止Taskの選択と本人確認まで進んだ。現行のWorkflow `09de478` では、`src/contract_reapproval.rs` の新規申請時の抽出条件は `IN_PROGRESS`。Control Plane `3383236` の `request_plan_revision.rs` と `request_specification_change.rs` の計画変更は依頼者向けで、割当済みなら拒否する。

停止済みの `WAITING` を選び、依頼者とは別の担当者が自分のTaskだけを見直す経路は未確認。第2フェーズでは、旧Task・Plan・Claim・Executionと新契約・計画の対応を照合する。新計画で影響範囲と競合を再評価した結果を再開判定に渡す。以降のTypeScriptのパスは当時の調査記録として扱う。

## 目的

停止Taskに対するRequester本人の新Contract承認と、Assignee本人の計画見直しを正規入口で結ぶ。旧PlanのFixture直接updateや新Task ID生成だけで引継ぎを代用しない。

## Write Scope

- src/control-server/request/reapproval-default-ports.ts
- src/control-server/request/reapproval-persistence.ts
- src/control-server/request/request-plan-control.ts
- src/control-server/persistence/stopped-task-plan-handoff.ts
- src/control-server/persistence/task-plan-repository-storage.ts
- src/control-server/persistence/task-plan-repository-input.ts
- src/control-server/persistence/task-plan-repository-contract.ts
- tests/unit/awop-04-13-reapproved-plan-handoff.test.ts
- tests/integration/awop-04-13-reapproved-plan-handoff.test.ts

## 対象

- [ ] X1 §2と現Requester再承認／Assignee単独Task見直しの入口を読み、正規carrier・現在性fence・必要な追加callerを実装前に最小案として返す。Requesterの全Plan見直し権限を割当済み他Taskへ広げない
- [ ] 保存済みScope proposalと停止Taskを根拠に、正規Requester APIがWAITING affected Taskを選べるようにする。callerの任意affectedTaskIdsやAssigneeによるRequester偽装を拒否する
- [ ] 新immutable Contract Approval後、当該Assigneeの受理済みSupervisor提案を、旧Task／Plan／Version／Claim／Executionと新Contract／Planへ明示対応付けする限定transactionを接続する
- [ ] Task ID／Assignee／Claim／Reservation／Group等の保持・変更を正式提案と既存Domainへ結び、名前やgoalの一致から推定しない。新Executionの発行はC2の既存再開fenceを使う
- [ ] 現在Map／Planned Impact／Conflictを再評価し、C2の最新承認target再提出へ必要な正規handoffを渡す。旧Approvalや旧Scope targetを再利用して復帰しない

## 対象外

- C1 Transport／通常Factory、C4 Admission／Impact内部、C2 Recovery Controller／Resubmission Repository、C6初期Map、V1 Fixture、Runner／Protocol／Web、Schema／Migration、外部操作、Commit／Push
- 他AssigneeのTask変更、Task Contract上書き、Gate自動承認、停止未確認の新Execution、Task Impact／Plan変更の成功直接seed

## 受け入れ条件

- [ ] RequesterとAssigneeを別人にした正規Approval→Assignee提案→停止Task対応→現在Planned Impact／Conflict→C2再開fenceへ到達する
- [ ] 別本人／Project／Request／Root、旧Contract／Plan／Task／Execution／Scope target、対応表のないClaim、任意affectedTaskIds、並行提案を拒否・冪等化し部分更新を残さない
- [ ] 型／Unit／隔離DB正常・否定・rollback／diffが成功し、必要な後続callerと未達を具体的にReportする

## 実行Contextと所有移管

attempt01のReportと4 Pathを確認・回収した。RequesterのWAITING選択とActor拒否、54 Unit／scoped compile／Lint／diff成功を保持する。Assigneeの新Contract後の停止Task相談carrierが未確定であり、同じ調査や54 Unitを再Dispatchで反復しない。次割当はCoordinatorが必要carrier／callerと非重複Scopeを確定してから行い、担当Scope内の失敗は同作業で修正・影響検証を継続する。DB不可の固定HostへDBだけの反復を指示しない。通常作成→DONEの成功経路をこの再承認前提だけで止めない。

X1の指定Reportを根拠にする。C1がRequester-only既存APIとWAITING除外、C2が正式Plan対応とapprovalTarget更新不足を報告した。C4のrequest-plan-control／task-plan-repository-storage／contractは本Ticketへ移管し、以後C4は初期Admission／Impactモジュールと専用Testだけを変更する。C1の旧探索／結果続行は保持する。C5は認証済みcallerの最小接続を提案し、Scope外のCarrier／Callerを独自に実装しない。Sourceより先にActorと旧・新参照の正規型を確定する。Task JSON／Ticket／SummaryをWorkerが作らない。実DBはCoordinatorが補う。
