# AWOP-05-10-F6: C1隔離ローカルRuntime Adapter

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（C1追補）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1、8.2、8.4、8.6、8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06、B-08
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-C1
- 依存：AWOP-05-10-C0、AWOP-05-10-F1、AWOP-05-10-F2、AWOP-05-10-F3、AWOP-05-10-F4-R1、AWOP-05-10-F5、B-06
- Group：AWOP-05-10-fixture
- Integration target：Runner Repositoryの`main`
- Group Branch：`coordination/awop-05-10-fixture`
- Base commit：`e8faf23710acacf6e4c8a3a81febcc97529bddd6`

## 目的

署名・notarization済みRunner配布物の`runRunnerProductionEntrypoint`を、外部ServiceやProduction設定へ接続せず、明示注入した固定ローカルAdapterで駆動できるC1専用Harnessを用意する。F1のControl Plane側状態遷移EvidenceとC1実macOS Evidenceを結合できる試験入口を成立させ、Production host wireを開発時前提にしない。

## Write Scope

- `tests/fixtures/awop-05-10-c1-runtime/`（新規の固定ローカルAdapter／Harnessだけ）
- `tests/integration/awop-05-10-c1-runtime-adapter.test.ts`（新規）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-F6/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`main.ts`、製品Transport、Production bootstrap、Package、Lockfile、配布Script、署名済みArtifact、C1 Runbook、F1／F2実装、Ticket状態、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。追加Pathが必要な場合は実装を広げず、理由をpartial ReportでCoordinatorへ返す。

## 対象

- [x] 署名済み配布物内のRunner moduleを対象に、既存`runRunnerProductionEntrypoint`へ固定ローカルLifecycle Adapterを明示注入するTest Harnessを追加する
- [x] Adapterは既存Runner compositionを一つだけ生成し、固定Synthetic command、Cancel、切断、再接続、cleanupを決定的に駆動する
- [x] F1のPAUSED→AVAILABLE、heartbeat、offline、Lease、stop、reconnectの固定状態遷移と突合できる、安全な状態・時間・理由コードだけをEvidenceとして返す
- [x] 対象配布物Path、Credential値、Token、環境変数値、Raw LogをEvidenceへ含めず、終了後にprocess、socket、fixture stateを残さない

## 対象外

- Production HTTP／WebSocket、実Control Server、外部Service、実Credential、Keychain、Git credential helper／store、SSH agentへの接続
- Production startupの有効化、`production-wire-unavailable`の安全停止変更、認証／Protocol／Schema／配布形式の変更
- Host D3、署名、notarization、stapling、Artifact再生成、C1 Runbookの合否更新

## 受け入れ条件

- [x] Harnessが署名済み配布物内の既存Runner entrypointへAdapterを注入し、製品SourceのコピーやProduction wireなしで局所Lifecycleを完走できる
- [x] 成功Evidenceが固定Synthetic入力だけから生成され、PAUSED→AVAILABLE、heartbeat／offline／Lease／stop／reconnectをF1 Evidenceと突合可能な形で区別する
- [x] 不完全なAdapter、対象外の入力、接続前のTask受領は拒否または`DISABLED`となり、Production Runnerを有効化しない
- [x] 外部Network、Database、実Credential、実Repository、LaunchAgentを使用せず、cleanup後の残存process／stateが0である
- [x] 対象Typecheck、専用Integration Test、否定系、`git diff --check`が成功する

## 検証

- [x] Runner対象Typecheck
- [x] C1隔離Runtime Adapter Integration Test
- [x] 不完全Adapter／対象外入力／接続前受領の否定系
- [x] 外部接続なし、秘密値・ローカル絶対Path非含有、cleanup確認
- [x] `git diff --check`と変更PathのScope確認

## Coordinator受入記録（2026-09-11）

attempt-02のReport、Runner Worktreeの実差分、F6専用FixtureとIntegration Testを照合した。変更は新規の`tests/fixtures/awop-05-10-c1-runtime/`と`tests/integration/awop-05-10-c1-runtime-adapter.test.ts`だけで、Production Source、Package、Lockfile、配布Scriptは変更されていない。Harnessは明示的なtest-only activationを要求し、WORKTREE／DISTRIBUTIONを区別してローカルmoduleを動的読込し、配布物PathをEvidenceへ含めない。

Coordinator再検証ではRunner Typecheck、対象Test 18/18、`git diff --check`が成功した。F4-R1の署名・notarization済みRunner ZIPを`ditto -x -k`で一時展開し、App Bundleを指定した実配布物確認でも`runtimeSource: DISTRIBUTION`、`lifecycle: COMPLETED`、composition 1、外部接続なし、cleanup成功、process／socket残存0、秘密値・ローカル絶対Path非含有を確認した。直接起動時の`production-wire-unavailable`とProduction Runnerの`DISABLED`は変更していないため、F6を受入する。

## 実装メモ

既存の`RunnerMainLifecycleAdapter`、`runRunnerProductionEntrypoint`、Runner ingressとF2の固定Synthetic境界を再利用する。Harnessは試験コードだけに置き、Production entrypointの省略時動作は引き続き`production-wire-unavailable`でfail closedとする。F1実装をRunner Repositoryへ複製せず、F1が出力する状態・時間・理由コードと突合可能な最小Evidence projectionに限定する。

## Coordinator dispatch context

- Execution Repository：`awop-runner`
- Integration target：`main`（`e8faf23710acacf6e4c8a3a81febcc97529bddd6`）
- Group Branch：`coordination/awop-05-10-fixture`（同一base上の別Branch）
- 既存dirty差分：F2、F5、C1 attempt-05／06の受入・収集済みPath。削除・上書きせずDispatch時点のbaselineとして扱う
- 外部接続：禁止。Local Test DBも使用しない
- 後続：F6受入後、AWOP-05-10-C1を同じGroup Branchで再Dispatchして実macOS Evidenceを更新する
