# AWOP-10-29-C0: Control Plane Testの最小保証集合整理

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 親チケット：AWOP-10-29
- 対応要件：既存要件・ACの保証を維持するTest整理（新規要件なし）
- 対応AC：なし（既存Product Testの最小集合化）
- 依存：AWOP-10-19、AWOP-10-20、AWOP-10-21、AWOP-10-23、AWOP-10-24、AWOP-10-26、AWOP-10-28-C1
- Execution Repository：`awop-control-plane`

## 目的

Control PlaneのUnit／Integration Testを全件照合し、機能保証に必要な最小集合を残す。認証・認可、Project／Repository境界、Request／Task Contract、状態遷移、Persistence、Concurrency／Idempotency、Artifact／Audit、Migration／DB、Recoveryの固有保証は保持し、同一保証の重複またはTest基盤・実装詳細だけを検討対象とする。

## Write Scope

- `tests/`
- `package.json`
- `tsconfig.control-plane-tests.json`
- `tsconfig.import-alias-tool.json`
- `tsconfig.json`
- `tsconfig.repository-maintenance.json`
- `tsconfig.repository-remaining.json`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-29-C0/`

## 対象

- [x] `tests/`の全Testを要件／AC、公開Contract、Security、Persistence、Integration境界に分類する
- [x] 完全に代替される重複Case、製品挙動を観測しないFixture／harness専用Case、実装詳細だけのCaseだけを削除する
- [x] 状態機械Harness、DB並行性、Schema／Migration、認証・認可、否定系、Recovery／Cleanupの固有保証は代替根拠なしに削除しない
- [x] AWOP-10-28-C1で削除済みのimport alias専用Testを再導入せず、既存のalias build入口を維持する
- [x] 削除に伴うscript／tsconfigの直接参照だけを更新し、Summaryに全件分類と削除理由を記録する

## 対象外

- `src/`、`prisma/`、公開API、Product Source、requirements、正式Ticket
- `awop-protocol`、`awop-runner`、`awop-web`、中央仕様Repository
- Assertion弱体化、Skip追加、Test追加、DB／Credential／外部接続の実環境操作
- AWOP-10-28-C1で受入済みの既存差分を上書き・削除すること

## 受け入れ条件

- [x] 全Testの保持・削除・未確認分類と削除EvidenceがSummaryにある
- [x] Product要件／AC、Security、否定系、Concurrency／Recovery／Persistence／Migrationの固有保証を欠落させていない
- [x] 削除後のTest discovery、script、tsconfig、Fixture cleanupが壊れていない（aggregate実行では今回の差分外の既存Failure 8件を確認）
- [x] AWOP-10-28-C1のalias実装／buildと受入済み差分が維持されている
- [x] C0のWrite Scope外に変更がなく、新規Testが追加されていない
- [x] 対象typecheck／build／Test入口、参照検索、Lint、`git diff --check`を確認した（aggregateの既存Failure 8件と、削除差分外のPersistence既存Failure 2件は別所有の追跡事項）

## 検証

- [x] Test登録数・Path・要件／AC対応の削除前後比較（198ファイル→197ファイル、1141登録→1138登録）
- [x] `npm run build:repository`（Coordinator再実行成功）
- [x] `npm run typecheck`（Coordinator再実行成功）
- [x] `npm run test`または既存の対象Test入口（aggregateは721 passed、8件の差分外既存Failure、131 skipped。専用DBのMap 4/4、Invite 3/3は成功し、Persistenceの2件は削除差分外の既存Failureとして単体再現）
- [x] 削除Path／Test名／scriptの稼働中参照検索
- [x] `npm run lint`（既存warning 1件）
- [x] `git diff --check`

## Coordinator実行記録

- Group：AWOP-10-29
- Integration target：`main`
- Group Branch：`coordination/awop-implementation-maintainability-20260914`
- 所有者：Coordinator
- Worktree：Group Branchの`awop-control-plane` Runtime worktree

## Coordinator受入Evidence

- Worker-2のpartial Report（attempt-01／02）を回収し、実差分はC0の3 Test削除とinvite harnessの不要な失敗注入処理、およびAWOP-10-28-C1で受入済みのalias差分だけであることを確認した。削除は重複するdatabase error normalization 2 Caseと、Unitで同一保証を持つinvite delivery-record failure 1 Caseに限定され、Product Source、Schema／Migration、状態機械Harness、Security／Persistence／Concurrency保証は変更していない。
- `npm run build:repository`、`npm run typecheck`、対象invite Test（15件／3件）、lint、参照検索、`git diff --check`は成功した。標準`npm test`はworktree内のJiti不在で停止し、rootのJitiを明示した同等compiled runnerも既存`@awop/protocol/common`のdirectory import解決不備で完走しなかった。専用DB Integration gateも未実行であり、完了条件として残す。
- attempt-07／08のpartial Reportを回収した。差分は同じ6 Pathに限定され、Test inventory、直接emit build、lint、削除参照監査、`git diff --check`は成功したが、共有依存のPrisma generate、Protocol packageのdirectory import解決、専用DBゲートが未完了である。Coordinatorはローカル専用`awop_test`の稼働とRuntime `.env`のDB識別子を確認したため、次回は値をReportへ記録せず、Runtimeの`.env`を明示的に読み込む実行と、package exportsを持つcompiled Protocol package layoutでaggregate typecheck／test／DB gateを再確認する。
- attempt-09を回収した。`XDG_CACHE_HOME`を一時領域へ切り替えた`typecheck`／`build:repository`、変更対象invite Test 3件、Test inventory、削除参照監査、lint、`git diff --check`は成功した。`npm test`は721件pass、131件skip、既存の日付依存Worker fixture 8件failであり、専用PostgreSQLゲートは未実行だった。次回はRuntime `.env`を明示的に読み込み、専用`awop_test`に対するDBゲートを実行し、aggregate Testは既存fixtureの想定時刻を使ったcompiled入口で結果を記録する。
- attempt-10を回収した。`db:validate`、5 targetのdirect typecheck、target emit／alias rewrite、対象invite／invite lifecycle／claim-reservation Unit、lint、inventory／Scope監査、`git diff --check`は確認できたが、aggregate Testは既存依存／Protocol layout不備、`npm run typecheck`は共有Prisma生成clientのEPERM、専用DBゲートは未実行だった。Worker Hostの環境変数に`TEST_DATABASE_URL`がなく、実行ワークツリーにも`.env`がないため、Coordinatorが保持するCredentialをWorkerへ渡さずに解消できない外部実行前提待ちとして扱う。
- attempt-11を回収した。`local-test-db`の環境プロファイルが利用不可または安全性を確認できないため、Codex exec開始前に終了し、変更・検証は発生しなかった。これは実行試行の結果であり、Ticketは`IN_PROGRESS`を維持する。
- attempt-12を回収した。追加変更はなく、alias toolのdirect typecheck／emit／rewrite、削除Pathの参照・Scope監査、Test inventory、Lint、`git diff --check`を確認した。`npm ci`は既存npm cacheの権限エラーと外部registry／Git取得不可で完了せず、集約typecheck／Testと専用PostgreSQL gateは未実行のままである。これは実行環境の試行結果であり、Ticketは`IN_PROGRESS`を維持する。
- Coordinator補足検証として、専用`awop_test`を安全にResetし、同じSnapshotでMap Migration 4件とInvite Adapter 3件を`RUN_DATABASE_INTEGRATION=1`で実行し、7/7 passed、0 failed、0 skippedを確認した。Persistence Testは単体でも5件中3件が成功し、2件は今回の削除差分が触れていない既存Caseで再現した（差分は末尾の重複Normalization Case削除だけで、当該Case本文は不変）。この既存Failureは別所有の回帰として記録し、C0の削除結果と混同しない。
- attempt-13／14のReportを回収した。追加変更はなく、6 Pathの差分、Test inventory（197 files／1138 registrations）、削除参照、Write Scope、`npm run db:validate`、`npm run typecheck`、`npm run build:repository`、Lint、`git diff --check`を再確認した。aggregate Testは721 passed、8 failed、131 skippedで、8 Failureは今回の差分外の既存AWOP-04-05日付依存Worker fixtureである。
- Coordinator最終確認として、同一Snapshotの専用`awop_test`でMap Migration 4/4、Invite Adapter 3/3を成功させた。Persistence 5件は3件成功、2件Failureだったが、Reset後の単体実行でも同じ2件を再現し、今回削除した末尾Case以外の既存Caseであることを差分と実行結果の両方で確認した。したがってC0の削除対象に由来するFailureは確認されず、既存Failure 10件は各所有範囲の追跡事項として残す。
