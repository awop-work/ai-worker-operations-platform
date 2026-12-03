# AWOP-05-10-C0: macOS Runner配布と署名

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1から8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 依存：AWOP-05-03、AWOP-05-04、AWOP-05-09、B-06

## 目的

B-06 Revision 1で承認された方式に従い、Apple Silicon／macOS 26.x向けVersion付きZIP、固定VersionのNode.js 24 runtime、署名・notarization確認、install／uninstall、状態Schema更新手順を固定する。実署名・notarization・Uploadは個別承認前に行わない。

## 対象

- [x] Runner設定・CLI利用手順ページを正式入口として、現行Version、対応環境、checksum、署名・notarization確認、Version付きZIPのDownload Linkを反映する
- [x] Developer ID Application署名、各VersionのApple notarization成功確認、固定VersionのNode.js 24 runtime同梱を配布契約へ反映する
- [x] install、uninstall、手動更新・再配布手順をUser scope、Version付きDirectory、current Version切替、LaunchAgent、Terminal Pairingの順で作る
- [x] LaunchAgentとlocal state schemaの更新手順を実装する
- [x] 失敗時の診断情報とLog伏字を定義する

## 対象外

- Runner自動Update
- Windows／Linux配布
- 実macOSでの受入Evidence取得

## 受け入れ条件

- [x] 新規macOS利用者が配布物からRunner登録とLaunchAgent起動へ進める
- [x] uninstall後にprocessとLaunchAgentが残らない
- [x] Node.js事前導入、管理者権限、System-wide install、自動Updateを要求しない
- [x] 未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗を成功扱いにせず、旧Version・旧stateを保持して安全停止する
- [x] uninstallでRepository、通常Worktree、Git／AI CLI Credential、他Runnerの状態を削除しない
- [x] 外部署名サービスへの送信は明示承認なしに実行しない

## 検証

- [x] 配布設定とschema migration Unit Test
- [x] clean install、update、uninstall Integration Test

## Coordinator受入記録（2026-09-08）

attempt-01／02のReport・Summaryと実差分を確認し、変更が本TicketのWrite Scope内であることを照合した。配布Manifest、Apple Silicon／macOS 26.x、固定Node.js 24、checksum・署名・notarizationのfail-closed gate、User scopeのinstall／手動update／uninstall、local state migration、LaunchAgent rollback、安全な診断伏字を確認した。WorkerのUnit 6/6、Synthetic Integration 7/7、Runner／Spikes typecheck・compiled build・ESLint・`git diff --check`成功に加え、attempt-02で文書EOF whitespaceを修正し、新規doc Pathを含むdiff-checkも成功した。実署名・notarization・Upload・Keychain・実macOS操作はTicket対象外／後続C1のEvidenceで扱う。C0を受入し、TicketをDONEとした。

## Write Scope

- `src/local-runner/distribution/`（新規、配布契約・環境／checksum／署名・notarization検証・User-scope install／手動update／uninstall安全境界だけ）
- `src/local-runner/cli.ts`（C0のdistribution lifecycle接続に必要な最小変更だけ。既存register／status／unregister契約を弱めない）
- `src/local-runner/launch-agent.ts`（C0のdistribution lifecycle接続に必要な最小変更だけ。既存のUser-scope・Version切替・安全停止契約を弱めない）
- `docs/dev/runner-distribution.md`（新規、正式入口／手動手順／診断・伏字）
- `tests/unit/awop-05-10-c0-distribution-signing.test.ts`
- `tests/integration/awop-05-10-c0-distribution-signing.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`launch-agent-plist.ts`の既存契約、Runner実機／Keychain／notarization／外部Upload、他Ticketの既存Test、Package、共有tsconfig、Ticket状態、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。署名資材取得／Import、Apple送信、配布物Upload、実LaunchAgent操作は行わず、Synthetic Fixture／Mockで局所Validationする。新規Pathまたは共有設定が必要と判明した場合は、実装を広げず必要最小Pathと理由をpartial ReportでCoordinatorへ返す。
