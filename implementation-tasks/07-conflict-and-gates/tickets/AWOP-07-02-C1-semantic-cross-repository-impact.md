# AWOP-07-02-C1: 意味範囲とRepository横断判定

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.1、10.3、10.7
- 対応AC：AC-05、AC-15
- 親チケット：AWOP-07-02
- 依存：AWOP-07-02-C0

## Write Scope

- `src/control-server/conflict/conflict-semantic-impact.ts`
- `tests/unit/awop-07-02-semantic-impact.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-02-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/control-server/conflict/conflict-input.ts`、`src/control-server/conflict/conflict-snapshot.ts`、`src/control-server/conflict/conflict-physical-overlap.ts`、Prisma Schema／Migration、Conflict Decisionの永続化・適用、API、既存Ticket、既存Summary、`package.json`、既存tsconfig、新しいTicket固有tsconfigは変更しない。既存のvalidated Conflict InputとC0の物理判定を読み取り、意味関係を推測で確定せず、追加Scopeが必要な場合は実装を広げずCoordinatorへ返す。

## 目的

API、Data、機能の意味上の影響とRepository横断契約を比較し、Repositoryが違うだけでNO_CONFLICTにしない。

## 対象

- [x] API、Data、機能の重なりを比較する
- [x] Repositoryをまたぐ同一API契約とData Modelを比較する
- [x] 物理対象と意味影響が独立する場合を区別する
- [x] 両立可否を判断する材料を返す

## 受け入れ条件

- [x] Repository差だけをNO_CONFLICTの根拠にしない
- [x] 同一契約を目指す変更と両立しない変更を区別する材料を返す
- [x] 不明な意味関係を確定情報へ変換しない

## 検証

- [x] Repository横断fixture Test

## Coordinator Review

既存Summary、実差分、受入条件、局所Validationを再確認した。API／Data／Feature／Use Caseの明示的な意味Identity、Repository横断比較、物理判定との独立性、未知関係の`NEEDS_REVIEW`分類を確認し、変更は本TicketのWrite Scope内である。意味範囲Unit Test 6件、依存C0 Test 5件、対象ESLint、`npm run typecheck:web`、`git diff --check`の成功Evidenceを確認した。
