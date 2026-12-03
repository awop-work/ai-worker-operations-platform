# AWOP-04-07-D1: 不合格分類と再計画Proposal

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.1、7.6
- 対応AC：AC-02、AC-16
- 親チケット：AWOP-04-07
- 依存：AWOP-04-07-D0

## Write Scope

- `src/control-server/workflow/evaluator-replan/`（新規。D0の正規化済みEvaluator Resultと現在Execution／Contract identityを照合し、不合格理由を4分類してSupervisor向けの型付き再計画Proposalを返す。永続化、Task作成、Supervisorの判断／Execution、D0 Contract変更、汎用Scoring Frameworkは含めない）
- `tests/unit/awop-04-07-d1-replan-classification-stale.test.ts`（分類、Contract／Execution不一致、判断不能、重複Resultを検証）

## 目的

不合格理由を追加調査、実装修正、方針変更、判断要求へ分類し、Supervisorが次処理を選べる再計画Proposalへ変換する。

## 対象

- [x] 不合格理由を4分類する
- [x] Supervisor向け再計画Proposalを型定義する
- [x] stale Execution／Contract Resultを拒否する
- [x] 重複Resultを重複再計画へ変換しない

## 受け入れ条件

- [x] 不合格時に構造化された次処理材料を返す
- [x] stale評価結果を現在Executionへ適用しない
- [x] 汎用Scoring Frameworkを追加しない

## 検証

- [x] Contract不一致、判断不能、重複Result否定Test

## Coordinator実行記録

Attempt 01のReportと3つの変更Pathを照合し、すべてWrite Scope内であることを確認した。再計画を追加調査／実装修正／方針変更／判断要求に分類し、型付きProposalへ対応する次処理とEvaluator Evidenceを含める。stale Execution／ContractはProposalを返す前に拒否し、既処理Resultは重複Proposalへ変換しない。汎用Scoring Framework、永続化、Task作成は追加していない。

専用Unit Test 4件、`typecheck:repository-remaining`、`typecheck:control-plane-tests`、対象ESLint、Architecture Check、File-size Check（既存package-lock警告のみ、失敗なし）、差分Checkが成功。Unit Testは4分類、Execution／Contract不一致、INCONCLUSIVE、重複Resultを確認した。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-07-D1/20260915T101434Z-worker-1-attempt-01.md`; Runtimeの`src/control-server/workflow/evaluator-replan/`、`tests/unit/awop-04-07-d1-replan-classification-stale.test.ts`。
