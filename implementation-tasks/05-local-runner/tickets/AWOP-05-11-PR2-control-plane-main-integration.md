# AWOP-05-11-PR2: Control Plane の最新 main への統合

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：3人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-control-plane`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.1
- 対応AC：AWOP-05-11-C1／C3／C6-R1／R4の受入条件
- 依存：AWOP-05-11-C1、C3、C3-R1、C4、C6-R1、C6-R4（DONE）、最新 main の取得
- Environment Profile：`none`

## 目的

受入済み AWOP-05-11 の Control Plane 差分を最新 main の実装構成へ移し、関係のない 12-05／R11／旧作業差分を含めずに PR を提出できる状態へする。

## Write Scope

- `.github/actions/run-product-database-gates/action.yml`
- `next.config.ts`
- `package.json`
- `package-lock.json`
- `tsconfig.control-plane-tests.json`
- `src/app/api/runner/v1/register/route.ts`
- `src/app/api/runner/v1/commands/`
- `src/app/api/runner/v1/messages/`
- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`
- `src/control-server/persistence/command-outbox/`
- `src/control-server/persistence/artifact-production-volume.ts`
- `src/control-server/runner-transport/`
- `src/control-server/workflow/finalizer/remote-cancel-production-composition.ts`
- `src/instrumentation.ts`
- `tests/integration/awop-02-05-invite-lifecycle/runtime-and-token-read.test.ts`
- `tests/integration/awop-05-11-c1-task-transport.test.ts`
- `tests/integration/awop-05-11-c3-artifact-production-wiring.test.ts`
- `tests/integration/awop-05-11-c6-live-transport-fixture.ts`
- `tests/integration/awop-05-11-c6-live-transport.test.ts`
- `tests/unit/awop-05-11-c1-task-transport.test.ts`
- `tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts`
- `tests/unit/awop-05-11-c6-r1-owner-bridge.test.ts`
- `tests/unit/auth-server-runtime-owner.test.ts`
- `tests/unit/awop-09-04-c1-i2-human-gate-browser-composition.test.ts`

既存の `.rej` は Coordinator が残した移植診断であり、読むだけにする。変更内容は上記の製品 Path に反映する。

## 対象

- [ ] 最新 main の関数型 Persistence／Runtime Owner 構成へ、既存 Transport／Artifact／Result の差分を一括移植する
- [ ] Patch reject の全箇所と関連する import／型／Test 配線をまとめて解消する
- [ ] PROP、12-04／12-06、12-05、R11 の別 Scope を混入させない

## 受け入れ条件

- [ ] AWOP-05-11 の Command claim、認証済み message ingress、Result／Artifact の既存受入契約を保つ
- [ ] 対象 Typecheck、Build、局所 Unit／Integration が最新 main 上で成功する
- [ ] 専用 DB／TLS の再実行は変更影響がある対象 Gate に絞り、既成功の全体検証を無条件に繰り返さない
- [ ] `git diff --check` と Scope／秘密値確認が成功する

## Coordinator Gate

2026-09-26 の最新 main は Persistence と Runtime Owner の構成を変更済み。受入済み差分を新しい Group Worktreeへ移したところ、`server-production-runtime`、Outbox／Result Repository、`instrumentation`、関連Testに patch reject が発生した。Worker はこの集合を一度に調べ、最小の移植修正を行う。PR の Push／作成は Coordinator が担当する。
