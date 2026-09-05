# AWOP-05-08-I1-R3: Authenticated Task Ingress統合

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：5人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.6、8.7
- 対応AC：AC-21、20.1共通安全確認
- 親チケット：AWOP-05-08-I1
- 依存：AWOP-05-08-I1-R2、AWOP-05-05-C0、AWOP-05-05-C1、AWOP-05-05-C2、AWOP-05-06
- 発生元：PR #81 Review High 2

## Write Scope

- `src/local-runner/main.ts`
- `src/local-runner/task-execution.ts`
- `src/local-runner/transport-session.ts`
- `src/local-runner/transport-session-contract.ts`
- `src/local-runner/heartbeat-lease.ts`
- `src/local-runner/runner-task-ingress.ts`（必要な場合の新規Composition Module）
- `tests/unit/awop-05-08-runner-boundary-composition.test.ts`
- `tests/integration/awop-05-08-runner-boundary-composition.test.ts`
- `tests/integration/awop-05-05-transport-session.test.ts`
- `tests/integration/awop-05-05-heartbeat-lease.test.ts`
- `implementation-tasks/summaries/AWOP-05-08-I1-R3/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Control Server API、Schema／Migration、Credential Store／Keychain、Journal永続化、Git Finalizer、配布物、署名／notarization、Package、Ticket statusは変更しない。既存Transport／Lease契約の後方互換は残さず、呼出し側とTestを同じ変更で更新する。

## 目的

認証・Project／Repository／Task／Execution認可済みCommandの受信からprocess startまでを、Production Runnerが所有する単一`TaskExecutionBoundary` instanceへ接続し、CancelとLease停止も同じinstanceへ流す。

## 対象

- [ ] authenticated `receiveCommand`後の実DispatcherからTask executionを呼び出す
- [ ] Production compositionがRunner lifetimeで単一Boundary instanceを構築・所有する
- [ ] AI CLI／Repository Command開始の別spawn経路を持たない
- [ ] CancelとLease失効時の停止を同じBoundary instanceへ接続する
- [ ] Integration Testをhelper直接呼出しではなくauthenticated ingressからchild開始／安全停止まで通す

## 受け入れ条件

- [ ] 未認証、stale Session、権限失効、Task／Execution不一致ではprocessを開始しない
- [ ] 認証済みCommandもOwner policyまたはOS capability未成立なら`DISABLED`になる
- [ ] Cancel／Lease停止が開始済みchild／grandchildの同一process groupへ届く
- [ ] Production RunnerにComposite Boundaryを迂回するTask start経路がない

## 検証

- [ ] authenticated ingressからTask結果までのUnit／Integration Test
- [ ] stale／unauthorized／Cancel／Lease失効の否定Test
- [ ] `npm run typecheck:runner`
- [ ] 対象ESLint
- [ ] `git diff --check`
