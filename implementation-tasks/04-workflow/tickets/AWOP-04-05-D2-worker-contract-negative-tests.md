# AWOP-04-05-D2: Implementation Worker契約結合・否定試験

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.5、7.8、`requirements/03-request-contract.md` 6.4
- 対応AC：AC-02、AC-06
- 親チケット：AWOP-04-05
- 依存：AWOP-04-05-D0、AWOP-04-05-D1
- 所有Repository：`awop-control-plane`

## Write Scope

- `tests/integration/awop-04-05-d2-worker-contract.test.ts`（既存attemptの配置整理に限る）
- `tests/integration/awop-04-05/worker-contract.test.ts`（D0 Command／D1 ResultをMock Runnerで結合する契約Test）

実装時はこのRepository相対Pathだけを変更する。D0／D1の契約Source、既存のRunner／Claim／Lease／Task処理、永続化、Git／Process操作、Worker起動、Ticket状態、共有設定は変更しない。Mock Runnerはテスト内のデータ／関数として扱い、実際のProcess、DB、外部Serviceを起動しない。

## 目的

Claim、Lease、Worktree、Contract VersionとWorker入出力契約を結合し、範囲外・旧Executionを安全に拒否する。

## 対象

- [x] Mock Runnerとの契約Test
- [x] Claimなし、Worktree不一致、Contract外、旧Executionを拒否する
- [x] Resultの差分識別情報が実行契約と一致することを確認する

## 受け入れ条件

- [x] Worktree／承認範囲外変更を完了Resultにできない
- [x] 旧Execution Resultを現在Taskへ適用しない
- [x] 無効Claim／LeaseでWorkerを開始しない

## 検証

- [x] Mock Runner Integration Test
- [x] 否定系契約Test

## Coordinator受入記録（2026-09-14）

- Worker-1 attempt-02の`completed` Reportを確認し、最終変更PathがWrite Scope内の`tests/integration/awop-04-05/worker-contract.test.ts`だけであることを確認した。前回のroot-level配置は除去され、共有設定・依存・製品Sourceは変更されていない。
- Mock Runner結合Testは、無効Claim／Lease時にRunnerを開始しないこと、Worktree／Execution Scope外をCommandで拒否すること、Resultの差分識別情報をCommandへ結び付けること、旧Execution Resultを現在Taskへ適用しないことを確認した。
- D0／D1／D2専用Test 15/15、標準`tsconfig.control-plane-tests`のScoped TypeScript、Targeted ESLint、標準globでのD2 Test発見、`git diff --check`が成功したため受入れた。
