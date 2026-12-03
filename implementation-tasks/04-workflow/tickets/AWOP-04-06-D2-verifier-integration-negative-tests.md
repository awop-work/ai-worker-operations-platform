# AWOP-04-06-D2: Verifier結合・否定試験

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.6
- 対応AC：AC-02、AC-13
- 親チケット：AWOP-04-06
- 依存：AWOP-04-06-D0、AWOP-04-06-D1
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/validation-result-acceptance/`（新規。発行済みD0 Command、現在Execution、D1 Resultを結び付け、既存Command Result Repositoryへ安全なResult投影を登録し、後続Snapshot向けに返す）
- `tests/unit/awop-04-06-d2-verifier-integration.test.ts`
- `tests/integration/awop-04-06-d2-verifier-integration.test.ts`（既存OperationResult永続化を使う専用Test DB Integration）

検証は既存の`CommandResultRepository`／`OperationResult`を使い、新しいSchema／Migrationや共通Repositoryの変更を追加しない。永続記録には検証結果、Repository、基準Commit、Execution、内容識別子、Contract Versionだけを含む最小投影を使い、Task Contract本文、Raw Log、Secret、ローカル絶対Pathを保存しない。Mock RunnerはIntegration Test内のFixtureとし、Process起動、Execution Management、API、Snapshot保存は変更しない。`AWOP-04-04-D1`のExplore AcceptanceとTask StateのSource／Test Scope、共有設定、他Ticket、親Ticket、Ticket状態は変更しない。

## Group実行Context

- Canonical Group：`AWOP-04-04+AWOP-04-06`
- Integration target：`awop-control-plane:main`（開始Base SHA：`e0ae6f9134ad57e8180c05892224ff87d9c898ba`）
- Group Branch：`coordination/awop-04-04-04-06-20260915`
- Branch owner：Coordinator
- Group Worktree：Agent Tooling管理のcontrol-plane Session Worktree
- Child Ticket：`AWOP-04-06-D2`。D0、D1は受入済み
- 並行境界：`AWOP-04-04-D1`のExplore Acceptance／Task State SourceとUnit／Integration Testとは別のValidation Result Acceptance Source／Testsだけを変更する

## 目的

Mock RunnerからValidation結果を受け取り、対象不一致、欠損、重複を安全に拒否して後続Snapshotへ渡す。

## 対象

- [x] Mock Runnerから受けたResultを既存の永続Resultへ安全に結合する
- [x] 必須未実行、結果欠損、重複、対象不一致、stale Executionを拒否する
- [x] 構造化Validation結果を後続Snapshot向けの値として返す

## 受け入れ条件

- [x] stale／対象不一致Resultを永続化または後続Snapshotへ適用しない
- [x] 同一Resultの再送で永続Validation件数を増やさず、同一内容の保存済みResultへ収束する
- [x] 合格ResultからRepository、基準Commit、Execution、内容識別子、Contract Versionを追跡できる
- [x] 永続ResultへTask Contract本文、Raw Log、Secret、ローカル絶対Pathを含めない

## 検証

- [x] Unit／Integration／否定Test（`local-test-db`で実行。Skipは未検証として扱う）

## Coordinator実行記録

Attempt 01は`local-test-db`環境を安全に用意できずCodex起動前に停止し、変更はない。実装は`none` profileで継続し、専用Test DBを使うIntegration Testは未検証のまま残して後続Attemptで必ず実行する。

Attempt 02は`partial`。D2 acceptance boundaryと否定Testを追加し、`db:validate`、対象ESLint、D2 Unit 9件、D0/D1/D2 focused Unit 18件、`git diff --check`は成功。Integration Testは専用`awop_test` DBがなくSkip。全体TypeScript検査は既存Prisma／task-plan／task-state等の診断で失敗し、D2診断は報告されていない。

Coordinator reviewで、Command ID／Operation IDがない入力をExecution内の最新VALIDATE Outbox rowへ結び付ける経路と、`safeParameters`に基準Commit・内容識別子・Contract Versionがない場合にも一致扱いする経路を確認した。この場合、D1 Resultが発行済みD0 Commandと同じ対象であることを確認できない。完全な発行済みCommandへの照合を必須にし、ID／対象フィールド欠落・不一致を拒否するUnit／Integration否定Testを追加する。専用DBのIntegration Testも未検証のため、Ticketは`IN_PROGRESS`を維持する。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-06-D2/20260915T074514Z-worker-2-attempt-02.md`; Runtime実差分の`src/control-server/workflow/validation-result-acceptance/`とD2 Unit／Integration Test。

