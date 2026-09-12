# AWOP-04-01-R1: PR #8 Task lifecycle実Mutation修正

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/03-request-contract.md` 5.1、`requirements/04-workflow.md` 7.1〜7.2、7.4、7.9
- 対応AC：AWOP-04-01の旧Execution拒否、WAITING情報、Task種別別DONE条件、状態履歴
- 関連親チケット：AWOP-04-01
- 依存：AWOP-04-01-D0、AWOP-04-01-D1、AWOP-04-01-D2

## 元PR Snapshot

- Repository：`awop-control-plane`
- Base：`b32fc9eff6fea139efd9586fff047f86758ab2e1`
- Source branch：`coordination/awop-04-01`
- Review対象Head：`6ee3844d3b94a0f5aab92504028eb5c72686a3e6`
- Review：Control Plane PR #8、Review ID `5183977780`

## レビュー判定

| 指摘 | 分類 | 仕様根拠 | 対応 |
| --- | --- | --- | --- |
| WAITING／DONE lifecycleが実DB mutationへ必須接続されない | 必須修正 | REQ-04-07 7.1、7.4、7.9、親TicketのWAITING／DONE AC | Repository transactionでmetadataとTask種別別authoritative条件をfail-closed検査する |
| `WAITING -> IN_PROGRESS`が旧Executionで成立する | 必須修正＋後続責務分離 | REQ-03-05 5.1、親Ticketの旧Execution拒否AC | #8では旧Executionを拒否し、新Execution作成本体はAWOP-04-02へ残す |
| D1/D2 Integrationがrequired CIで実行されない | 必須修正 | 親Ticket、D1、D2の検証条件 | 専用PostgreSQL GateをCIへ追加し0 skipを検査する |

## 目的

Task stateの永続化transactionでWAITING metadata、Task種別別DONE条件、Execution identityを必須検査し、pure helperを迂回した不正状態をDBへ保存できないようにする。

## 対象

- [x] WAITING遷移時に構造化metadataを同一transactionで保存し、WAITING以外では残さない
- [x] `REVIEW -> DONE`でTask種別別のserver-owned完了条件を読み、全条件未成立なら拒否する
- [x] WAITING中の停止前Executionをcurrentとして再利用せず、旧Executionからの`IN_PROGRESS`遷移を拒否する
- [x] 将来のRun Controllerが作成した新Execution identityに対してのみ再開遷移を許可できる境界にする
- [x] 状態、内部工程、WAITING metadata、履歴をatomicに更新する
- [x] AWOP-04-01の専用Database Integrationをrequired CIで非skip実行する

## 対象外

- 新Executionを作成するRun Controller本体、Checkpoint再開処理（AWOP-04-02）
- Verifier、Evaluator、Finalizer、Remote統合、Baseline Mapの各機能実装
- Human Gate、Cancel、UI、Runner
- 既存Migrationの変更

## 受け入れ条件

- [x] metadataなしのWAITING遷移と、WAITING以外へのmetadata残存をDB境界で拒否する
- [x] Explore／Implementationそれぞれの未充足DONE条件で`REVIEW -> DONE`をDB境界が拒否する
- [x] WAITING中の旧Execution IDでは`IN_PROGRESS`へ戻せない
- [x] DB上で新しいcurrent Executionが成立した後だけ、そのidentityで再開遷移できる
- [x] stale Version、Execution競合、Lifecycle不成立時にTaskと履歴が部分更新されない
- [x] required CI Gateが対象Testを1件以上実行し、fail／cancel／skip／todoが0であることを検査する

## Write Scope

- `src/control-server/task-assignment/task-state-contract.ts`（WAITING永続化契約の最小変更）
- `src/control-server/task-assignment/task-state-transition.ts`
- `src/control-server/task-assignment/task-state-lifecycle.ts`
- `src/control-server/task-assignment/task-state-repository.ts`
- `prisma/models/task-workflow.prisma`
- `prisma/migrations/00000000000031_awop_04_01_task_lifecycle_mutation/`（新規前方Migrationだけ）
- `tests/unit/awop-04-01-D1-transition-guard-history.test.ts`
- `tests/unit/awop-04-01-D2-waiting-done-lifecycle.test.ts`
- `tests/integration/awop-04-01-D1-transition-guard-history.test.ts`
- `tests/integration/awop-04-01-D2-waiting-done-lifecycle.test.ts`
- `tests/integration/awop-04-01-R1-task-lifecycle-mutation.test.ts`（必要なら新規）
- `.github/workflows/ci.yml`

上記以外のApplication Source、既存Migration、AWOP-04-02のController実装、他PRのbranch、仕様RepositoryのTicket状態は変更しない。追加Pathが不可欠な場合は`partial` Reportで返す。

## Validation

- 対象Unit Test
- 専用PostgreSQL Integration：WAITING metadata、Task種別別DONE、旧／新Execution、stale Version、履歴atomicity
- Prisma format／validate／generateと新規DBへのMigration適用
- 対象Typecheck／Lint／Build
- `git diff --check`
- Repository全体回帰は更新後のControl Plane PR #8 CIを正本とする

## 継続Attempt向けCoordinator検証証拠（2026-09-12）

- Control Plane PR #8へcommit `f49ece756400d840476fe2544472f58268256b1c`までpush済み。
- 更新後CI run `34669427594`のrequired `check`は成功した。
- `Run mandatory AWOP-04-01 D1/D2/R1 lifecycle database integration gate`は5件を実行し、pass 5、fail 0、cancelled 0、skipped 0、todo 0を確認した。

## Coordinator Acceptance（2026-09-12）

attempt-01〜02のReport、PR #8の実差分、受け入れ条件、更新後CIを突合した。WAITING metadataとTask種別別DONE条件をTask永続化transactionへ接続し、WAITING移行時に旧Executionを解放する。再開はDB上の新しいSTARTING／RUNNING Execution identityだけを許可し、Task、Execution、状態・工程履歴を同一transactionで更新する。新Execution作成本体はAWOP-04-02の責務として残している。

AWOP-04-01 Unit 17件、Prisma validate／generate、Typecheck、ESLint、compiled build、`git diff --check`が成功した。Control Plane PR #8 Head `f49ece756400d840476fe2544472f58268256b1c`のCI run `34669427594`も成功し、専用PostgreSQL gateは5/5、fail／cancelled／skipped／todo 0だった。
