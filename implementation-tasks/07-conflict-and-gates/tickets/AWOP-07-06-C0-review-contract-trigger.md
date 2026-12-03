# AWOP-07-06-C0: Conflict Review契約と起動条件

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.5
- 対応AC：AC-05、AC-15、AC-19
- 親チケット：AWOP-07-06
- 依存：AWOP-07-04、IP-04のSupervisor Adapter

## 目的

機械判定で解消できない意味関係だけをConflict Reviewへ送り、Version固定したSupervisor入出力Contractを定義する。

## 対象

- [x] Conflict Review input／result Schemaを定義する
- [x] Contract、Task Impact、Map Version、Evidenceを固定する
- [x] 要件10.5で定義されたDecision候補と理由を返す
- [x] NEEDS_HUMAN_DECISIONへの振り分けを定義する
- [x] Review ArtifactとAuditを関連付ける

## 受け入れ条件

- [x] 機械判定で明らかな入力にReviewを起動しない
- [x] Review専用Workerを作成しない
- [x] Supervisor結果をVersion検査なしで適用しない

## 検証

- [x] Review起動条件Unit Test
- [x] Mock Supervisor契約Test

## Write Scope

- `src/control-server/conflict/conflict-review-contract.ts`（新規。既存Conflict Input／Snapshot／DecisionとSupervisor境界を再利用した、Version固定のReview input／result、Decision候補、理由、Evidence、Artifact／Audit参照のContractだけ）
- `src/control-server/conflict/conflict-review-trigger.ts`（新規。機械判定で明らかな入力を起動せず、Requester／Explore後に残る意味上のTask関係だけをReview対象とする副作用なしの起動条件だけ）
- `tests/unit/awop-07-06-c0-conflict-review-contract-trigger.test.ts`（Review起動条件、既存5種類のDecision候補・理由、Version／Scope境界、Mock Supervisor入出力を検証する最小Unit Testだけ）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-06-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`conflict-input.ts`、`conflict-snapshot.ts`、`conflict-decision.ts`、Conflict Decision永続化／適用、Supervisor Adapter内部、Runner選択、Offline再開、Review Artifact／Audit永続化、Task／Queue／Claim／Reservation mutation、Human Gate lifecycle、API／UI、Prisma Schema／Migration、既存Test、`package.json`、共有tsconfig、Ticket statusは変更しない。C1のRunner切替・Offline復旧へ先取りせず、実行・保存接続や追加Schemaが必要になった場合は実装を広げずCoordinatorへ返す。

## Coordinator受入記録

2026-09-15: attempt-01のReport、Summary、実差分を確認した。変更は指定されたConflict Review Contract／Triggerと専用Unit Testに限定されている。既存のConflict Input／Snapshotを再検証し、Project／Task、Contract、Task Impact、Map Version、Evidence、Snapshot ID／Hashを固定したSupervisor入出力を構成している。Decision候補5種類、Artifact／Audit参照、Supervisor Proposalの境界を定義し、機械判定済み・Requester／Explore未完了・未知状態ではReviewを起動しない副作用なしTriggerを確認した。型検査、対象Lint、compiled Test、Unit Test 5件、`git diff --check`が成功しているためC0を受入可能とする。Runner選択、Offline再開、永続化、API／UIはC1以降の対象として変更されていない。
