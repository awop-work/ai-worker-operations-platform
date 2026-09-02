# AWOP-07-01-C2: Conflict入力Project Scope整合

- 状態：READY
- 優先度：P0
- 見積もり：3人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.2、10.3、10.7
- 対応AC：AC-15
- 親チケット：AWOP-07-01
- 依存：AWOP-07-01-C0、AWOP-07-01-C1

## 目的

Conflict入力内のNode、Task、Evidence、Repositoryが同じProject境界に属することを検査し、不整合入力を判定前に拒否する。

## Write Scope

- `src/control-server/conflict/conflict-input.ts`
- `src/control-server/conflict/conflict-snapshot.ts`
- `tests/unit/awop-07-01-conflict-input.test.ts`
- `tests/integration/awop-07-01-conflict-input-scope.test.ts`
- `implementation-tasks/summaries/AWOP-07-01-C2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Prisma Schema／Migration、Conflict判定規則、Decision永続化・適用、API、既存Domainの業務処理、`package.json`、Ticket statusは変更しない。C2はC0／C1の入力・Snapshot契約を再利用し、Project内参照の関係検証と安全な拒否だけを所有する。

## Coordinator開始ゲート（2026-09-02）

- AWOP-07-01-C0とAWOP-07-01-C1は`DONE`で、入力Schema／canonical hashとProject-scoped Snapshot読取を利用できる。
- C2は同一ProjectのRepository、Task、Map Node／Version、Evidenceの関係検証と、削除済み／欠損参照の判定前拒否を実装する。Conflictの意味判定やDecision適用は追加しない。
- 検証は専用local `awop_test` PostgreSQLと安全なSynthetic Fixtureだけを使い、staging／外部Resource／Credential／実データを要求しない。未成立の参照は部分的な入力やhashへ変換せず安全に失敗させる。

## 対象

- [ ] Project内参照の整合検査を実装する
- [ ] cross-project Node、Task、Evidenceを拒否する
- [ ] 削除済みNodeや存在しない参照を区別して拒否する
- [ ] canonical hashが検証済み入力だけから生成されることを確認する

## 対象外

- 競合の意味判定
- Conflict Decisionの適用

## 受け入れ条件

- [ ] 別Projectの参照を混ぜた入力を作成できない
- [ ] 削除済み／欠損参照を判定開始前に検出する
- [ ] 同一Projectの有効入力だけをDecisionへ渡せる

## 検証

- [ ] Project Scope Integration Test
- [ ] cross-project、削除済みNodeの否定Test
