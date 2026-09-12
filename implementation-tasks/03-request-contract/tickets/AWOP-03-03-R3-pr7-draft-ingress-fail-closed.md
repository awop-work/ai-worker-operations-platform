# AWOP-03-03-R3: PR #7 Draft ingress fail-closed修正

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/03-request-contract.md` 6.1〜6.2
- 対応AC：AWOP-03-03のSupervisor提案保存、未解決Clarifying Gate、遅延Result否定
- 関連親チケット：AWOP-03-03
- 依存：AWOP-03-03-D0、AWOP-03-03-D1、AWOP-03-03-R2

## 元PR Snapshot

- Repository：`awop-control-plane`
- Base：`b32fc9eff6fea139efd9586fff047f86758ab2e1`
- Source branch／Group Branch：`coordination/awop-03-03`
- Review対象Head：`3af94f4b5e78f1e12ff00123cf2cfd44ae5fb6a4`
- Integration target：`main`
- Review：Control Plane PR #7、Review ID `5185508177`

## レビュー判定

| 指摘 | 分類 | 仕様根拠 | 対応 |
| --- | --- | --- | --- |
| `DRAFT_PROPOSAL`がDraft ingress未構成時に検証・保存を迂回し、`ACCEPTED`として記録される | 必須修正 | REQ-03-06 6.1の未解決情報がある間はDraftを作らない要件、6.2のServer検査による状態遷移、親／D1のSupervisor提案保存・遅延Result AC | `DRAFT_PROPOSAL`はDraft ingressを必須としてfail-closedにし、server-owned repositoryでの検証・保存成功前に受理済み記録へ入れない |

## 目的

Supervisorの`DRAFT_PROPOSAL`を、必須のserver-owned Draft ingressで検証・保存できた場合だけ受理し、未構成Port、不完全Draft、未解決Clarifying、古いRequest状態・Versionを成功扱いしない。

## 対象

- [x] `DRAFT_PROPOSAL`受信時にDraft ingress未構成なら副作用なく拒否する
- [x] Draft ingressでのSchema／未解決Clarifying／Request state・version検査を必ず経由する
- [x] Draft保存成功前に`acceptedResults`／`acceptedResultIds`へ登録しない
- [x] 拒否後の同一Operation再送が誤って`REPLAY`にならず、構成済みの正しいResultを処理できる
- [x] no-port、不完全Draft、OPEN Clarifying、stale Requestの回帰を追加する

## 対象外

- Contract Draft Schema／Migration、Clarifying Question Schema、Request state語彙
- Requester Approval、画面、Runner、Map、Human Gate、Cancel
- CLARIFYING ingressの既存直列化、CI構成

## 受け入れ条件

- [x] Draft ingress未構成の`DRAFT_PROPOSAL`は`ACCEPTED`／`REPLAY`にならない
- [x] 不完全なDraft proposalは永続化されず拒否される
- [x] OPEN Clarifyingが残るRequestからDraftを保存できない
- [x] 非`CLARIFYING`状態または古いRequest versionのDraft Resultを拒否する
- [x] 有効なDraft Resultは一度だけ保存され、既存のduplicate／stale／authorization guardを壊さない

## Write Scope

- `src/control-server/request/supervisor/requester-runner-supervisor.ts`
- `tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts`
- `tests/integration/awop-03-03-D1-contract-draft-lifecycle.test.ts`

上記以外のApplication Source、Schema／Migration、CI、他PR branch、仕様RepositoryのTicket状態は変更しない。追加Pathが不可欠な場合は実装を広げず`partial` Reportで返す。

## Group実行Context（2026-09-12）

- Canonical Group：`AWOP-03-03`
- Integration target：`awop-control-plane:main`（開始Base `b32fc9eff6fea139efd9586fff047f86758ab2e1`）
- Group Branch：`coordination/awop-03-03`、所有者はCoordinator
- Group Worktree：Agent Tooling管理の`control-plane` Session Worktree
- Child：`AWOP-03-03-R3`。D0／D1／R1／R2は受入済み
- 並行境界：Requester Runner SupervisorのDraft Result受入とD1専用Testだけを予約し、Schema／Migration、Clarifying ingress、他PR branchへ書き込まない

## Validation

- 対象Unit Test
- 専用PostgreSQL Integration：有効Draft、OPEN Clarifying、stale Request、永続化なしの拒否
- 既存D1／R2のDraft・Clarifying回帰
- 対象Typecheck／Lint
- `git diff --check`
- Repository全体回帰は更新後のControl Plane PR #7 CIを正本とする

## Coordinator局所Validation（2026-09-12）

Attempt 1のReport、実差分、REQ-03-06 6.1〜6.2、D1／R2の既存不変条件を突合した。`DRAFT_PROPOSAL`はDraft ingress未構成時に`REQUESTER_RUNNER_SUPERVISOR_RESULT_INVALID`で拒否し、構成済みの場合はserver-owned repositoryの検証・保存成功後だけ受理済みindexへ登録する。既存のOperation／Restore Generation／authorization検査順とCLARIFYING ingressは変更していない。

- 対象Unit：10件成功、fail／skip／todo 0
- D1 PostgreSQL Integration：5件成功、fail／skip／todo 0
- R2 PostgreSQL回帰：3件成功、fail／skip／todo 0
- 対象TypeScript typecheck／ESLint：成功
- Application Worktree `git diff --check`：成功。変更はWrite Scopeの3 Pathのみ

Control Plane branch `coordination/awop-03-03`へCommit `2525dfd8449def131a920793c3b3b13e39531ac1`をPushした。更新後のPR #7 CI run `34683599817`は通常CheckとAWOP-03-03 D0/D1/R2必須Database Gateを含む全工程に成功したため、本Ticketを受け入れる。
