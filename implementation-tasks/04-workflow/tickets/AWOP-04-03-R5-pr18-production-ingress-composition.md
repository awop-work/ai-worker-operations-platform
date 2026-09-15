# AWOP-04-03-R5: PR #18 production Worker Task Proposal ingress composition

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（production ingress／composition）
- 対応要件：`requirements/04-workflow.md` §7.3、§7.8、`requirements/10-deployment-and-quality.md` §18.2、§18.3、`requirements/13-decisions.md` A-20
- 対応AC：AWOP-04-03 AC-16、AC-19、D2「Worker追加要求をRun Controllerの起動Gateへ渡す」
- 親チケット：AWOP-04-03
- 先行Follow-up：AWOP-04-03-R4（DONE）
- 対象PR：[Control Plane #18](https://github.com/awop-work/awop-control-plane/pull/18)
- 対象Head Branch：`codex/awop-04-03-parent-pr`
- 所有Repository：`awop-control-plane`
- 依存：AWOP-04-02-D2、AWOP-04-03-D2、AWOP-04-03-R2、AWOP-04-03-R3、AWOP-04-03-R4（すべてDONE）

## 目的

実際のControl Server Supervisor ingressが、Server-owned snapshot、Prisma-backed reservation、transaction-awareなTask handoffを備えたproduction Worker Task Proposal Integrationを生成・保持し、検証済みWorker ProposalをRun ControllerのGateへ渡せる状態にする。

## 修正判断

PR #18のHead `63596e3b86c818bd6ba3ade782c4e036c02af41f` への再レビューで、durable integration factoryを呼んでいるのがR4のTestだけで、既存のControl Server ingress／Supervisor compositionからproduction factoryへ接続するcall siteがないと指摘された。公開入口のdefault instanceもPrisma client、fresh snapshot reader、Task handoffを持たないため、production経路はfail-closedのまま実処理へ到達しない。親ACとR4のproduction composition条件を、実際のingressで確認できる最小修正として分離する。

R4の永続予約Repository、Task handoffの完了条件、RESERVED reconciliationの内部実装はそれぞれR6／R7で扱う。R5はそれらを既存のControl Server ingressへ接続するcompositionと、実経路の受入Testだけを担当し、R4を再オープンしない。

## Write Scope

- `src/control-server/request/supervisor/requester-runner-supervisor.ts`
- `src/control-server/request/supervisor/requester-runner-supervisor-contract.ts`
- `src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-production-composition.ts`
- `tests/unit/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts`
- `tests/integration/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts`

実装時はこのRepository相対Pathの範囲だけを変更する。R6のReservation Repository、Prisma Schema／Migration、R7のController Restart Reconciliation、AWOP-04-02 Gate本体、Runner／Protocol、UI、main、PR Merge／Force Pushは変更しない。追加Pathが必要な場合はReportの`followup_requests`へ理由を返す。

## 対象

- [x] 実際のSupervisor result ingressまたは同等のControl Server compositionから、production Worker Task Proposal Integrationを必須依存として生成・保持する
- [x] Prisma-backed reservation、Server-owned fresh snapshot reader、transaction-aware Task handoffをproduction compositionへ渡し、未接続時は状態変更前に理由Code付きで拒否する
- [x] typed Worker Proposalを実際のingressからGate／Task handoffへ渡し、受理後にserver-owned Task IDを返す成功経路を追加する
- [x] 同じcompositionの再生成・再送がR4のdurable reservationと接続して一度だけ受理されることを検証する

## 対象外

- Task handoffのTask ID必須制約、COMMITTED Schema guard、handoff失敗境界（AWOP-04-03-R6）
- RESERVED行の起動後照合・収束（AWOP-04-03-R7）
- Supervisor prompt、一般Replay／Operation Journal、AWOP-04-02 Worker Launch Gate本体、API公開範囲の拡張

## 受け入れ条件

- [x] 実際のControl Server ingressがproduction factoryを呼び、Prisma-backed reservation／fresh snapshot reader／transaction-aware Task handoffを同じcomposition lifetimeで保持する
- [x] production依存のどれかが未接続または読込不能な場合、Gate／Task／外部書込みを開始せず安定した拒否理由Codeを返す
- [x] 有効なtyped Worker Proposalが実ingressからGateを通り、同一DB transactionのTask handoffでserver-owned Task IDを得てACCEPTEDになる
- [x] 別Controller／再生成compositionからの同一Proposalは、R4の永続予約と連携して2件目のTaskを作らない
- [x] 変更後Headでproduction compositionのUnit／専用DB Integration、TypeScript検査、対象Lint、`git diff --check`が成功する

## 検証

- [x] Unit Test（必須composition、missing dependencyのfail-closed、typed ingress）
- [x] 専用DB Integration Test（実Supervisor ingress、fresh snapshot、Task handoff、再生成／再送）
- [x] 既存R4 durable reservationとの重複・並行否定系
- [x] 変更対象Typecheck、ESLint、`git diff --check`

## 実装メモ

既存のRequesterRunnerSupervisor、D0/D1/D2のtyped Result境界、R4の`createProductionWorkerTaskProposalIntegration`を再利用する。Worker payloadをproduction Gateの認可根拠にせず、既存のServer-owned readerとRun Controller handoffをcompositionで明示する。結果種別を追加する場合も、既存Contractと親ACに必要な最小範囲に限定する。
