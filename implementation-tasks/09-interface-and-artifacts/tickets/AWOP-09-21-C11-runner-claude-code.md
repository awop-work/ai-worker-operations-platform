# AWOP-09-21-C11: RunnerでClaude CodeとCodex CLIを実接続する

- 状態：BACKLOG
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/05-local-runner.md`（05-local-runner、09-interface-and-artifacts、12-acceptance-scenarios AC-02／AC-27、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C3、AWOP-09-21-C10、AWOP-09-20-C2
- 所有Repository：`awop-runner`

## 目的

RunnerでClaude CodeとCodex CLIを実接続する。

## Write Scope

- `src/runtime/`
- `src/execution/`
- `src/security/`
- `tests/`

## 対象

- [ ] Runner Ownerが認証済みCodex CLIまたはClaude Codeを選択し、CLI固有起動・入出力をLocal Runner内のAdapterで扱う
- [ ] 両CLIから共通のTask／会話／Execution結果契約へ変換する
- [ ] Project単位のProvider／Adapter許可を起動条件から除き、Task権限、Binding、Context／Secret制限を維持する

## 対象外

- 第三のAI CLI、Project単位のProvider許可復活

## 受け入れ条件

- [ ] 両CLIでRequestから検証済み変更までの代表経路を実接続で通す
- [ ] 未設定・未認証CLI、権限外Task、Secret候補、過剰Context送信を拒否する
- [ ] Provider Accountの認証情報をControl Planeへ送らない

## 検証

- [ ] Codex CLIとClaude Codeの実接続E2E
- [ ] 失敗・再送・Context制限の否定系

## 実装メモ

所有Repositoryは`awop-runner`。正式Ticketの受入済み仕様を正本とし、AWOP-09-20の当該PR競合解消とGroup Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。
