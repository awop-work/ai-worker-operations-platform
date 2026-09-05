# AWOP-07-03-C1-R2: Conflict Decision適用Restore Generation Fence

- 状態：BACKLOG
- 優先度：P0
- 見積もり：3人日
- 対応要件：[07 Conflict Engine](../../../requirements/07-conflict-and-gates.md) 節10.7、[10 復旧性](../../../requirements/10-deployment-and-quality.md) 節18.3
- 対応AC：AC-04、AC-05、AC-15、20.1共通安全確認
- 親チケット：AWOP-07-03-C1
- 依存：AWOP-07-03-C0-R1、AWOP-07-03-C1-R1
- 発生元：PR #82 Review High 3

## Write Scope

- `src/control-server/conflict/conflict-decision-application.ts`
- `tests/unit/awop-07-03-conflict-decision-application.test.ts`
- `tests/integration/awop-07-03-conflict-decision-apply.test.ts`
- `implementation-tasks/summaries/AWOP-07-03-C1-R2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

C0 Repository／Decision、Generation Fence本体、Queue／Claim／Reservation mutation、API、Schema／Migration、Package、Ticket statusは変更しない。

## 目的

保存済みConflict Decisionを適用する同一Transactionでcurrent Restore Generationを再確認し、復元前世代のDecisionをQueue登録／受領／再開へ適用しない。

## 対象

- [ ] transaction-bound適用Gateへ保存済みDecisionの`restoreGeneration`を渡す
- [ ] 既存`assertCurrentGeneration`を同一Serializable Transaction内で実行する
- [ ] current generation不一致をfail-closedな再判定／適用拒否へ変換する

## 受け入れ条件

- [ ] 復元前世代のDecisionはSnapshotが一致しても適用できない
- [ ] current generation DecisionだけがPhase別適用Gateを通過する
- [ ] Generation確認と後続mutationの間にTransaction外TOCTOUを作らない

## 検証

- [ ] stale／current Restore Generation Unit Test
- [ ] 復元後の旧Decision適用拒否DB Integration Test
- [ ] 対象Typecheck／ESLint
- [ ] `git diff --check`
