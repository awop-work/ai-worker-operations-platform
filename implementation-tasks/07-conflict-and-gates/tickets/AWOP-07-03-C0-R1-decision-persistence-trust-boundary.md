# AWOP-07-03-C0-R1: Conflict Decision永続化Trust Boundary

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[02 Project Scope](../../../requirements/02-project-access.md) 節4.5、[07 Conflict Engine](../../../requirements/07-conflict-and-gates.md) 節10.7、[10 復旧性](../../../requirements/10-deployment-and-quality.md) 節18.3
- 対応AC：AC-04、AC-05、AC-15、20.1共通安全確認
- 親チケット：AWOP-07-03-C0
- 依存：AWOP-07-03-C0、AWOP-01-04
- 発生元：PR #82 Review High 2〜4、Medium 1

## Write Scope

- `src/control-server/conflict/conflict-decision.ts`
- `src/control-server/persistence/conflict-decision-repository.ts`
- `tests/unit/awop-07-03-conflict-decision.test.ts`
- `tests/integration/awop-07-03-conflict-decision-persistence.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-03-C0-R1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Schema／Migration、Conflict Input／Snapshotの生成、API、Queue／Claim／Reservation mutation、Generation Fence本体、Package、Ticket statusは変更しない。既存`generation-fence.ts`と保存済みSnapshot契約を再利用し、後方互換の未検証入力経路は残さない。

## 目的

Conflict Decisionのwrite／readをProject非推測、current Restore Generation、Snapshot hash integrity、Snapshot参照bindingを満たす永続化Trust Boundaryにする。

## 対象

- [x] readを`projectId + conflictDecisionId`でscope付き検索し、別Projectと不存在を同じ外部結果にする
- [x] createをcurrent Restore Generation fenceと同一Transactionで実行する
- [x] write／readで`inputSnapshot.input`からhashとDecision identityを再計算する
- [x] `conflictingTaskIds`をSnapshot内のrelated Task／dependency／claim／reservation参照へ制約する
- [x] `targetNodeIds`をSnapshot内のTask ImpactのMap Node参照へ制約する
- [x] `decidedBy`をtrusted callerが渡すServer-owned actor identityへbindingし、Decision内の自由な差替えを拒否する

## 受け入れ条件

- [x] cross-project IDと存在しないIDから他Project Decisionの存在を区別できない
- [x] `isCurrent: false`のRestore GenerationではDecisionを保存できない
- [x] Snapshot内Revision改変＋旧hash／identityの入力をDB write前に拒否する
- [x] Snapshotと無関係なTask／Node／actorをDecisionへ保存できない
- [x] current generation、同一Project、再計算hash、参照bindingが成立するDecisionは保存・読取できる

## 検証

- [x] Project oracle／hash改変／参照binding Unit Test
- [x] current／stale Restore Generationとcross-project read DB Integration Test
- [x] `npm run db:validate`
- [x] 対象Typecheck／ESLint
- [x] `git diff --check`

## Coordinator Review

2026-09-05、attempt-04のWorker Summary、実差分、ACを突合した。Unit 10件、対象ESLint、`npm run typecheck:web`、`npm run db:validate`、`git diff --check`が成功し、専用loopback `awop_test`でDB Integration 3/3成功、Fixture Cleanup 0/0/0をCoordinatorが再確認した。Project-scoped read、current Restore Generation fence、Snapshot hash／identity再計算、Task／Node／actor bindingの否定系を確認したため、本Ticketを`DONE`とする。Repository-wide回帰はIntegration Gate／PR CIへ委譲する。
