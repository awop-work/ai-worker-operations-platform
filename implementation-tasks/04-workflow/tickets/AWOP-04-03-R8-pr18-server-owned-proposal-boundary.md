# AWOP-04-03-R8: PR #18 Server-owned Proposal boundary correction

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（typed ingress／Claim／Gate／Snapshot／Project scope）
- 対応要件：`requirements/04-workflow.md` §7.3、§7.8、`requirements/02-project-access.md` §4.5、`requirements/13-decisions.md` A-20
- 対応AC：AWOP-04-03 AC-01〜AC-07、AC-19、D0／D1／D2の受け入れ条件
- 親チケット：AWOP-04-03
- 先行Follow-up：AWOP-04-03-R2、AWOP-04-03-R3、AWOP-04-03-R5、AWOP-04-03-R6、AWOP-04-03-R7
- 対象PR：[Control Plane #18](https://github.com/awop-work/awop-control-plane/pull/18)
- 対象Head Branch：`codex/awop-04-03-parent-pr`
- 所有Repository：`awop-control-plane`
- 依存：AWOP-04-02、AWOP-04-03-R2、AWOP-04-03-R3、AWOP-04-03-R5、AWOP-04-03-R6、AWOP-04-03-R7

## 目的

PR #18の追加レビューで残った7件を、Worker Proposalを認可根拠にしないServer-owned境界として修正する。既存のR3によるD0／D1／D2のCI収集Gateは変更せず、コメント3998633114は追加修正不要として扱う。

## 修正判断

PR #18の現行Headで、typed Resultの実Repository入力変換、ACTIVE Claim identity、Gate入力、現在Snapshot、Project-scoped参照、公開APIのReservation lifetime、Request／Contract Version比較に未成立箇所が残っている。これらは親Ticketの受け入れ条件に直接関係するため、完了済みR2を再オープンせず、本Follow-upへ分離して修正する。

## レビュー指摘との対応

- [x] typed `CLARIFYING_PROPOSAL`の複数Questionと`CONTRACT_DRAFT`のtyped payloadを、Server側で実Repositoryの永続化入力へ変換し、Request Version／Gate検証後の実保存まで接続する（3998633095）。
- [x] ACTIVE ClaimのServer-owned Assignee／Runnerを常に採用し、入力の不一致、Claimなし、期限切れ、Binding不一致を拒否する（3998633096）。
- [x] Membership、Permission、Controller、Concurrency、Conflict、Task ContractのGate入力をServer-owned状態から構成し、Worker payloadの上書きを許可しない（3998633098）。
- [x] 現在のTask、Execution、Restore Generation、Request／Contract VersionをServer側で必須再読込し、欠落・読込失敗・不一致をGate前にfail-closedにする（3998633100）。
- [x] TASK_PLAN、REPLAN、Evidence参照をServer-ownedのProject-scoped Readerで解決し、実在レコード、Project所属、Contract対応を検証する（3998633105）。
- [x] 公開`submitWorkerTaskProposal()`とAliasでReservation／Integration lifetimeを共有し、同一Proposalの順次・並行再送を重複受理しない（3998633107）。
- [x] Request VersionとContract Version Numberを独立して比較し、同一Contract IDの対応だけを確認する（3998633111）。
- [x] D0／D1／D2 Integration TestのCI収集はR3のGateで解消済み。現行CIで12/12成功しているため追加変更しない（3998633114）。

## Write Scope

- `src/control-server/request/supervisor/requester-runner-supervisor.ts`
- `src/control-server/request/supervisor/supervisor-routing.ts`
- `src/control-server/request/supervisor/supervisor-proposal-validation.ts`
- `src/control-server/request/supervisor/worker-task-proposal/`
- `src/control-server/task-assignment/runner-selection/runner-selection.ts`
- `src/control-server/persistence/clarifying-question-repository.ts`
- `src/control-server/persistence/contract-draft/contract-draft-repository.ts`
- `src/control-server/persistence/task-plan-repository.ts`
- `src/control-server/persistence/task-contract-repository.ts`
- `src/control-server/persistence/task-contract-repository-input.ts`
- `src/control-server/persistence/task-contract-repository-mapping.ts`
- `tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts`
- `tests/integration/awop-04-03-r8-server-owned-proposal-boundary.test.ts`

実装時はこのRepository相対Pathの範囲だけを変更する。既存R5／R6／R7の責務を置き換えず、AWOP-04-02 Gate本体、DB Schema／Migration、API、UI、Runner／Protocol、CI収集設定、PR Merge／Force Pushは変更しない。追加Pathが必要な場合は実装を広げず、理由と必要Pathを`partial` Reportへ返す。

## 対象

- [x] typed ResultのServer-owned永続化入力変換と、複数Question／Contract Draftの実保存を接続する
- [x] ACTIVE Claim identity、期限、Binding、Assignee／RunnerをServer-owned状態で固定する
- [x] Gate認可入力とTask／Execution／Generation SnapshotをServer側で再読込して比較する
- [x] Task Plan／REPLAN／Evidence参照をProject-scoped Readerで検証する
- [x] 公開Proposal APIのReservation lifetimeを共有し、順次・並行Replayを一度だけ受理する
- [x] Request VersionとContract Version Numberを独立比較する
- [x] 上記の成功経路、欠落／障害／越境／不一致／Replay拒否をUnit／Integration Testで検証する

## 対象外

- D0／D1／D2のCI収集設定（AWOP-04-03-R3で受入済み）
- AWOP-04-02のWorker Launch Gate本体、DB Schema／Migration、API、UI、Runner／Protocol
- Supervisor prompt、Conflict Engine、Human Gate、親Ticketの標準機能拡張
- PRのMerge、Force Push、既存PR以外のBranch変更

## 受け入れ条件

- [x] Valid typed `CLARIFYING_PROPOSAL`／`CONTRACT_DRAFT`がServer-owned変換を経て実Repositoryへ保存され、複数QuestionとRequest／Contract Version、Gateを検証できる
- [x] ACTIVE ClaimのAssignee／Runner以外、Claimなし、期限切れ、Binding不一致のRoutingを理由付きで拒否する
- [x] Worker payloadがMembership、Permission、Controller、Concurrency、Conflict、Task Contractを上書きできない
- [x] snapshot欠落、Server再読込失敗、古い／未来のTask・Execution・Restore Generation・Request／Contract VersionをGate前に拒否する
- [x] Task Plan、REPLAN、Evidenceの参照が同一Projectの実在Server-owned recordとContractへ対応し、Project越境を拒否する
- [x] 公開APIとAliasの同一Proposal再送が順次・並行とも一度だけ受理される
- [x] 変更後Headで対象Unit／Integration、TypeScript検査、対象Lint、`git diff --check`が成功する

## 検証

- [x] typed Result ingressの実Repository Integration Test（複数Clarifying Question、Contract Draft、Request／Contract Version）
- [x] Claim mismatch／期限切れ／Binding不一致、Server-owned Gate上書き、欠落・失敗Snapshot、Project越境の否定Test
- [x] 公開API／Aliasの順次・並行Replay拒否Test
- [x] 変更対象TypeScript検査、ESLint
- [x] `git diff --check`
- [x] PR #18の修正後Head、base、CIをCoordinatorが確認する

## Coordinator受入（2026-09-15）

Worker-1 attempt-02のcompleted Reportを収集し、R8を`DONE`へ受入した。PR #18の変更は`faf7676`として`codex/awop-04-03-parent-pr`へforce-free push済み。R8対象Unit 48/48、R8/D0/D1/D2専用`awop_test` DB Integration 12/12、`typecheck:repository-remaining`、対象ESLint、`git diff --check`が成功した。PR CI Run `34911504059`は全チェック成功で、Mergeは未実施である。

## 実装メモ

既存のRepository Port、Project Context、AWOP-04-02 canonical Gate、R4〜R7のReservation／handoff／reconciliation契約を再利用する。Client／Worker payloadを認可根拠にせず、現在Snapshotの取得不能は安全側へ拒否する。Request VersionとContract Version Numberは別のServer-owned counterとして比較する。
