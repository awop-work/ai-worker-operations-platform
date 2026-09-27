# AWOP-09-21-C8: 手動Integration Confirmationを認可・保存・DONE判定に接続する

- 状態：BACKLOG
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/04-workflow.md`（04-workflow、12-acceptance-scenarios AC-17、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C7、AWOP-09-20-C1
- 所有Repository：`awop-control-plane`

## 目的

手動Integration Confirmationを認可・保存・DONE判定に接続する。

## Write Scope

- `src/control-server/workflow/integration-confirmation-contract.ts`
- `src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/`
- `src/control-server/persistence/`
- `tests/`

## 対象

- [ ] Task AssigneeからRepository＋PR番号／Commit SHAを受け、Runner照合結果をIntegration Evidenceとして保存する
- [ ] 指定・再取得・追加Evidence・取消しの既存状態遷移とDONE条件を整合させる

## 対象外

- Web入力UI、候補自動探索

## 受け入れ条件

- [ ] 権限外、Project外、古いVersion、Runner未照合または不一致の指定ではWAITINGからDONEへ進まない
- [ ] 再送・競争でもEvidenceを重複確定しない
- [ ] 一致したRemote統合だけをDONE条件へ渡す

## 検証

- [ ] 認可・永続化・状態遷移のIntegration／DB Gate
- [ ] 重複・古い結果・越境の否定系

## 実装メモ

所有Repositoryは`awop-control-plane`。正式Ticketの受入済み仕様を正本とし、AWOP-09-20の当該PR競合解消とGroup Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。
