# AWOP-07-02-R4: PR #77レビュー追補（Reservation由来RepositoryのScope境界）

- 状態：BACKLOG
- 優先度：P0
- 見積もり：3人日（PRレビュー追補）
- 種別：PRレビュー追補
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.3、10.7
- 対応AC：AC-15
- 親チケット：AWOP-07-02
- 対象PR：#77（`codex/awop-07-02-pr`）
- 依存：AWOP-07-01-C1、AWOP-07-02-R1

## 目的

Project-wideに収集されるChange ReservationのRepositoryを、対象Taskの物理変更Scopeと同一視しない。`readConflictSnapshot(projectId, taskId)`が、対象Taskの`TaskRepository`／対象ImpactのMap Versionから導出されるRepositoryだけをPhysical evaluatorの対象集合へ渡し、無関係TaskのReservationだけで対象Taskを偽の`NEEDS_REVIEW`へ送らない境界を固定する。

## Write Scope

- `src/control-server/conflict/conflict-snapshot.ts`
- `tests/integration/awop-07-02-conflict-snapshot-reservation-scope.test.ts`
- `implementation-tasks/summaries/AWOP-07-02-R4/`（新規Summaryのみ）

既存R1〜R3のSource／Test、`src/control-server/conflict/conflict-input.ts`、Prisma Schema／Migration、API、Queue／Claim／Reservationの状態変更、`package.json`、既存Integration Test、Ticket status、Force Push、PR Mergeは変更しない。ReservationのProject-wide revisionと関係整合性は維持し、物理ScopeだけをTask-owned repository集合から導出する。Conflict Input契約の変更が避けられない場合は実装を広げずCoordinatorへ返す。

## 対象

- [ ] Physical target用Repository集合を対象TaskのTaskRepositoryと対象ImpactのMap Versionから導出する
- [ ] Project-wide Reservationのcontext-only Repositoryを対象TaskのFile／Node Scope unknown判定へ混入させない
- [ ] Reservation自体のrevision、Project境界、Claim／Task関係、Snapshot referenceを維持する
- [ ] 無関係Taskが別RepositoryへHeld Reservationを持つ3-Task以上のDB fixtureで、対象TaskのSnapshotとPhysical evaluatorが偽の`NEEDS_REVIEW`にならないことを確認する

## 対象外

- Physical overlapのPath coverage規則（R2）
- Semantic Impactの判定規則（R3／R5）
- Queue／Claim／Change ReservationのProject-wide収集契約そのものの再設計
- Conflict Decisionの永続化・適用、API、Schema／Migration

## 受け入れ条件

- [ ] 対象Task AがRepository AだけをTask-owned Scopeとして持ち、無関係Task CのReservationだけがRepository Bにある場合、Aの`input.repositories`へBを物理対象として追加しない
- [ ] AのSnapshotはCのReservation revisionとProject／Task／Claim関係を従来どおり保持し、Reservationのstale確認に必要なreferenceを失わない
- [ ] Aのanalysis scopeに対応しないRepository BをReservationだけで追加しないため、AのPhysical evaluatorが偽の`FILE_ACCESS_MODE_UNKNOWN`／`NEEDS_REVIEW`にならない
- [ ] 対象Taskの実Repository欠損、Reservationの関係不整合、Project境界違反は従来どおり安全に拒否する
- [ ] 同じDB入力を順序違いで読んでもSnapshot hashとPhysical結果が決定的である

## 検証

- [ ] `tests/integration/awop-07-02-conflict-snapshot-reservation-scope.test.ts`
- [ ] 既存 `tests/integration/awop-07-02-conflict-snapshot-task-scope.test.ts` の回帰確認
- [ ] 対象Conflict moduleの型検査
- [ ] 対象Lint
- [ ] `RUN_DATABASE_INTEGRATION=1`の専用Local `awop_test` DB Integration Test
- [ ] `git diff --check`

## 実装メモ

ReservationはConflict Snapshotのrevision／stale判定に必要なcontextとして保持するが、物理的な対象Repository集合の根拠にはしない。対象Taskが実際に宣言またはImpactを持つRepositoryと、Project-wide contextのRepositoryを契約上混ぜない。未確定なRepositoryを独立と仮定せず、関係を検証できない場合は安全に失敗させる。

## Evidence

- GitHub PR #77再レビュー `5106012351` High 2
- `requirements/07-conflict-and-gates.md` 節10.3、10.7
- `requirements/12-acceptance-scenarios.md` AC-15
