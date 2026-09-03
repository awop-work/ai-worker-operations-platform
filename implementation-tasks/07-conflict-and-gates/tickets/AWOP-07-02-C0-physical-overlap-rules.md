# AWOP-07-02-C0: 物理範囲READ／WRITE判定

- 状態：READY
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.1、10.3、10.7
- 対応AC：AC-05、AC-15
- 親チケット：AWOP-07-02
- 依存：AWOP-07-01、AWOP-08-03

## Write Scope

- `src/control-server/conflict/conflict-physical-overlap.ts`
- `tests/unit/awop-07-02-physical-overlap.test.ts`
- `implementation-tasks/summaries/AWOP-07-02-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/control-server/conflict/conflict-input.ts`、`src/control-server/conflict/conflict-snapshot.ts`、Prisma Schema／Migration、Conflict Decisionの永続化・適用、API、既存Ticket、既存Summary、`package.json`、既存tsconfig、新しいTicket固有tsconfigは変更しない。既存Conflict Inputの型とSnapshotを利用し、追加Scopeが必要な場合は実装を広げずCoordinatorへ返す。

## 目的

File・Node単位のREAD／WRITE重なりを副作用なし関数で判定する。

## 対象

- [ ] READ/READを実行可能とする
- [ ] READ/WRITE、WRITE/WRITEの同一対象を排他する
- [ ] File、Node、追加、変更、削除の重なりを比較する

## 受け入れ条件

- [ ] READ同士を競合にしない
- [ ] 同じ対象へのREAD/WRITE、WRITE/WRITEを同時実行可にしない
- [ ] 同じSnapshotへ同じ結果を返す

## 検証

- [ ] 判定表Unit Test
