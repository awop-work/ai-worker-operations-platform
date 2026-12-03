# AWOP-06-01-I1: Project／Task／Runner Eligibility統合試験

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（親C0／C1の工数へ二重計上しないIntegration Follow-up）
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) 節9.1、9.3
- 対応AC：AC-03、AC-06、AC-07
- 親チケット：AWOP-06-01
- 依存：AWOP-06-01-C0、AWOP-06-01-C1、AWOP-07-03、AWOP-08-03、AWOP-02-03、AWOP-05-05

## Group実行Context

- Canonical Group：`AWOP-06-01`
- Integration target：`main`
- Base SHA：`4059a1387b6651b3dde48fe78cc78236e063b136`
- Group Branch：`awop-06-01-group`
- Branch owner：Coordinator
- Group Worktree：本Group専用Worktree
- 実行方式：C0／C1受入済み差分を保持した同一Group Branch上で、I1を逐次実装する

## 目的

受入済みのProject、Task、Runnerに対応するVersion固定Projectionを一つのEligibility入力へ組み立て、C0の受領PredicateとC1の理由Contractが親の受領条件を一貫して判定することを確認する。

## Write Scope

- `tests/integration/awop-06-01-eligibility/eligibility.test.ts`（新規。Project／Task／Runner Projectionを組み立てる統合Contract Test）
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-01-I1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

C0／C1のSource／Unit Test、Project／Role／Permission、Conflict、Map、Runner、Repository、Claim／Lease／Reservation／Execution、Queue、API、UI、Schema／Migration、`package.json`、既存tsconfig、Ticket status、既存Summaryは変更しない。実DB接続、Migration、外部Service、Credential、Runner起動、受領Transactionは扱わず、既存の型付きProjectionと純粋Contractを統合して検証する。既存のTest収集設定で解決できない場合は設定を変更せずCoordinatorへ返す。

## 対象

- [x] Project Scope内のMembership／Role／Permission、Task／依存／Group、Conflict／Map／Queue、Runner／Binding／Session／Adapter／実行制限／枠を一つの固定入力へ組み立てる
- [x] 全条件が成立する入力で、C0が受領UserとRunnerを同時に確定し、C1が理由なしの結果を返す
- [x] Project／Task／Runnerの不整合またはstale Versionを受領不可とし、C1が理由、次の操作者、解除条件、Version情報を返す
- [x] 同一入力Versionに対するC0／C1の結果が決定的で、入力Projectionを変更しない

## 対象外

- Claim、Lease、Change Reservation、Executionの作成または競合制御
- Project／Task／Runner Repositoryの新規実装、DB Fixture、Migration
- Conflict Engine、Map Analyzer、Queue、Runner Sessionの内部判定
- API／UI接続、disabled表示、外部環境操作、実Runner起動
- C0／C1へ新しい公開Contractまたは機能を追加すること

## 受け入れ条件

- [x] Project、Task、RunnerのProjectionが同じProject／Task／Runnerへ結合され、Client指定IDだけを根拠にしない受領判定を確認できる
- [x] 有効な入力で一つの判定からAssignee Userと実行Runnerの両方が確定する
- [x] Assignee未設定またはMembership／Permission失効、Runner枠不足、Binding不一致、stale Versionの少なくとも代表否定系が受領不可になる
- [x] 否定結果がC1の安定Reason Code、次の操作者、解除条件、Version情報を返す
- [x] 同じ入力Versionへの反復結果が一致し、入力Projectionが変更されない

## 検証

- [x] I1統合Test（Jiti／Node.js直接実行）
- [x] 対象Integration TestのESLint
- [x] 対象Source／Testを含む既存の局所TypeScript確認。既存の範囲外エラーはSummaryへ記録する
- [x] `git diff --check`

## 実装メモ

C0の`EligibilityInput`と`evaluateTaskReceiptEligibility`、C1の`evaluateTaskReceiptEligibilityReasons`をそのまま利用する。Project／Task／Runnerを表すFixtureはTest内の信頼済みProjectionとして最小限に定義し、未実装のRepository接続や親後続のClaim Transactionを先取りしない。

## Coordinator Review

2026-09-06にattempt-02のReport、Summary、実差分を突合した。変更は本TicketのWrite ScopeであるIntegration TestとSummaryだけで、Project／Task／Runnerの固定ProjectionをC0／C1へ結合している。正常系ではAssignee UserとRunnerを同時に確定し、否定系ではProject Scope、Assignee、Membership、Permission、Runner枠、Binding、stale Map Versionを受領不可として、Reason Code、次の操作者、解除条件、Version情報を確認した。入力Projectionの非変更性と結果の決定性も確認した。

統合Test 3件、対象ESLint、`git diff --check`は成功した。`npx tsc -p tsconfig.spikes.json --noEmit --pretty false`は既存C0 Unit Testの範囲外2件の型エラーで失敗したが、I1 Test由来のエラーはない。Repository全体Full CheckはGroup Integration Gate／PR CIへ委譲する。
