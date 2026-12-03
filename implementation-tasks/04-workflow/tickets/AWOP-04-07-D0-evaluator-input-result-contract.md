# AWOP-04-07-D0: Evaluator入力と評価結果Contract

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.1、7.6
- 対応AC：AC-02、AC-16
- 親チケット：AWOP-04-07
- 依存：AWOP-04-05、AWOP-04-06、AWOP-03-04
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/evaluator-input/`（新規。Contract Version、受け入れ条件、Implementation Result、Validationを結び付けるEvaluator入力Contractだけ）
- `src/control-server/workflow/evaluator-result/`（新規。受け入れ条件ごとの判定、合否／判断不能、理由、Evidenceを表すResult Contractだけ）
- `tests/unit/awop-04-07-d0-evaluator-input-result-contract.test.ts`
- `tests/integration/awop-04-07-d0-mock-evaluator-contract.test.ts`

実装は上記Pathに限定する。DB／Schema／Migration、永続化、API、Evaluator process、Supervisor再計画、Workflow／Execution管理、D1の再計画分類・stale適用、他Ticket、親Ticket、共有設定は変更しない。Mock Evaluator TestはContract Fixtureを使い、外部ProcessやDBを必要としない。

## Group実行Context

- Canonical Group：`AWOP-04-04+AWOP-04-06+AWOP-04-07`
- Integration target：`awop-control-plane:main`（Base SHA：`e0ae6f9134ad57e8180c05892224ff87d9c898ba`）
- Group Branch：`coordination/awop-04-04-04-06-20260915`
- Branch owner：Coordinator
- Group Worktree：Agent Tooling管理のcontrol-plane Session Worktree
- Child Ticket：`AWOP-04-07-D0`。D0受入後にD1へ進む
- 並行境界：既存の`AWOP-04-04-D1` Explore Acceptance／Task State、`AWOP-04-06` Validation Resultと異なるEvaluator Input／Result Contractと専用Testだけを変更する

## 目的

Contract Version、受け入れ条件、実装Result、ValidationをEvaluator入力へ固定し、評価項目とEvidence付き結果を型定義する。

## 対象

- [x] Evaluator入力をVersion固定する
- [x] 要求適合、範囲内、不要変更なし、品質妥当性を評価項目にする
- [x] 合格、不合格、判断不能を理由・Evidence付きで保存する
- [x] 対象Execution／Contract Version不一致を拒否する

## 受け入れ条件

- [x] ACごとの評価結果を追跡できる
- [x] 判断不能を合格へ変換しない
- [x] 対象外／不要変更を合格にしない

## 検証

- [x] Evaluator契約Unit Test
- [x] Mock Evaluator契約Test

## Coordinator実行記録

Attempt 01は`completed`で回収した。報告されたUnit 6件、Mock Evaluator Integration 2件、対象ESLint、Control-plane Test Typecheck、Architecture Check、File-size Check、`git diff --check`はいずれも成功。変更Pathは本TicketのWrite Scope内だった。

Coordinator Reviewでは要求したContract／Result ACを確認した。一方、この未公開内部Contractに`inputVersion`／`evaluatorInputVersion`、Resultの重複Field名など未使用の互換Aliasが複数あり、D0以外に利用者がいないことをRepository検索で確認した。既存利用者のないAliasを残さないよう変更を依頼し、Attempt 02をworker-2へ`none` profile／`control-plane`で再Dispatchした。Ticketは`IN_PROGRESS`を維持する。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-07-D0/20260915T094131Z-worker-2-attempt-01.md`。

Attempt 02は`completed`で回収した。未使用のcompatibility aliasを正規Contractから除去し、旧alias形状の入力をUnit Testで拒否する。Coordinatorは実装・Testの6変更PathがWrite Scope内であることを確認した。Unit 6/6、Mock Evaluator Integration 2/2、Control-plane Test Typecheck、対象ESLint、Architecture Check、File-size Check、tracked／untracked diff checkが成功。Coordinatorの再確認でも、INCONCLUSIVEと不要変更FAILがPASSへ変換されず、AC単位のResultと現在のExecution／Contract Version整合、Scope拒否が確認できた。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-07-D0/20260915T095939Z-worker-2-attempt-02.md`。
