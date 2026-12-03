# AWOP-04-01-D2: WAITINGとTask種別DONE lifecycle

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 5.1、`requirements/04-workflow.md` 7.1
- 対応AC：AC-02、AC-07、AC-08、AC-14
- 親チケット：AWOP-04-01
- 依存：AWOP-04-01-D0、AWOP-04-01-D1

## Write Scope

- `src/control-server/task-assignment/task-state-lifecycle.ts`（新規。WAITING理由／次の操作者／解除操作の型付き補助情報、Explore／ImplementationのDONE条件Predicate、D0／D1の状態Contractとの接続）
- `tests/unit/awop-04-01-D2-waiting-done-lifecycle.test.ts`
- `tests/integration/awop-04-01-D2-waiting-done-lifecycle.test.ts`
- `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-01-D2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

D0の`task-state-contract.ts`、D1の`task-state-transition.ts`／`task-state-repository.ts`は読み取り・利用のみとし、状態語彙、遷移Guard、履歴Appendの既存挙動を変更しない。`prisma/`、Migration、`queue/`、`claim-reservation/`、Runner／Lease、API、Human Gate、Cancel、Blocker、UI、他Ticket、`package.json`、tsconfig、Ticket状態、`EXECUTION_ORDER.md`、領域READMEは変更しない。WAITING補助情報は利用者向け状態を増やさず、後続のBlocker／Human Gate／UIが利用できる型付き入口として定義する。DONE判定はTask種別ごとの必要条件を明示し、Git統合、Verifier／Evaluator、Finalizer、Mapの実装をこのTicketへ取り込まない。

## Group実行Context（2026-09-11）

- Canonical Group：`AWOP-04-01`
- Integration target：`awop-control-plane:main`（開始Base SHA：`b32fc9eff6fea139efd9586fff047f86758ab2e1`）
- Group Branch：`coordination/awop-03-03-04-01-09-02`（同一control-plane Session Worktreeで、他GroupとはWrite Scopeを分離）
- Branch owner：Coordinator
- Group Worktree：Agent Tooling管理のcontrol-plane Session Worktree
- Child Task：`AWOP-04-01-D2`。D0／D1受入済み。D2受入後に親`AWOP-04-01`の統合受入を行う
- 並行境界：本GroupはWAITING／DONEの型付きLifecycle PredicateとD2専用Testだけを予約し、D0／D1のContract／Guard／履歴Append、後続のBlocker／Human Gate／Runner／UI実装には書き込まない

## 目的

WAITINGの理由・次の操作者・解除条件と、Explore／Implementationで異なるDONE条件を既存状態契約へ接続する。

## 対象

- [x] WAITING理由、次の操作者、解除条件を状態へ関連付ける入口を実装する
- [x] Explore TaskとImplementation Taskで異なるDONE条件を選択できるようにする
- [x] WAITING情報と状態履歴の整合を検証する

## 対象外

- Human Gateの承認規則
- Cancel状態機械
- Worker実行

## 受け入れ条件

- [x] WAITINGへ理由と解除操作を関連付けられる
- [x] Task種別に合わないDONE条件を適用できない
- [x] WAITINGの補助情報を新しい利用者向け状態として扱わない

## 検証

- [x] WAITINGとDONE条件のUnit Test
- [x] Task種別ごとのIntegration Test

## Coordinator Acceptance（2026-09-11、Attempt 1）

Worker-1のReport、Summary、実差分を突合した。変更はWAITING補助情報とTask種別別DONE Predicateを定義するSource 1Path、およびD2専用Unit／Integration Testの2Pathに限定されている。WAITING理由、次の操作者、解除操作、解除条件は既存の7表示状態と分離した型付き情報として検証され、D1のVersion／Execution／操作者／許可遷移Guardを利用している。Exploreは調査結果の受理と次処理をDONE条件とし、ImplementationはVerifier／Evaluator、変更同一性、Finalizer、Remote統合、未解決Gateなし、Baseline更新をDONE条件とする。Task種別の不一致、WAITING情報の欠落・残存、履歴Projectionの不整合を拒否することを専用Testで確認した。

`npx eslint`、`npm run typecheck:control-plane-tests -- --pretty false`、D2専用Unit Test 6件、D2専用Integration Test 2件、WorkerのCompiled Build、`git diff --check`が成功した。`prisma/`、Migration、既存D0／D1実装、Blocker／Human Gate／Cancel／Runner／UIの実装範囲へ変更はない。Repository全体回帰は同一Groupの統合Snapshot／PR CIへ委譲する。
