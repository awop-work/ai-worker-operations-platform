# AWOP-10-19-C3: Integration Test Caseの重複・不要性整理

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 親チケット：AWOP-10-19
- 対応要件：なし（開発用Test衛生）
- 依存：AWOP-10-18

## 目的

Integration Testを要件・Contract・実行境界へ照合し、同じ外部観測を重複しているCase、現行Contract上の到達不能Case、明確に廃止されたCaseだけを削除する。DB、API、認証・認可、Runner、外部接続制御、復旧、Cleanupの境界は維持する。

## Write Scope

- `tests/integration/`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-19-C3/`

## 対象

- [ ] Integration Test各Caseの入口、前提、入力、永続化・外部境界・Cleanupの観測を分類する
- [ ] 同じ外部観測を重複しているCase、現行Contract上の到達不能Case、明確な廃止Caseだけを削除する
- [ ] DB、API、認証・認可、Project越境、Runner、外部接続制御、復旧、Cleanupの否定系は残す
- [ ] 削除前後のCase登録と局所ValidationをSummaryへ記録する

## 対象外

- Unit Test、Product Source、requirements、ADR／Decision、Schema、Migration、設定、Ticket本文
- Testファイル名変更、Assertion弱体化、Skip条件変更、DB／外部接続前提の緩和
- 判断できないCaseの削除、テストが失敗したことだけを理由にした削除

## 受け入れ条件

- [ ] 削除Caseごとに、削除理由と代替する保持Caseまたは現行Contract上の根拠がある
- [ ] Integration要件、永続化、認証・認可、否定系、復旧、CleanupのCoverageが削除前後で欠落していない
- [ ] C3のWrite Scope外に変更がない
- [ ] 変更Testの局所実行、対象Typecheck、Lint、`git diff --check`が成功する
- [ ] Summaryに保持・削除・未確認Caseの分類を記録する

## 検証

- [ ] 変更対象Integration Testのcompiledまたは既存直接実行
- [ ] 対象Typecheck
- [ ] 変更PathのLint
- [ ] 削除Case名・Pathの直接参照検索
- [ ] `git diff --check`

## Coordinator実行記録

- Group：AWOP-10-19
- Integration target：`main`
- Group Branch：`coordination/awop-10-19-test-prune`
- 所有者：Coordinator
- Base commit：`432b12add3f9651457617ec40a3b7e031f257fd4`
- Worktree：Group Branchの現行Repository worktree
