# AWOP-09-19-C32-D0: 手動FinalizerのControl Plane Browser契約

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2、15.1
- 親：AWOP-09-19-C32
- 依存：AWOP-09-19-C31、AWOP-09-19-C11-D2
- 所有Repository：`awop-control-plane`

## 目的

Task担当者がBrowserから一度の操作で検証からDraft PR作成まで開始できるよう、現在状態の読取と安全な実行をControl Planeに接続する。

## Write Scope

- `src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/`
- `src/control-server/workflow/finalizer/`（状態読取、手動開始、Checkpoint接続に必要なPath）
- `tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts`
- `tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts`

## 対象

- [ ] Browser向けの状態読取と手動開始の型付き契約を定め、C32-D1が利用できる要求・応答形を記録する
- [ ] Task Assignee、Project／Repository権限、CSRF、`TASK_EXECUTE`、Runner／Repository Binding、Task状態と検証SnapshotをServer側で確認する
- [ ] Browserの入力を権限・Snapshot・Git状態の根拠にせず、既存Finalizerへ検証→Commit→Push→Draft PRを順序どおり接続する
- [ ] 操作ID、再送、途中失敗、再開、Auditと外部書込み前の安全停止を既存Contractに整合させる

## 対象外

- Web UI、Runner Protocol／Git安全検査の変更、実Git／GitHubへの書込み
- 自動Finalizer設定の変更、Force Push、自動Merge

## 受け入れ条件

- [ ] Task担当者が現在状態を読み、手動操作の受付・進行・完了・失敗と未完了段階を識別できる
- [ ] 一度の開始操作後も検証→Commit→Push→Draft PRの順序と各段階の完了確認を守る
- [ ] 非担当者・Project越境・CSRF欠落・古いSnapshot・前提未達・重複送信では外部Git操作前に拒否または安全停止する
- [ ] 部分完了後は実状態を照合して未完了の最初の段階から再開し、前段を迂回しない
- [ ] C32-D1向け契約がTestと実Routeで一致し、実Git／GitHubへ書き込まない

## 検証

- [ ] Route／Unit／Integration Test、状態・認可・順序・再送・safe stopの否定系
- [ ] Typecheck、Lint、Build、`git diff --check`
- [ ] DBを使う経路がある場合は専用`awop_test` Integration Gate

## 実装メモ

現行RouteはPOSTのみで`{operation, commandInput, operationId?}`を受ける。既存の個別Stage APIを流用する場合も、利用者の一度の操作で安全な順序実行・再開が成立するよう契約を定める。D1に必要な状態・disabled理由・操作ID・結果は、実RouteとTestで明示する。既存の受入済みC11-D2差分を保持する。

## Coordinator Review（attempt-02〜04）

8 Pathの実装はcommit `9af080c`。attempt-02では専用DB Test 3件がskip。attempt-03の`local-test-db`はHostへ`TEST_DATABASE_URL`が渡らず実行前に停止したため、Ticketの外部Blockerとは扱わない。Coordinatorが専用loopback `awop_test`で実行したところ、最初はFixtureの`project_automation_settings`重複行で失敗。attempt-04で同じTest Fileの重複Insertを除去したが、再実行では`runner_finalizer_commands`のPlaceholder 19個に対し引数18個、固定`repositories.normalized_identifier`の一意制約違反で3件とも失敗。Unit・型・Lintは成功している。実DB Gate成功までIN_PROGRESSを維持する。

## Coordinator Review（attempt-05）

Fixtureの一意Repository識別子とPlaceholder引数が修正され、Workerの型・Lint・Build・Unit 4件は成功。Coordinatorが同じ専用`awop_test`で実行すると、3件中1件成功、2件は実GET RouteがHTTP 400を返した。Fixture生成は完了している。応答Codeを安全に確認して実Routeとの不一致を修正するよう再依頼し、実DB Gate成功までIN_PROGRESSを維持する。

## Coordinator Acceptance（attempt-06）

未作成Stageの操作種別を期待値で補完し、GET契約のHTTP 400を解消した。Workerの型・対象Lint・Build・Unit 4件と差分検査が成功。Coordinatorが専用loopback `awop_test`で実DB Integration 3件を再実行し、状態読取、非担当者・古いSnapshotの拒否、未完了Stageからの再開をすべて確認した。既存実装commit `9af080c`に加え、修正2 Pathをcommit `5ff5762`に記録した。

## Coordinator Review（attempt-01）

GET／POST契約と8 Pathの実差分を確認した。Typecheck、Build、Lint、Unit／Route Testは成功している。一方、追加された状態読取はPrisma transactionからTask、Execution、Snapshot、Runner Binding、Checkpoint、Finalizer Commandを読むが、提出されたIntegration Testは空の`Prisma.TransactionClient`を使うPort Mockで、実DB経路を通していない。専用`awop_test`で実DBの認可・状態・再開境界を確認し、C32-D0 ScopeだけをGroup BranchへCommitするまで受入しない。他TicketのControl Plane未Commit差分は保持する。
