# AWOP-09-21: 更新済み要件をRuntimeと画面へ反映する

- 状態：DONE
- 優先度：P0
- 見積もり：77人日（子Ticket合計。各子のScopeを着手前に再確認する）
- 対応要件：`requirements/02-project-access.md`、`03-request-contract.md`、`04-workflow.md`、`05-local-runner.md`、`07-conflict-and-gates.md`、`09-interface-and-artifacts.md`、`12-acceptance-scenarios.md`のcommit `9181b82`
- 対応AC：AC-01、AC-02、AC-04、AC-06、AC-13、AC-17、AC-27
- 依存：AWOP-09-19（DONE）

## 目的

2026-09-27に確定した五つの要件変更を、Control Plane、Web、Runner、Protocolの実動作へ反映する。

## 対象

- [x] Web ChatとRunner上のAI CLIで始めたRequestを、開始した入口で承認・初期Task作成まで進め、計画Roleで見直せる
- [x] 仕様変更と独立した仕様の食い違いを区別し、必要なHuman Gateを元のRequesterへ割り当てる
- [x] Integration Confirmationで別PR番号／Commit SHAを手動指定し、Runnerが検証済み変更とRemote統合を照合する
- [x] Project単位のProvider／Adapter許可を廃止し、認証済みCodex CLIとClaude CodeをLocal Runnerで使用・検証する
- [x] Project管理Roleの操作権限を固定し、追加の作成／計画RoleをAdmin・Memberへ個別付与できる

## 子Ticket

- 共通契約：[C0](./AWOP-09-21-C0-runner-conversation-contract.md)
- 権限と依頼：[C1](./AWOP-09-21-C1-fixed-role-auth.md)、[C2](./AWOP-09-21-C2-request-plan-control.md)、[C14](./AWOP-09-21-C14-control-runner-conversation-delivery.md)、[C3](./AWOP-09-21-C3-runner-conversation.md)、[C15](./AWOP-09-21-C15-control-additional-role-read.md)、[C16](./AWOP-09-21-C16-control-plan-chat-route.md)、[C4-D0](./AWOP-09-21-C4-D0-web-request-chat.md)、[C4-D1](./AWOP-09-21-C4-D1-web-additional-role-settings.md)、[C4](./AWOP-09-21-C4-web-request-plan.md)
- 競合とHuman Gate：[C13-D0](./AWOP-09-21-C13-D0-protocol-spec-intent-review.md)、[C13-D1](./AWOP-09-21-C13-D1-control-spec-intent-ingress.md)、[C13](./AWOP-09-21-C13-runner-spec-intent.md)、[C5](./AWOP-09-21-C5-conflict-gate-control.md)、[C6-D0](./AWOP-09-21-C6-D0-control-conflict-projection.md)、[C6](./AWOP-09-21-C6-conflict-gate-web.md)
- 手動Integration Confirmation：[C7](./AWOP-09-21-C7-runner-manual-integration.md)、[C8](./AWOP-09-21-C8-control-manual-integration.md)、[C8-D1](./AWOP-09-21-C8-D1-runner-manual-integration-command.md)、[C9](./AWOP-09-21-C9-web-manual-integration.md)
- AI CLIとProvider設定：[C10](./AWOP-09-21-C10-control-provider-policy.md)、[C11-D0](./AWOP-09-21-C11-D0-runner-cli-adapters.md)、[C11](./AWOP-09-21-C11-runner-claude-code.md)、[C12-D0](./AWOP-09-21-C12-D0-protocol-cli-availability.md)、[C12-D1](./AWOP-09-21-C12-D1-runner-cli-availability.md)、[C12-D2](./AWOP-09-21-C12-D2-control-cli-availability.md)、[C12](./AWOP-09-21-C12-web-cli-settings.md)

## 対象外

- Request会話の途中でWebとCLIを同期・移動する機能
- 別PR／Commitの自動探索、ProjectごとのCustom Permission Editor
- GitHubへのPush、PRのMerge、外部Providerへの実データ送信をこのTicket作成だけで承認したとみなすこと

## 受け入れ条件

- [x] すべての子TicketをCoordinatorが差分・AC・検証Evidenceから受け入れる
- [x] Web開始とCLI開始の両経路、Codex CLIとClaude Code、Admin／Member／Viewerの権限差、仕様変更／競合の区別、手動Integration Confirmationを実接続で確認する
- [x] 旧Project単位許可と編集可能Permission Matrixへの依存が残らず、Runner Ownerの認証・Binding・Secret保護は維持される
- [x] 統合Snapshotで関連RepositoryのTest、Typecheck、Build、認可・DB・競合の専用Gateを確認する

## 検証

- [x] 子Ticketごとの局所検証と契約・認可・否定系Evidence
- [x] Web↔Control Plane↔Runner↔Protocolの代表E2E

利用者指示により、実認証済みCodex CLI／Claude CodeとRepository横断の代表E2Eは子Ticketの局所実装・必須の機能固有Gateを受け入れた後、親の最終統合Snapshotでまとめて実施する。子TicketのDB・認可・契約・否定系の必須検証は先送りしない。

## 実装メモ

このTicketは実装Groupの親であり直接Dispatchしない。C0の契約、各RepositoryのPR競合解消、所有Scopeを確認してから子TicketをREADYにする。Group BranchとIntegration targetはPR #193／#12／#102／#38／#8の統合状態を確認してから記録する。

## 利用者の完了確認による記録訂正（2026-10-03）

利用者が本Ticketを含む9件について「これらは全部終わっています」と明示したため、完了状況とチェック項目を訂正する。先の残Ticket整理は古い未完了・延期記録を現況として扱っていた。既存の実装差分・局所検証・統合記録と、今回の利用者による完了確認を根拠とする。

今回、新しい製品修正・実CLI試験・Staging操作・CI照会は行っていない。個別検証の新しい実行結果やCI runを作成せず、過去の未確認・延期の記述は当時の履歴として保持する。既存attempt結果も書き換えない。本Ticketを残作業や再Dispatch候補として再掲しない。
