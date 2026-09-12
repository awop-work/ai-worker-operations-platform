# AWOP-09-02-R3: PR #9 current Claim／Execution選択修正

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/03-request-contract.md` 5.1、`requirements/05-local-runner.md` 8.6、`requirements/09-interface-and-artifacts.md` 15.1
- 対応AC：AWOP-09-02の古いExecution／Session／復元世代拒否、AWOP-09-02-C1のstale Result非適用
- 関連親チケット：AWOP-09-02
- 依存：AWOP-09-02-C0、AWOP-09-02-C1、AWOP-09-02-R1

## 元PR Snapshot

- Repository：`awop-control-plane`
- Base：`b32fc9eff6fea139efd9586fff047f86758ab2e1`
- Source branch／Group Branch：`coordination/awop-09-02`
- Review対象Head：`37ebea125c80d3242d313c58b99572ec4c545924`
- Integration target：`main`
- Review：Control Plane PR #9、Review ID `5185508409`

## レビュー判定

| 指摘 | 分類 | 仕様根拠 | 対応 |
| --- | --- | --- | --- |
| Claim内だけで一意な`attemptNumber`をTask全体で比較し、過去ClaimのExecutionをcurrentとして選べる | 必須修正 | REQ-03-05 5.1の有効Claim一意性と旧Execution拒否、REQ-05-08 8.6の受信時current identity／最新権限再確認、親／C1のstale Result AC | server-ownedな有効Claimと現在実行可能なExecution状態からcurrent identityを選び、Claimをまたぐattempt番号比較を除去する |

## 目的

Runner Result受信時のcurrent Executionを有効Claimと現在のExecution状態から決定し、過去Claimの大きいattempt番号を現在状態へ適用できないようにする。

## 対象

- [x] Result認可がTaskの有効Claimをserver-ownedな状態から特定する
- [x] current Executionをその有効Claimと現在実行可能なExecution状態へ限定する
- [x] Claimをまたぐ`attemptNumber`の大小をcurrent判定に使わない
- [x] 既存のExecution／Session／Restore Generation／Membership／Permission再認可とAudit理由Codeを維持する
- [x] 複数Claimを持つ実DB回帰を追加する

## 対象外

- Claim／Execution Schema、Migration、Claim作成・解放、Run Controller
- Runner transport、Git通知Reconcile、Command Outbox Schema
- 新しい状態語彙、認可方式、Queue
- Control Plane PR #7／#8、Runner PR #12

## 受け入れ条件

- [x] 過去Claimの完了Executionが大きいattempt番号を持っても、そのResultを拒否する
- [x] 新しい有効Claimの現在Executionが小さいattempt番号でも、そのResultを受理できる
- [x] 過去候補が`INVALIDATED`でも、新しい有効Claim／ExecutionのResultを誤って拒否しない
- [x] 同一Claim内の旧Execution、Session／Restore Generation失効、同一Operation replay、異内容Operation拒否を壊さない
- [x] current identityと最新権限の判定を既存Serializable transaction内に保つ

## Write Scope

- `src/control-server/persistence/command-outbox/command-result-authorization.ts`
- `tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts`
- `tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts`

上記以外のApplication Source、Schema／Migration、他PR branch、仕様RepositoryのTicket状態は変更しない。追加Pathが不可欠な場合は実装を広げず`partial` Reportで返す。

## Group実行Context（2026-09-12）

- Canonical Group：`AWOP-09-02`
- Integration target：`awop-control-plane:main`（開始Base `b32fc9eff6fea139efd9586fff047f86758ab2e1`）
- Group Branch：`coordination/awop-09-02`、所有者はCoordinator
- Group Worktree：Agent Tooling管理の`control-plane` Session Worktree
- Child：`AWOP-09-02-R3`。C0／C1／R1は受入済み
- 並行境界：Command Result authorizationとC1専用Testだけを予約し、Request／Task-state、Schema／Migration、Runnerへ書き込まない

## Validation

- 対象Unit Test
- 専用PostgreSQL Integration：複数Claim、過去Claimの大きいattempt番号、新しい有効Execution、INVALIDATED旧候補
- 既存C1のExecution／Session／Generation／Permission失効とreplay回帰
- 対象Typecheck／Lint
- `git diff --check`
- Repository全体回帰は更新後のControl Plane PR #9 CIを正本とする

## Coordinator局所Validation（2026-09-12）

Attempt 2／3のReport、実差分、要件、Claim／Executionのpartial unique条件を突合した。Result認可はTask全体の`attemptNumber`比較を除去し、`ACTIVE`／`WAITING`かつ未解放のClaimを特定してから、そのClaimに属する`STARTING`／`RUNNING`／`WAITING` Executionをcurrentとして再取得する。Claim／Execution／Runner／Session／Restore Generationの対応と既存Membership／Permission再認可はSerializable transaction内に維持される。

- 対象Unit：5件成功、fail／skip／todo 0
- 対象TypeScript typecheck：成功
- 対象ESLint：成功
- PostgreSQL Integration：2件成功、fail／skip／todo 0。旧Claim attempt 99／新Claim attempt 1、旧Result拒否、新Result適用、INVALIDATED旧候補の非干渉を確認
- Application Worktree `git diff --check`：成功。変更はWrite Scopeの3 Pathのみ

Control Plane branch `coordination/awop-09-02`へCommit `08db03b32ba475d5d3ccdd3b009ae3a310624a27`をPushした。更新後のPR #9 CI run `34682357247`は通常Check、AWOP-02-08、AWOP-03-05、AWOP-09-02 C0/C1の必須Database Gateを含む全工程に成功したため、本Ticketを受け入れる。
