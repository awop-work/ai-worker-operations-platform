# AWOP-04-03-R2: PR #18 Supervisor Proposalレビュー必須修正

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（typed Result ingress／Claim routing／server-owned validation）
- 対応要件：`requirements/04-workflow.md` §7.3、§7.8、`requirements/02-project-access.md` §4.5、`requirements/13-decisions.md` A-20
- 対応AC：AWOP-04-03 AC-01〜AC-07、AWOP-04-03-D0／D1／D2の受け入れ条件
- 親チケット：AWOP-04-03
- 先行Follow-up：AWOP-04-03-R1（DONE）
- 対象PR：[Control Plane #18](https://github.com/awop-work/awop-control-plane/pull/18)
- 対象Head Branch：`codex/awop-04-03-parent-pr`
- 所有Repository：`awop-control-plane`
- 依存：AWOP-04-03-D0、AWOP-04-03-D1、AWOP-04-03-D2、AWOP-04-03-R1、AWOP-04-02

## 目的

PR #18のSupervisor Proposalを、Server-ownedのClaim、Project、Task／Execution Snapshot、Version、Gate認可、永続化境界で再検証し、レビューで確認された不正入力とReplayを拒否できる状態にする。

## 修正判断

PR #18の最新レビューで指摘されたHigh 5件、Medium 3件は、Supervisor出力をServerが安全に受理し、Claim、Project Scope、Task Contract、Version、Gateを再確認するという親Ticketの受け入れ条件に直接反する。したがって、すべて必須修正として扱う。AWOP-04-03-R1のmain Gate接続は完了済みであり、R1を再オープンせず、親の未成立条件をこのFollow-upで修正する。

CIのTest収集設定（`.github/workflows/ci.yml`、`tsconfig.control-plane-tests.json`）は、現在進行中のAWOP-02-09-R1とWrite Scopeが競合するため、AWOP-04-03-R3へ分離する。R2ではTest本体と局所検証だけを修正する。

## レビュー指摘との対応

- [ ] `CLARIFYING_PROPOSAL`の複数Questionと`CONTRACT_DRAFT`のtyped payloadを、既存Repositoryの永続化入力へServer側で変換し、Validator通過後に実際の保存まで到達させる。Request Version／Gateを含むIntegration Testを追加する（レビューP1、コメント3998633095）。
- [ ] `claimReference()`がClientのassignee指定を優先しないよう、Server-owned ACTIVE ClaimのAssignee／Runnerへ固定する。Claimなし、期限切れ、Binding不一致、別Runnerを拒否するNegative Testを追加する（P1、3998633096）。
- [ ] Worker proposalのGate認可入力をServer-ownedのMembership、Permission、Controller、Concurrency、Conflict、Task Contractから構成し、Worker payloadの上書きを拒否する（P1、3998633098）。
- [ ] Proposal Version、現在Task、Execution、Restore GenerationをServer側で必須再読込し、snapshot欠落、読込失敗、Version／Execution／Generation不一致をGate前にfail-closedにする（P1、3998633100）。
- [ ] TASK_PLAN、REPLAN、Evidence等の参照をServer-ownedのProject-scoped Readerで解決し、実在レコード、Project所属、Contract対応を検証する。Project越境参照を拒否する（P1、3998633105）。
- [ ] 公開`submitWorkerTaskProposal()`とAliasが共有Reservation／Integration lifetimeを使用し、同一Proposalの順次・並行再送を二重受理しない（P2、3998633107）。
- [ ] Request VersionとContract Version Numberを独立したServer-owned counterとして比較し、同一Contract IDの対応だけを確認する（P2、3998633111）。

## Write Scope

- `src/control-server/request/supervisor/requester-runner-supervisor.ts`
- `src/control-server/request/supervisor/supervisor-routing.ts`
- `src/control-server/request/supervisor/supervisor-proposal-contract.ts`
- `src/control-server/request/supervisor/supervisor-proposal-validation.ts`
- `src/control-server/request/supervisor/worker-task-proposal/`
- `src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-contract.ts`
- `src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration.ts`
- `src/control-server/persistence/clarifying-question-repository.ts`
- `src/control-server/persistence/contract-draft/contract-draft-repository.ts`
- `src/control-server/persistence/task-plan-repository.ts`
- `src/control-server/persistence/task-contract-repository.ts`
- `src/control-server/persistence/task-contract-repository-input.ts`
- `src/control-server/persistence/task-contract-repository-mapping.ts`
- `tests/unit/awop-04-03-d0-supervisor-proposal-schema.test.ts`
- `tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts`
- `tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts`
- `tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts`
- `tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts`
- `tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts`
- `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-03-R2/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

追加のRepository Readerや既存Fixtureが必要になった場合は、実装をWrite Scope外へ広げず、理由と必要Pathを`partial` Reportへ返す。既存のAWOP-04-02 Gate本体、DB Schema／Migration、API、UI、Runner／Protocol、`.github/workflows/ci.yml`、`tsconfig.control-plane-tests.json`、親Ticket、既存Summary、`main`は変更しない。

## 対象

- [ ] typed Supervisor ResultのServer-owned ingress変換と、複数Question／Contract Draftの実保存を接続する
- [ ] Claim identity、Claim期限／Binding、Project ScopeをServer-owned状態で固定する
- [ ] Gate認可入力、Task／Execution／Generation Snapshot、Request／Contract VersionをServer側で再読込して比較する
- [ ] Task Plan／REPLAN／Evidence参照をProject-scoped Readerで検証する
- [ ] 公開Proposal APIのReservation lifetimeを共有し、順次・並行Replayを一度だけ受理する
- [ ] 上記の成功経路と拒否経路を既存D0／D1／D2のUnit／Integration Testへ追加する

## 対象外

- CIのTest収集・required Gate接続（AWOP-04-03-R3で実施）
- AWOP-04-02のWorker Launch Gate本体、DB Schema／Migration、API、UI、Runner／Protocol
- Supervisor prompt、Conflict Engine、Human Gate、親Ticketの標準機能拡張
- PRのMerge、Force Push、既存PR以外のBranch変更

## 受け入れ条件

- [ ] Valid typed `CLARIFYING_PROPOSAL`／`CONTRACT_DRAFT`が、Server-owned変換を経て実Repositoryへ保存され、複数QuestionとRequest Version／Gateを検証できる
- [ ] ACTIVE ClaimのAssignee／Runner以外、Claimなし、期限切れ、Binding不一致のRoutingを理由付きで拒否する
- [ ] Worker payloadがMembership、Permission、Controller、Concurrency、Conflict、Task Contractを上書きできない
- [ ] snapshot欠落、Server再読込失敗、古い／未来のTask・Execution・Restore Generation・Request／Contract VersionをGate前に拒否する
- [ ] Task Plan、REPLAN、Evidenceの参照が同一Projectの実在Server-owned recordとContractへ対応し、Project越境を拒否する
- [ ] 公開APIとAliasの同一Proposal再送が順次・並行とも一度だけ受理される
- [ ] 変更後Headで対象Unit／Integration、TypeScript検査、対象Lint、`git diff --check`が成功する

## 検証

- [ ] D0／D1／D2対象Unit Test（成功、Project越境、Claim mismatch、stale、欠落Snapshot、Replay）
- [ ] typed Result ingressの実Repository Integration Test（複数Clarifying Question、Contract Draft、Request／Contract Version）
- [ ] Worker Task ProposalのServer-owned Gate入力、Project-scoped reference、順次／並行ReplayのNegative／Concurrency Test
- [ ] 変更対象Typecheck、ESLint
- [ ] `git diff --check`
- [ ] PR #18の修正後Head、base、CIはR3完了後にCoordinatorが確認する

## 実装メモ

既存のRepository Port、Project Context、AWOP-04-02 canonical Gateを再利用し、Client／Worker payloadを認可根拠にしない。Request VersionとContract Version Numberは別の現在値として保持し、同一Contract IDの対応だけを確認する。CI設定の競合はR3の依存で解消する。
