# AWOP-07-08-C0: Blocker Schemaと回復手順

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.1から12.3
- 対応AC：AC-07、AC-11
- 親チケット：AWOP-07-08
- 依存：AWOP-07-05、AWOP-07-07

## Write Scope

- `src/control-server/workflow/blocker-contract.ts`（新規。WAITING理由を利用者向けBLOCKED状態へ変えず、Blocker種別、対象Task、解除者、対象画面、番号付き手順、選択肢の影響、確認条件、再開工程、Escalation先を構造化する純粋なContract／Validationだけ）
- `tests/unit/awop-07-08-c0-blocker-contract.test.ts`（解除手順の必須項目、機械的解除条件とHuman判断の分離、曖昧な説明の拒否を確認する最小Unit Testだけ）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-08-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のHuman Gate Domain／認可、Task状態・WAITING mutation、Execution／Queue／Runner再接続、Blocker永続化Schema／Migration、API／UI、外部CI取得、既存Test、`package.json`、共有tsconfig、Ticket status、README、EXECUTION_ORDER、mainは変更しない。C0はContractと入力検査に限定し、自動回復・最新条件再確認・新Execution作成はC1へ渡す。利用者向けのTask `BLOCKED`状態や自動的な仕様判断を追加しない。

## 目的

WAITING理由をBlockerとして、解除者・対象画面・番号付き手順・確認条件・再開工程まで構造化する。

## 対象

- [x] Blocker種別、Task、作成理由、再開工程を定義する
- [x] 解除者、対象画面、番号付き手順、選択肢影響を保存する
- [x] 機械的解除条件とエスカレーション先を定義する

## 受け入れ条件

- [x] 「確認してください」だけの解除説明を許可しない
- [x] Blockerごとに解除者、操作、確認条件、再開工程を取得できる
- [x] WAITINGとは別の利用者向けBLOCKED状態を追加しない

## 検証

- [x] Blocker Schema Unit Test

## Coordinator開始ゲート（2026-09-15）

- AWOP-07-05とAWOP-07-07は`DONE`で、FIFO再判定とHuman Gateの既存契約を利用できる。
- `BLOCKED`はWAITING理由と解除条件を表す内部情報であり、利用者向けTask状態を増やさない。C0ではこの境界をContractとして固定する。
- C0は回復処理や永続化を実装せず、既存Workflowへ接続するための入力形式だけを提供する。依存完了、Runner再接続、承認反映、退出済み承認者の自動回復はC1の受入範囲とする。

## Coordinator受入記録（2026-09-15）

- [x] attempt-01の`completed` Reportを確認し、`_collect AWOP-07-08-C0`を実行した。
- [x] 実差分が`blocker-contract.ts`とC0固有Unit Testの2ファイルだけで、Write Scope内に限定されていることを確認した。既存Human Gate、Task／Execution mutation、永続化、API／UIは変更されていない。
- [x] Focused Unit Test 3件、Standalone strict TypeScript check、対象ESLint、`git diff --check`の成功を確認した。
- [x] Blocker種別、解除Authority、対象画面、番号付き手順、選択肢影響、機械的解除条件、Human Gate／Escalation、再開工程が構造化され、Task状態は`WAITING`のまま保持されることを確認した。
- [x] Repository-wide typecheckに残る既存`conflict-review-trigger.ts`のScope外エラーは、本Ticketの局所受入を阻害しないものとして記録した。不要な全体回帰Testは追加していない。
