# AWOP-07-01-C1-R1: Conflict Snapshot入力Hash比較の補正

- 状態：DONE
- 優先度：P0
- 見積もり：1.5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.7
- 親チケット：AWOP-07-01-C1
- 依存：AWOP-07-01-C0、AWOP-07-01-C1
- 関連PR：#73

## 目的

Conflict Snapshotに含まれるmutableな入力が、個別Referenceのrevisionを変えない更新であっても、古い判定結果として見逃されないようにする。

## Write Scope

- `src/control-server/conflict/conflict-snapshot.ts`
- `tests/integration/awop-07-01-conflict-snapshot-read.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-01-C1-R1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/control-server/conflict/conflict-input.ts`、Prisma Schema／Migration、Conflict判定規則、Decision永続化・適用、既存Ticket状態、既存Summary、`package.json`、新しいTicket固有`tsconfig`は読み取り専用とする。`compareConflictSnapshots()`の公開契約を変更する場合は、既存呼出しとTestを同じScope内で更新し、Scopeを拡張しない。

## 対象

- [x] `compareConflictSnapshots()`が、Referenceの追加・欠落・revision差に加えてcanonical `inputHash`差も変更として扱う
- [x] `TaskRepository.baseCommitSha`だけを更新し、Repository revisionを変更しない場合でも`changed === true`になることを固定する
- [x] `TaskRepository.scope`だけを更新し、Repository revisionを変更しない場合でも`changed === true`になることを固定する
- [x] 既存のRepository revision変更、欠損Reference、Project境界検証の挙動を壊さない

## 対象外

- Snapshotへ新しいDomainまたはVersion列を追加すること
- `TaskRepository`のPrisma Schema／Migration変更
- Conflict判定結果の生成・永続化・適用
- Project内Snapshot読取のクエリ範囲・性能改善

## 受け入れ条件

- [x] 同じProjectのSnapshotでReference集合とrevisionが同じでも`inputHash`が異なる場合、比較結果が`changed: true`になる
- [x] `TaskRepository.baseCommitSha`のみの更新を専用loopback `awop_test`のDB Integration Testで検出できる
- [x] `TaskRepository.scope`のみの更新を専用loopback `awop_test`のDB Integration Testで検出できる
- [x] 既存のSnapshot読取、Project Scope、欠損Version、Reference revision差の契約を維持する

## 検証

- [x] `tests/integration/awop-07-01-conflict-snapshot-read.test.ts`の既存正常系・欠損Version・更新競合Test
- [x] `TaskRepository.baseCommitSha`単独更新のDB Integration回帰Test
- [x] `TaskRepository.scope`単独更新のDB Integration回帰Test
- [x] 対象TypeScript、対象ESLint、`git diff --check`

## Coordinator開始ゲート（2026-09-03）

- PR #73のレビューで、`compareConflictSnapshots()`が`inputHash`差を比較せず、`TaskRepository.baseCommitSha`／`scope`単独更新を`changed: false`として見逃すことを確認した。
- `requirements/07-conflict-and-gates.md` §10.7、AWOP-07-01親AC、AWOP-07-01-C1 ACは、判定後の更新を再確認し古い判定結果で順番逆転や二重受領を起こさないことを求めているため、仕様上の修正が必要である。
- PR #73の元Branchは`coordination/awop-07-01`、Integration targetは`main`、最新mainとのmerge baseは確認済みである。
- DB Integrationは指定された専用Local PostgreSQL `awop-local-postgres`上のloopback `awop_test`だけを使用し、外部Resource、staging、実データ、Credential値を要求しない。
- C0のFormal Ticket checkbox不整合は、WorkerのWrite Scope外としてCoordinatorが受入時にEvidenceと同期する。

## Coordinator実行注記（2026-09-03）

- Worker Hostの永続環境へ後からDB変数を追加できない場合、`local-test-db` Profileの事前検査だけを理由に実装を停止しない。
- Coordinatorが確認した専用ResourceはContainer `awop-local-postgres`内のloopback `awop_test`である。Workerは既存の承認済みローカルSecret機構から`TEST_DATABASE_URL`を一時注入して対象Integrationを実行し、値・Credential・接続文字列を出力・Summaryへ記録しない。安全条件を満たせない場合はDBへ接続せず、未検証として報告する。

## Coordinator再検証記録（2026-09-03）

- PR #73でmainへ取り込まれた`compareConflictSnapshots()`の実装と追加Integration TestをWrite Scope、AC、既存Summaryと突合した。mainの現行実装は`8f37208`に含まれ、Scope外の変更はない。
- 専用Container `awop-local-postgres`がhealthyで、loopback `awop_test`への接続受付を確認した。Credential値や接続文字列は記録・出力していない。
- `RUN_DATABASE_INTEGRATION=1`で対象`tests/integration/awop-07-01-conflict-snapshot-read.test.ts`を実行し、Snapshot読取、欠損Version、Repository revision更新、`baseCommitSha`単独更新、`scope`単独更新の5件がPASS、FAIL／SKIPは0件だった。
- Worker Summaryに記録された対象TypeScript、対象ESLint、`git diff --check`、inputHash比較のsmoke test成功結果も実差分と突合した。Repository全体回帰はValidation ownershipに従い統合Gate／PR CIへ委譲する。
- 実装とAcceptance Criteriaの検証自体は完了したが、Runtimeの最新attempt-03が`partial`のため、Coordinator Protocolに従い正式Ticket状態は`IN_PROGRESS`を維持する。partial outcomeを外部Blockerとは扱わず、`_accept`はcompleted attemptを確認してから実行する。
