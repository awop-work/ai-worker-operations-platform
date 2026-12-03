# AWOP-10-18-C3-F4-R1: import-only Test entrypointの整理

- 状態：DONE
- 優先度：P2
- 見積もり：1人日
- 親チケット：AWOP-10-18
- 関連Ticket：AWOP-10-18-C3-F4
- 対応要件：なし（Test構成の保守性改善）
- 依存：AWOP-10-18-C3-F4

## 目的

C3-F4で追加した、scenarioをimportするだけのroot Test entrypointを削除する。各scenarioをcompiled Test discoveryの直接対象へ移し、Testの要件対応、否定系、Security検証、実行前提、判定結果を変更しない。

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
- `tsconfig.repository-remaining.json`
- `tsconfig.repository-agents.json`
- `tsconfig.spikes.json`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F4-R1/`

## 対象

- [x] import-onlyの6つのroot Test entrypointを削除する
- [x] Testを登録するscenario Moduleを直接compiled Testとして検出できる命名へ整理する
- [x] fixture ModuleをTestとして誤検出せず、各scenarioを一度だけ実行する
- [x] F4で確認したcase数、Test name、assertion、setup／teardown、DB／macOS／Process前提を維持する

## 対象外

- Product Source、requirements、公開Contract、Schema、Migration、依存Packageの変更
- Test assertion、Skip条件、DB／macOS／Process Gate、fixtureの意味の変更
- Write Scope外のSource、Package script、Test runner、Ticket、Summaryの書換え
- 未実行Testの新規接続、全体回帰Commandの子Ticket内での反復実行

## 受け入れ条件

- [x] 6つのimport-only root Test entrypointが削除されている
- [x] scenario Moduleがcompiled Test discoveryへ直接登録され、root entrypointによる二重実行がない
- [x] F4で確認した6 suiteの全case、Test name、assertion、fixture境界、実行前提が維持されている
- [x] fixtureだけのModuleとTest登録Moduleが区別され、Test discoveryが安定している
- [x] Write Scope外の差分、不要な互換Layer、依存Package、重複Test経路がない
- [x] Summaryに削除理由、命名／discovery方式、case維持、局所Validationを記録する

## 検証

- [x] 各所属targetのTypecheck／compile
- [x] 6 suiteのcompiled Testを局所実行する
- [x] Base SnapshotとのTest registration比較とcompiled discovery重複監査
- [x] `git diff --check`

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 起点Ticket：`AWOP-10-18-C3-F4`
- 起点Evidence：F4でroot Test entrypointを維持し、`.test.ts`以外のscenarioをrootからimportしていた。利用者追加指示により、import-only root Fileを削除し、scenarioを直接検出する構成へ整理する。
- Scope補正：attempt-01の監査で、直接compiled discoveryには`tsconfig.repository-remaining.json`、`tsconfig.repository-agents.json`、`tsconfig.spikes.json`のinclude更新が必要と判明したため、これら3設定をWrite Scopeへ追加した。

## Coordinator受入確認

- Report `implementation-tasks/runtime/worker-host/worker-1/AWOP-10-18-C3-F4-R1/attempt-02/coordination-report.json` とSummary `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F4-R1/20260904T054833Z-worker-1.md`を確認した。
- 6つのimport-only root Testを削除し、21個のscenario Moduleを`.test.ts`へrenameした。`fixtures.ts`は維持し、3つのtarget tsconfigのinclude／excludeだけを直接discoveryに合わせて更新した。
- Base Snapshotとのscenario内容・登録比較は21/21一致し、case数はCredential 48、Invite 11、Request 12、macOS 28、Role 8、Transport 24で維持されている。fresh compiled discoveryはscenario 21件を各1回、root 0件、fixture 0件で検出した。
- Worker Validation：3 targetのTypecheck／compile、6 suiteのcompiled Test、重複監査、対象ESLint、`npm run test:import-alias-tool`、`git diff --check`が成功した。Dedicated DBのSkipは既存opt-in条件による。
