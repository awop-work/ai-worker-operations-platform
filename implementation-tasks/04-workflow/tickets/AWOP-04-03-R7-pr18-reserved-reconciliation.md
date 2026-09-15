# AWOP-04-03-R7: PR #18 RESERVED reservation reconciliation

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（restart reconciliation／未確定予約）
- 対応要件：`requirements/04-workflow.md` §7.8、`requirements/10-deployment-and-quality.md` §18.2、§18.3、`requirements/13-decisions.md` A-10、A-20
- 対応AC：AWOP-04-03 AC-19、D2「重複提案を重複Taskへ変換しない」
- 親チケット：AWOP-04-03
- 先行Follow-up：AWOP-04-03-R5、AWOP-04-03-R6
- 対象PR：[Control Plane #18](https://github.com/awop-work/awop-control-plane/pull/18)
- 対象Head Branch：`codex/awop-04-03-parent-pr`
- 所有Repository：`awop-control-plane`
- 依存：AWOP-04-02-D2、AWOP-04-03-R4、AWOP-04-03-R5、AWOP-04-03-R6

## 目的

Controller停止の直後に残った`RESERVED` Worker Task Proposal reservationを、再起動後のServer-owned Task／Execution状態と照合し、`COMMITTED`、`RELEASED`、`IN_DOUBT`のいずれかへ安全に収束させる。

## 修正判断

PR #18のHead `63596e3b86c818bd6ba3ade782c4e036c02af41f` への再レビューで、R4のreservationがreserve直後からhandoff完了まで`RESERVED`を保持する一方、Controller Restart Reconciliationからこの行を読み取り、既存Task／Execution／handoff結果と照合する経路がないと指摘された。同一ProposalをDUPLICATEとして拒否するだけでは、未確定のProposalを永久に進められない。18.3の再起動後照合・外部書込み停止と、R4の安全側reservation条件を満たすため、R5/R6のcompositionとhandoff契約確定後の独立Follow-upとする。

## Write Scope

- `src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts`
- `src/control-server/workflow/controller-restart-reconciliation.ts`
- `src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-production-composition.ts`
- `tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts`
- `tests/integration/awop-04-03-r7-reserved-reconciliation.test.ts`

実装時はこのRepository相対Pathの範囲だけを変更する。R6のReservation Repository／Prisma Schema／Migration、AWOP-04-02 Gate本体、Runner／Protocol、UI、main、PR Merge／Force Pushは変更しない。R5のcomposition fileを変更する場合はR5受入後に行い、同時編集しない。追加Pathが必要な場合はReportの`followup_requests`へ理由を返す。

## 対象

- [x] 起動時または既存Controller Restart Reconciliationの安全停止中に、Project-scopedな`RESERVED` reservationを列挙する
- [x] reservationのProposal／identityとServer-owned Task／Execution／handoff状態を照合し、既存Taskが確定済みならTask ID付きで`COMMITTED`へ収束する
- [x] Taskが未確認、参照が欠落、DB／readerが失敗した場合は安全側の`IN_DOUBT`または既存の拒否状態へ収束し、無条件再利用しない
- [x] Reconciliation完了前はWorker Proposalの外部書込みを停止し、完了後だけproduction ingressを利用可能にする

## 対象外

- Task handoffのTask ID必須条件とCOMMITTED guard（AWOP-04-03-R6）
- 新しいproduction ingressの基本composition（AWOP-04-03-R5）
- Operation Journal全体のreplay一般化、Backup復元、Runner／Protocol、UI

## 受け入れ条件

- [x] Controller再起動時にorphan `RESERVED` rowが検出され、実在するserver-owned Task／Executionとの一致なら一度だけ`COMMITTED`へ収束する
- [x] Taskが存在しない／別Project／identity不一致／reader失敗の場合、Taskを新規作成せず`IN_DOUBT`または理由付き安全拒否として保持する
- [x] reconciliationを再実行しても状態変更やTask作成を重複せず、並行再実行も一つの最終状態へ収束する
- [x] reconciliation完了前にproduction Worker Proposalを通さず、失敗時は外部書込みを許可しない
- [x] 変更後HeadでUnit／専用DB Integration、再起動・reader障害・越境否定系、TypeScript検査、対象Lint、`git diff --check`が成功する

## 検証

- [x] Unit Test（orphan、既存Task、別Project、reader失敗、再実行）
- [x] 専用DB Integration Test（Controller restart、RESERVED収束、Task件数、外部書込みfence）
- [x] 既存AWOP-04-02 reconciliation gateとの接続、変更対象Typecheck、ESLint、`git diff --check`

## 実装メモ

既存の`ControllerRestartReconciliation`の外部書込みfenceとR6のreservation状態／Task ID契約を再利用する。`RESERVED`を無条件にreleaseして再送可能にする方式は採用せず、照合不能は`IN_DOUBT`または既存の安全拒否として保持する。Server-owned readerでProjectとTask／Executionの実レコードを確認し、Worker payloadやprocess-local Setを根拠にしない。
