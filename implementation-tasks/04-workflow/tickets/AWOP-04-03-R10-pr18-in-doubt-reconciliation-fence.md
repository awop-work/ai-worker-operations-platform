# AWOP-04-03-R10: PR #18 IN_DOUBT reconciliation fence correction

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（IN_DOUBT／restart reconciliation／external-write fence）
- 対応要件：`requirements/04-workflow.md` §7.8、`requirements/10-deployment-and-quality.md` §18.2、§18.3、`requirements/13-decisions.md` A-10、A-20
- 対応AC：AWOP-04-03 AC-19、D2「重複提案を重複Taskへ変換しない」
- 親チケット：AWOP-04-03
- 先行Follow-up：AWOP-04-03-R7（DONE）
- 対象PR：[Control Plane #18](https://github.com/awop-work/awop-control-plane/pull/18)
- 対象Head Branch：`codex/awop-04-03-parent-pr`
- 所有Repository：`awop-control-plane`
- 依存：AWOP-04-02-D2、AWOP-04-03-R4、AWOP-04-03-R6、AWOP-04-03-R7（すべてDONE）
- 受入Evidence依存：AWOP-04-03-R13（R7 Integration Testのfresh typecheck／compiled artifact）

## 目的

再起動時の照合不能なreservationを`IN_DOUBT`として保持し、未解決のままControllerの外部書込みfenceを開かない。Server-owned Task／Executionの証拠が得られた場合だけ、再試行で`COMMITTED`または`RELEASED`へ安全に収束させる。

## 修正判断

R7の現行実装は、Task欠落・別Project・reader失敗などを`IN_DOUBT`へ書き換えた後、そのreservationをreconciled集合へ入れ、全体を`COMPLETE`として`externalWritesAllowed=true`にできる。また列挙が`RESERVED`だけで、既存`IN_DOUBT`を次回照合していない。§18.3の「Checkpoint、Worktree、Local Git、Remoteの照合前は新規実行／外部書込みを停止」と、A-10の再起動後状態照合を満たさないため、R7を再オープンせず本Follow-upで修正する。

## Write Scope

- `src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts`
- `src/control-server/workflow/controller-restart-reconciliation.ts`（reservation fence接続の変更が必要な場合だけ）
- `tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts`
- `tests/integration/awop-04-03-r7-reserved-reconciliation.test.ts`
- `tests/unit/awop-04-03-r10-in-doubt-reconciliation-fence.test.ts`（既存R7 Testの変更で不足する場合だけ）

実装時はこのRepository相対Pathの範囲だけを変更する。R6のReservation Repository／Prisma Schema／Migration、R5のproduction composition、R9のTask Plan validation、CI Workflow、Runner／Protocol、UI、main、PR Merge／Pushは変更しない。追加Pathが必要な場合は理由と必要Pathを`partial` Reportの`followup_requests`へ返す。

## 対象

- [x] `RESERVED`に加えて既存`IN_DOUBT`を再起動照合の入力として列挙する
- [x] `IN_DOUBT`、Task欠落、別Project、identity不一致、reader失敗を未解決として保持し、reconciled／完了済みへ誤登録しない
- [x] 未解決行が一つでもある間はreconciliation状態と外部書込みfenceを安全側へ保持する
- [x] 次回retryでServer-owned証拠を再読込し、`COMMITTED`／`RELEASED`へ遷移できる場合だけ未解決を解消する
- [x] 順次／並行／再起動をまたぐreconciliationが同じ永続最終状態へ収束する

## 対象外

- Task handoffのTask ID必須条件と`COMMITTED` guard（AWOP-04-03-R6）
- production ingressの基本composition（AWOP-04-03-R5）
- Task Planのproposal graph validation（AWOP-04-03-R9）
- Operation Journal全体のreplay一般化、Backup復元、Runner／Protocol、UI

## 受け入れ条件

- [x] Task欠落・別Project・reader障害で`IN_DOUBT`になったreservationは、同じattemptの完了・reconciled扱いにならず、外部書込みを許可しない
- [x] 再起動／再試行が`IN_DOUBT`行を再読込し、Server-owned Task／Executionとの一致確認なしに`COMMITTED`または`RELEASED`へ遷移させない
- [x] 未解決行が残る間、Controller Restart Reconciliationのfenceは`externalWritesAllowed=false`を維持する
- [x] 証拠が揃った再試行は一度だけ状態を収束させ、順次／並行再実行でTaskや状態変更を重複させない
- [x] Unit／専用DB Integration、変更対象TypeScript、対象Lint、`git diff --check`が成功する

## 検証

- [x] Unit Test（IN_DOUBT列挙、reader欠落／例外、越境、再試行成功、順次／並行再実行）
- [x] 専用`awop_test` DB Integration Test（再起動後のIN_DOUBT再読込、fence閉鎖、証拠取得後の収束）
- [x] 既存R7およびAWOP-04-02 reconciliation回帰、変更対象TypeScript、対象ESLint、`git diff --check`

## 実装メモ

process-localな`Set`やWorker由来の成功ラベルを照合根拠にしない。`IN_DOUBT`は明示的な未解決状態として永続化し、外部書込みの許可判定は全対象行のServer-owned照合結果から構成する。

## Coordinator受入Evidence（2026-09-15）

Worker-2 attempt-03は変更なしでcompleted。報告された4 PathはすべてWrite Scope内で、Unit 10/10、AWOP-04-02 D2 restart-reconciliation Unit 6/6、Control Plane test typecheck、対象ESLint、whitespace checkが成功した。Coordinator実行の専用`awop_test` R7 Integrationは3/3成功（失敗・skipなし）で、再起動後の`IN_DOUBT`再読込、fence閉鎖、Server-owned証拠取得後の収束を確認した。DB Gateはattempt-03では再実行していない。
