# AWOP-03-04-D0: Task Contract必須Schemaと範囲契約

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/03-request-contract.md` 6.4、`requirements/13-decisions.md` A-05、A-16
- 対応AC：AC-01、AC-21の許可範囲条件
- 親チケット：AWOP-03-04
- 依存：AWOP-01-03、AWOP-02-02

## 目的

Task Contractの承認対象を、Goal、Acceptance、Project／Repository、許可・禁止範囲、Validation、Risk／Human Gateまで判定できる必須Schemaとして固定する。

## Write Scope

- `src/control-server/task-contract/task-contract-schema.ts`
- `tests/unit/task-contract-schema.test.ts`
- `tsconfig.repository-remaining.json`の上記Source／Test include追加だけ
- `implementation-tasks/summaries/tickets/03-request-contract/AWOP-03-04-D0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のProject／Repository永続化、Evidence、Human Gate、Map、Artifact、共有Contract、Package Scriptは変更しない。追加Scopeが必要な場合は実装を広げずCoordinatorへ返す。

## 対象

- [x] Goalと受け入れ条件を必須化する
- [x] 対象Project、Repositoryの参照Fieldを定義する
- [x] 変更を許可する範囲と変更禁止領域を構造化する
- [x] 仕様上・運用上の制約と非目標を保存する
- [x] 必要なValidationを構造化する
- [x] 既知RiskとHuman Gate条件を保存する
- [x] 必須欠落と範囲矛盾を項目単位Errorとして返す

## 対象外

- Evidence参照先のProject Scope検証とDB結合
- Task Impact、Map Node、Human Gate実処理、Artifact本文
- 画面、Runner、Cancel、横断E2E

## 受け入れ条件

- [x] 要件6.4の必須項目が欠けたContractを承認候補にできない
- [x] 許可領域と禁止領域の矛盾を検出する
- [x] Contractと無関係な変更を許可範囲として解釈しない
- [x] Schema不備を具体的な項目Errorとして返す

## 検証

- [x] 対象Unit Test：必須Field、範囲矛盾、Validation、Risk／Gate
- [x] Schema否定Test：不正型、未知の自由形式拡張、空値
- [x] `npm run typecheck:repository-remaining`
- [x] `npm run build:repository-remaining`後、対象compiled Unit Testだけを実行
- [x] 対象Source／TestのESLint
- [x] `git diff --check`

## 実装メモ

自由形式の拡張Fieldや独自契約言語を追加せず、親チケットに列挙された項目だけを明示Schemaとして持つ。D1がProject Scope、Evidence、DBを接続する。
