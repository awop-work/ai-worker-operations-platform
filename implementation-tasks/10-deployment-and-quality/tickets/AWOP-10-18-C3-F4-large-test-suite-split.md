# AWOP-10-18-C3-F4: 大規模Test Suite分割

- 状態：IN_PROGRESS
- 優先度：P2
- 見積もり：1人日
- 親チケット：AWOP-10-18
- 対応要件：なし（Test保守性改善）
- 依存：AWOP-10-18-C3-F1、AWOP-10-18-C3-F2、AWOP-10-18-C3-F3

## 目的

C3監査で1,000行超の分割候補と判定した6つのTestを、fixture、scenario family、platform／process gateの責務に沿って分割する。Testの要件対応、否定系、Security検証、実行前提、判定結果は変更しない。

## Write Scope

- `tests/unit/awop-05-03-credential-lifecycle.test.ts`
- `tests/integration/awop-02-05-invite-lifecycle.test.ts`
- `tests/integration/awop-03-01-request-api.test.ts`
- `tests/unit/agent-macos-d3-host-runner.test.ts`
- `tests/integration/awop-02-03-role-permission.test.ts`
- `tests/unit/awop-05-05-transport-session.test.ts`
- `tests/unit/awop-05-03-credential-lifecycle/`
- `tests/integration/awop-02-05-invite-lifecycle/`
- `tests/integration/awop-03-01-request-api/`
- `tests/unit/agent-macos-d3-host-runner/`
- `tests/integration/awop-02-03-role-permission/`
- `tests/unit/awop-05-05-transport-session/`
- `implementation-tasks/summaries/AWOP-10-18-C3-F4/`

## 対象

- [ ] 各Testのfixture、scenario family、negative case、platform／process gateを読みやすい単位へ分ける
- [ ] 実行対象、Test name、assertion、setup／teardown、DB／macOS前提を保持する
- [ ] Source、公開Contract、要件、Testの意味を変更せず、重複fixtureや不要抽象化を増やさない

## 対象外

- Product Source、requirements、正式Ticket、Schema、Migration、依存Packageの変更
- Testの削除、Skip条件の緩和、Assertionの弱体化、DB／macOS／Process Gateの変更

## 受け入れ条件

- [ ] 6つのTestの全caseと否定系が分割後も同じ実行経路に残る
- [ ] fixture／scenarioの責務が明確になり、Test間の無関係な共有状態が増えない
- [ ] Source、公開Contract、要件、Testの判定意味に変更がない
- [ ] Summaryに分割単位、実行前提、局所Validation、未分割理由を記録する

## 検証

- [ ] 各所属targetのcompile
- [ ] 分割後compiled Testの局所実行
- [ ] `git diff --check`

## 実装メモ

F1〜F3のSource分割でTest importやfixtureの位置が変わった場合だけ、必要な最小更新を行う。Sourceの挙動変更や、未実行Test 48件の一括接続は別Ticketとする。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 所有者：Coordinator
- Base commit：`681faf7c5af780869a04f9ae303e297e685037b8`
- 起点Summary：`implementation-tasks/summaries/AWOP-10-18-C3/20260904T014052Z-worker-3.md`