Attempt 03は`partial`。Command ID／Operation IDを必須化し、Execution内の最新VALIDATE rowへのfallbackを除去。OutboxのRepository、基準Commit、内容識別子、Contract Versionとの完全照合と欠損／不一致の否定Testを追加した。D0／D1／D2 Unit 20件、D2 ESLint、Prisma Schema検証、`git diff --check`は成功。専用`awop_test` DBが利用できずDB-backed IntegrationはSkip、全体TypeScript Test検査は既存のPrisma／task-state／task-plan診断で失敗し、D2診断は報告されていない。Attempt 02のCoordinator source review指摘は差分で修正されたことを確認した。専用DB Integrationの合格まで`IN_PROGRESS`を維持する。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-06-D2/20260915T080225Z-worker-2-attempt-03.md`; Runtime実差分の`src/control-server/workflow/validation-result-acceptance/`とD2 Unit／Integration Test。

Attempt 04は`blocked`。専用Containerは起動し、専用loopback `awop_test`も存在するが、Worker Hostへ安全な`TEST_DATABASE_URL` sourceが渡らずCodex起動前に停止した。Coordinatorが直接実行したD2 Integrationは、受理処理に入る前に、TestがSession Worktree内の`node_modules/.bin/prisma`を固定参照し、実行環境に存在しないため失敗した。D2 IntegrationのCLI解決を修正し、CoordinatorがDB Gateを再実行するまで`IN_PROGRESS`を維持する。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-06-D2/20260915T082458Z-worker-2-attempt-04.md`; Coordinator実行のD2専用DB Integration（Test setupで失敗、Acceptance未到達）。

Attempt 05は`partial`。D2 Integration TestのPrisma CLIをCWD固定Pathから`createRequire`による実行時解決へ変更し、D2 Unit 11件、対象ESLint、Schema validation、差分確認、CLI解決Probeが成功した。非DB Integrationは1件Skip、失敗0。Worker TypeScript／Build検査は既存のtask-plan／task-state／Prisma診断とTest alias rewriteの依存layout問題で失敗し、D2診断は報告されていない。Coordinatorの専用`awop_test` DB Integrationは1件成功、失敗0、Skip0。DB Gateのcommand identity、対象照合、再送時の単一永続化、stale Execution拒否を確認し、Source／TestとACをレビューした。Worker outcomeが`partial`のためコード変更を求めず、DB Gate通過を記録するcompleted確認を依頼し、Attempt 06をworker-2へ`none` profile／`control-plane`でdispatchした。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-06-D2/20260915T085148Z-worker-2-attempt-05.md`; Coordinator実行のD2専用DB Integration（1件成功、失敗・Skipなし）。

Attempt 06は`completed`。Runtime差分はAttempt 05から変わらず、CoordinatorがWrite Scope、Command ID／Operation IDと発行済みCommand対象の照合、Result projection、Snapshot向け戻り値を確認した。Unit 11/11、対象Lint、Schema validation、専用`awop_test` DB Integration 1件（成功、失敗・Skipなし）、`git diff --check`を確認。DB Testでは対象不一致と識別子欠落の拒否、同一Result再送後の永続件数1件、stale Executionの拒否、Task Contract本文／Raw Log／Secretを含まない永続projectionを確認した。Acceptance条件と必須Validationを満たしたため受け入れる。

Evidence: `implementation-tasks/summaries/tickets/04-workflow/AWOP-04-06-D2/20260915T090315Z-worker-2-attempt-06.md`; Runtime実差分の`src/control-server/workflow/validation-result-acceptance/`とD2 Unit／Integration Test。
