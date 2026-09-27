# AWOP-09-21-C3: Runner上のSupervisorからCLI会話と計画見直しを開始する

- 状態：BACKLOG
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/03-request-contract.md`（03-request-contract、04-workflow、05-local-runner、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C0、AWOP-09-21-C2、AWOP-09-20-C2
- 所有Repository：`awop-runner`

## 目的

Runner上のSupervisorからCLI会話と計画見直しを開始する。

## Write Scope

- `src/runtime/cli.ts`
- `src/`
- `tests/unit/`
- `tests/integration/`

## 対象

- [ ] Local Runner上のAI CLI会話からRequest開始、質問回答、Contract承認、初期Task確認を続ける
- [ ] 計画Roleを持つ参加者のTask Plan相談を同じSupervisorへ渡し、Control Planeの認可結果に従う
- [ ] Web開始のRequestもRequester RunnerでSupervisorを実行し、入口ごとの応答を取り違えない

## 対象外

- 別ユーザーRunnerへの自動移送、Claude Code固有Adapter（C11）

## 受け入れ条件

- [ ] CLIで開始した会話がCLIでチケット化まで到達し、Web開始はWebへ結果が戻る
- [ ] Runner再接続・重複入力でRequest／Taskを二重作成しない
- [ ] 認可拒否、オフライン、Secret候補を安全に扱う

## 検証

- [ ] CLI会話とWeb起点配送のIntegration
- [ ] 重複・再接続・拒否の否定系

## 実装メモ

所有Repositoryは`awop-runner`。正式Ticketの受入済み仕様を正本とし、AWOP-09-20の当該PR競合解消とGroup Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。
