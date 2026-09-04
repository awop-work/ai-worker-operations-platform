# AWOP-10-19: 不要なTest Caseの重複整理

- 状態：BACKLOG
- 優先度：P1
- 見積もり：3人日
- 対応要件：なし（開発用Test衛生）
- 対応AC：なし（Repository品質整理）
- 依存：AWOP-10-18

## 目的

現行Testの個別Caseを要件、確定Contract、実行境界、既存の強い検証へ照合し、同一保証を重複しているCase、現行Contractでは到達不能なCase、明確に廃止されたCaseだけを根拠付きで削除する。製品の要件、Security境界、否定系、復旧、Integration保証は維持する。

## 対象

- [ ] Unit／Integration TestのCaseを、保持、削除、追加調査に分類する
- [ ] 削除候補は、同じ入口・前提・入力・観測結果を検証する重複、現行Contract上の到達不能、または明示的に廃止された挙動に限定する
- [ ] 削除後に必要となる直接参照の最小修正だけを行う
- [ ] 各子TicketのSummaryへ削除一覧、残置理由、要件／Contract対応、Validation、未確認事項を記録する

## 対象外

- Product Source、requirements、ADR／Decision、Schema、Migration、依存Packageの変更
- Testの行数、ファイル数、Ticket ID、テスト名の類似だけを理由にした削除
- Security、認証・認可、Project越境、古いVersion、重複入力、復旧、Cleanup、外部接続制御を検証するCaseの削除
- Assertionの弱体化、Skip条件の緩和、Test対象の差し替え、Testファイル名の一括変更
- AWOP-13-12で既に整理した開発用Test、import-only entrypoint、Test設定の再整理
- 子TicketのWrite Scope外変更、Ticket status変更、Repository全体Full Checkの子Ticketごとの反復

## 受け入れ条件

- [ ] 削除した各Caseについて、重複・到達不能・明確な廃止のいずれかをRepository相対PathとEvidenceで説明できる
- [ ] Product要件、受け入れシナリオ、Security境界、否定系、復旧、Integration保証を削除で欠落させていない
- [ ] 削除後も対象TestのDiscovery、TypeScript設定、直接参照、Fixture cleanupが壊れていない
- [ ] 変更が子TicketのWrite Scopeと本Ticketの対象範囲に限定されている
- [ ] 各子TicketのSummaryに保持・削除・未確認の分類と局所Validationが記録されている
- [ ] 統合Snapshotで削除後のRepository-wide回帰を確認できる

## 検証

- [ ] 変更したTest Caseの局所実行と、削除前後のCase登録差分確認
- [ ] 変更対象に対応する`typecheck:*`
- [ ] 変更PathのLint
- [ ] 削除CaseまたはTest Pathの直接参照検索
- [ ] `git diff --check`
- [ ] 統合SnapshotのRepository-wide回帰（Integration Gate／PR CI）

## 子チケット

| 子 | 内容 | 人日 | 状態 |
| --- | --- | ---: | --- |
| [AWOP-10-19-C1](./AWOP-10-19-C1-core-unit-test-case-pruning.md) | Core Unit Test Caseの重複・不要性整理 | 1 | READY |
| [AWOP-10-19-C2](./AWOP-10-19-C2-runner-unit-test-case-pruning.md) | Runner／Agent／Map Unit Test Caseの重複・不要性整理 | 1 | READY |
| [AWOP-10-19-C3](./AWOP-10-19-C3-integration-test-case-pruning.md) | Integration Test Caseの重複・不要性整理 | 1 | READY |

## Coordinator実行記録

- Group：AWOP-10-19
- Integration target：`main`
- Group Branch：`coordination/awop-10-19-test-prune`
- 所有者：Coordinator
- Base commit：`432b12add3f9651457617ec40a3b7e031f257fd4`
- 子Task：C1、C2、C3を非重複Write Scopeで並行Dispatchする

## 実装メモ

ケース削除は、削除前の登録数・Test名・対象入口を記録してから行う。UnitとIntegrationが似た入力を使っていても、信頼境界、永続化、認証・認可、Cleanup、Failureの観測が異なる場合は重複とみなさない。判断できないCaseは削除せず、未確認または別Follow-upとして残す。
