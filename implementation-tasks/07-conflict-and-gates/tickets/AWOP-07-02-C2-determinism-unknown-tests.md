# AWOP-07-02-C2: 決定性・未知範囲・Property Test

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.1、10.3、10.7
- 対応AC：AC-05、AC-15
- 親チケット：AWOP-07-02
- 依存：AWOP-07-02-C0、AWOP-07-02-C1

## Write Scope

- `src/control-server/conflict/conflict-semantic-impact.ts`（C1の意味判定を引き継ぐ未知範囲・対称性・決定性の変更だけ）
- `tests/unit/awop-07-02-determinism-unknown.test.ts`（新規）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-02-C2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/control-server/conflict/conflict-input.ts`、`src/control-server/conflict/conflict-snapshot.ts`、`src/control-server/conflict/conflict-physical-overlap.ts`、Prisma Schema／Migration、Conflict Decisionの永続化・適用、API、既存C0／C1 Test、既存Ticket／Summary、`package.json`、既存tsconfig、新しいTicket固有tsconfig、Ticket statusは変更しない。既存のvalidated Conflict Input、Snapshot、C0の物理判定、C1の意味判定を再利用し、不明な意味関係を推測で確定せず、追加Scopeが必要な場合は実装を広げずCoordinatorへ返す。

## 目的

未知Nodeや部分解析を安全側へ倒し、判定の対称性・決定性をProperty Testで固定する。

## 対象

- [x] 不明範囲をNO_CONFLICTにしない結果を定義する
- [x] 入力順変更に対する対称性を検証する
- [x] 同一Snapshotの決定性を検証する
- [x] 未知Node、部分解析、削除と追加を試験する

## 受け入れ条件

- [x] 対象または意味関係が不明な場合にNO_CONFLICTを返さない
- [x] 入力順により結果が変わらない
- [x] 同じSnapshotへ同じ結果を返す

## 検証

- [x] Property Test
- [x] 未知Node・部分解析の否定Test
