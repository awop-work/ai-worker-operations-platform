# AWOP-07-02-R1: PR #77レビュー追補（Task Snapshot境界とCanonical Target）

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PRレビュー追補）
- 種別：PRレビュー追補
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.3、10.7、[08 Map](../../../requirements/08-maps.md) 節13.11
- 対応AC：AC-05、AC-15
- 親チケット：AWOP-07-02
- 対象PR：#77（`codex/awop-07-02-pr`）
- 依存：AWOP-07-01、AWOP-07-02-C0、AWOP-07-02-C1、AWOP-07-02-C2

## 目的

`readConflictSnapshot(projectId, taskId)`が対象TaskのTask ImpactだけをConflict Inputへ取り込み、Map NodeのCanonicalな識別情報を物理判定が利用できる形で保持する。Project内の別TaskのImpactを対象Taskの判定へ混ぜない。

## Write Scope

- `src/control-server/conflict/conflict-input.ts`
- `src/control-server/conflict/conflict-snapshot.ts`
- `tests/unit/awop-07-01-conflict-input.test.ts`
- `tests/integration/awop-07-01-conflict-input-scope.test.ts`
- `tests/integration/awop-07-02-conflict-snapshot-task-scope.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-02-R1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

R2／R3の判定実装、既存C0〜C2のSummary／Ticket状態、Prisma Schema／Migration、API、Queue／Claim／Reservationの状態変更、`package.json`、Force Push、PR Mergeは変更しない。Canonical target情報を追加する場合も、既存のTask Impact／Map Node契約から導出できる最小限に限定し、未確定の範囲は確定情報として補わない。

## 対象

- [x] Snapshot取得時のTask Impactを要求されたTask IDへ限定する
- [x] Impact、Map Version、Map Node、Evidenceの参照集合を限定したImpactと整合させる
- [x] Map NodeのNode種別／識別Keyなど、File単位の判定に必要なCanonical target情報をvalidated inputへ保持する
- [x] 同一Projectに3つ以上のTaskがあるDB fixtureで、対象Task以外のImpactがSnapshotとC0／C1判定へ混入しないことを確認する

## 対象外

- Conflict判定規則そのものの変更
- 同じAPI契約のDecision分類、before／after遷移規則
- Project全体のTask一覧、Queue、Claim、Reservationを別Task比較用に収集する既存契約の再設計

## 受け入れ条件

- [x] `readConflictSnapshot(projectId, taskId)`の`input.taskImpacts`が対象TaskのImpactだけを含み、対象外TaskのImpact／Map／Evidenceを経由して判定対象へ入れない
- [x] 対象TaskのImpactに対応するMap NodeのCanonical target情報が、project scope validationとinput hashの対象として保持される
- [x] 対象Taskと同じProjectに無関係なTask Cを追加した3-Task fixtureで、Task A／Task BのSnapshotをC0／C1へ渡してもTask C由来のfalse conflict／semantic evidenceが生成されない
- [x] 既存のSnapshot必須参照、Project境界、決定性、既存Conflict Inputの不正入力拒否を維持する

## 検証

- [ ] `npm run build:repository-remaining`または対象Conflict Input／Snapshotを含む既存の型検査
- [ ] 対象Unit Testと`RUN_DATABASE_INTEGRATION=1`の専用Local `awop_test` DB Integration Test
- [ ] 対象Lint
- [ ] `git diff --check`

## 実装メモ

既存SnapshotのProject-wide取得を単に残してEvaluator側へ責務転嫁しない。Task ID、Map Node、Evidenceの関係を同一Repeatable Read transaction内で検証し、Canonical targetの欠落は推測で埋めず、後続判定が安全にレビューへ送れる情報として扱う。

## Evidence

- GitHub PR #77 review `5106012351`
- `requirements/07-conflict-and-gates.md` 節10.3、10.7
- `requirements/08-maps.md` 節13.11
- `requirements/12-acceptance-scenarios.md` AC-05、AC-15

## Coordinator Review

- 2026-09-04: attempt-06 の Report、実差分、受け入れ条件を確認した。`taskImpact.findMany` は要求された `taskId` で絞り込まれ、Map Version／Map Node／Evidence はその Impact 集合から導出される。Map Node の `mapKind`／`nodeKind`／`identityKey` は validated input と input hash に含まれる。
- 2026-09-04: 専用 `awop_test` PostgreSQL で `tests/integration/awop-07-02-conflict-snapshot-task-scope.test.ts` を実行し、3-Task fixture、Snapshot、C0／C1 evaluator の 1/1 test passed（0 failed、0 skipped）を確認した。局所 Unit、型検査、Lint、`git diff --check` も Report の成功結果と照合した。
- 判定: 受け入れ条件を満たすため、`AWOP-07-02-R1` を DONE とする。
