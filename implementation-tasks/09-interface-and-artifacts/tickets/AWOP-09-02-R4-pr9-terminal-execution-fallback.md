# AWOP-09-02-R4: PR #9終端Execution後の旧WAITING fallback修正

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/03-request-contract.md` 5.1、`requirements/05-local-runner.md` 8.4、8.6、`requirements/09-interface-and-artifacts.md` 15.1
- 対応AC：AWOP-09-02の旧Execution／Session／復元世代拒否、AWOP-09-02-C1のstale Result非適用
- 関連親チケット：AWOP-09-02
- 依存：AWOP-09-02-C0、AWOP-09-02-C1、AWOP-09-02-R1、AWOP-09-02-R3

## 元PR Snapshot

- Repository：`awop-control-plane`
- Base：`b32fc9eff6fea139efd9586fff047f86758ab2e1`
- Source branch／Group Branch：`coordination/awop-09-02`
- Review対象Head：`08db03b32ba475d5d3ccdd3b009ae3a310624a27`
- Integration target：`main`
- Review：Control Plane PR #9、Review ID `5185984428`

## レビュー判定

| 指摘 | 分類 | 仕様根拠 | 対応 |
| --- | --- | --- | --- |
| 現在Claim内で非終端statusを先に絞るため、最新Executionが`FAILED`／`INVALIDATED`になると過去の`WAITING` Executionへcurrent選択が巻き戻る | 必須修正 | REQ-03-05 5.1の新Execution再開と旧Execution更新拒否、REQ-05-08 8.4／8.6、親／C1のstale Result AC | 有効Claim内の最新attemptを状態に関係なくserver-owned identityとして先に確定し、その最新Executionのstatusが適用可能かを後から検査する |

## 目的

同一Claimの新しいExecutionが終端状態になった後も、停止履歴として残る旧`WAITING` Executionをcurrentに戻さず、遅延Resultの状態適用をfail-closedで拒否する。

## 対象

- [ ] 現在の有効ClaimをR3と同じserver-owned関係から特定する
- [ ] 同一Claim内でのみ一意な`attemptNumber`を使い、statusを絞る前に最新Execution identityを決める
- [ ] 最新Executionが`STARTING`／`RUNNING`／`WAITING`のときだけそのidentityのResultを認可候補とする
- [ ] 最新Executionが`FAILED`／`INVALIDATED`等の終端状態なら、そのClaimの旧`WAITING` Executionへfallbackしない
- [ ] R3の別Claim分離、既存のSession／Restore Generation／Membership／Permission再認可、Audit理由Codeを維持する

## 対象外

- Claim／Execution Schema、Migration、Claim作成／解放、Run Controller
- 終端Executionからの自動再開、新Execution作成
- Runner transport、Git通知Reconcile、Command Outbox Schema
- 新しい状態語彙、認可方式、Queue
- Control Plane PR #7／#8、Runner PR #12

## 受け入れ条件

- [ ] 同一ClaimのE1=`WAITING`、E2=`RUNNING`ではE1 Resultを拒否し、E2 Resultを認可できる
- [ ] E2を`FAILED`へ変更後、E1 Resultが再び認可されない
- [ ] E2を`INVALIDATED`へ変更後も、E1 Resultへfallbackしない
- [ ] 最新Executionの終端後は、callerやResult payloadが旧identityを指定しても現在状態へ適用しない
- [ ] 別Claimのattempt番号を比較せず、既存R3回帰とC1の認可／replay回帰を壊さない
- [ ] current identityと最新権限の判定を既存Serializable transaction内に保つ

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
- Child：`AWOP-09-02-R4`。C0／C1／R1／R3は受入済み
- 並行境界：Command Result authorizationとC1専用Testだけを予約し、Schema／Migration、Runnerへ書き込まない

## Validation

- 対象Unit Test
- 専用PostgreSQL Integration：同一ClaimのE1=`WAITING`、E2=`RUNNING`から`FAILED`／`INVALIDATED`への変化、旧Result拒否、新Result認可
- 既存R3の複数Claim／大きい旧attempt番号、C1のExecution／Session／Generation／Permission失効とreplay回帰
- 対象Typecheck／Lint
- `git diff --check`
- Repository全体回帰は更新後のControl Plane PR #9 CIを正本とする

## Coordinator局所Validation（2026-09-12）

attempt-01〜02のReport、実差分、Execution Schema、R3のClaim分離を突合した。有効Claimを特定後、同一Claim内で一意な`attemptNumber`の降順で最新Execution identityをstatusより先に取得し、そのidentityが`STARTING`／`RUNNING`／`WAITING`の場合だけ認可を続行する。最新が終端状態なら、旧`WAITING` Executionは候補に戻らない。

- 対象Unit：6件成功、fail／skip／todo 0
- 専用PostgreSQL Integration：3件成功、fail／cancelled／skipped／todo 0
- 対象TypeScript typecheck／ESLint／`git diff --check`：成功
- 変更はWrite Scopeの3 Pathのみ。PR #9 branchのbaseに未統合のPR #8 current-execution index条件は、R4専用Test schemaだけに適用した
- 更新後PR CIはpush後に確認する
