# AWOP-02-09-R1: PR #15 Canonical Identity移行・登録Audit・CI修正

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（Migration／Audit／CI Gate）
- 対応要件：`requirements/02-project-access.md` §4.1・§4.5、`requirements/10-deployment-and-quality.md` §18.1・§18.2、`requirements/13-decisions.md` A-25
- 対応AC：AWOP-02-09のAC-23、20.1共通安全確認
- 親チケット：AWOP-02-09
- 対象Ticket：AWOP-02-09
- 対象PR：[Control Plane #15](https://github.com/awop-work/awop-control-plane/pull/15)
- 対象Head Branch：`codex/awop-02-09-parent-pr`
- 依存：AWOP-02-09、AWOP-02-02、AWOP-02-07
- 所有Repository：`awop-control-plane`

## 修正判断

PR #15のService-wide Repository Ownership機能は要件上必要であり、削除対象ではない。レビューで、既存の旧形式Identityが新Canonical Identityへ移行されずAlias経由の二重所有を許すこと、Project作成時のRepository登録が`REPOSITORY_REGISTERED` Auditを迂回すること、新規Unit／専用DB Integrationが通常CIの必須Gateへ接続されていないことが確認された。Canonical IdentityのService-wide一意性、同一TransactionのAudit、Migration後の回帰は親TicketのACに明記されるため必須修正とする。

完了済みAWOP-02-09のScopeを黙って書き換えず、既存データ移行・Project作成Composition・CI接続を正式Follow-upへ分離する。既存Migrationは書き換えず、必要なForward Migrationで安全に扱う。

## 目的

既存Repository行をCanonical Identityへ安全に移行してService-wide Ownership制約をupgrade後も維持し、Project作成時のRepository登録をOwnership Auditと同一Transactionへ接続し、PR #15の回帰Testを必須CIへ接続する。

## レビュー指摘と仕様突合

- 既存ACTIVE行の`github.com/Owner/Repo.git`を残したまま`owner/repo`のUnique Indexを追加すると、別Projectへの二重登録が成立する。正規化後の既存衝突は秘密を漏らさずfail-closedにする必要がある。
- `ProjectRepository.create({ repository })`はRepositoryを直接保存するが、Ownership Repositoryの`REPOSITORY_REGISTERED` Auditを同じTransactionでappendしない。Audit失敗時のProject／Membership／Repository rollbackも未接続である。
- 新規Unit 6件はcompiled test収集外、専用DB Integration 3件はskip可能で、通常CIが回帰を保証しない。

## Write Scope

- `prisma/migrations/00000000000033_awop_02_09_canonical_identity_backfill/`（既存Migrationを変更せず、新規Forward Migration一件だけ）
- `prisma/schema.prisma`（RepositoryのCanonical unique宣言をMigrationの正本と一致させる最小変更だけ）
- `src/control-server/persistence/repository-ownership/`
- `src/control-server/persistence/project-repository.ts`
- `src/control-server/audit/`
- `tests/unit/control-server/repository-ownership/`
- `tests/integration/awop-02-09-repository-ownership/`
- `tests/integration/awop-02-02-persistence-contract.test.ts`（Migration／active ownership assertionの最小更新だけ）
- `tsconfig.control-plane-tests.json`
- `.github/workflows/ci.yml`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-09-R1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

既存Migrationの書換え、Web／Runner、外部Git、UI、他領域のAPI、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。正規化後の衝突を黙って削除・上書き・任意Projectへ移動しない。秘密、Project越境情報、Raw DataをAudit／Test／Summaryへ保存しない。追加Pathが必要な場合は実装を広げず、理由を`partial` Reportへ返す。

## 対象

- [x] 旧形式のACTIVE Repository IdentityをCanonicalizerと同じ規則で正規化してから一意制約を有効化し、正規化後の衝突をMigration内で安全に検出・停止する
- [x] upgrade後に旧SSH／HTTPS／`.git` aliasから別Projectへ登録できない回帰と、無効化履歴を保持した再登録を専用DBで確認する
- [x] Project作成と同時のRepository登録がOwnership Repositoryの登録Auditを同じTransactionへappendし、Audit失敗時にProject／Membership／Map／Repositoryをrollbackする
- [x] 新規Unit／DB Integrationを通常のcompiled test収集と、専用PostgreSQLのrequired CI Gateへ接続する

## 受け入れ条件

- [x] 既存データを正規化したCanonical IdentityがService-wide ACTIVE Unique制約へ正しく収まり、衝突時に既存行を破壊せずMigrationをfail-closedに停止する
- [x] Prisma schemaがMigrationで削除したProject-scoped Identity uniqueを再宣言せず、Project／Repository複合識別子とService-wide ACTIVE partial uniqueの正本が一致する。Schema／Migration drift検査を必須CIで実行する
- [x] upgrade後のAlias登録が別Projectへ二重所有を作らず、拒否応答・Auditが他ProjectのID／名前／Member／Taskを開示しない
- [x] Project作成時のRepository登録・`REPOSITORY_REGISTERED` Audit・rollbackが同一Transaction境界で成立する
- [x] Unitがcompiled Testへ収集され、専用DB Integrationがskip／0件なら失敗するrequired CIで非Skip実行される
- [x] 変更後HeadでMigration／DB Integration、Typecheck、ESLint、`git diff --check`とPR CIが成功する

## 検証

- [x] 旧形式IdentityのMigration upgrade／正規化後衝突／Alias登録 Database Integration Test
- [x] Project作成Repository登録Auditの成功・Audit失敗rollback Database Integration Test
- [x] Ownership Unit Test（compiled収集確認を含む）
- [x] 専用`awop_test`の非Skip required CI Gate（0件／skip失敗）
- [x] `npm run db:validate`、変更対象Typecheck、ESLint
- [x] `git diff --check`
- [x] PR #15の最新Head／CI（Coordinator確認）

## Coordinator統合操作

Workerの変更を元の#15 Head Branchへ反映し、Migrationのupgrade／rollback安全性、base／差分／CIを確認する。MergeはこのFollow-upの受入範囲に含めない。

## Coordinator受入（2026-09-15）

Attempt 12の局所Validationに加え、PR #15がMerge済みで、最終Head `c4f6f36551596a95c0e69a69e0454f0ffabeb2a9`のControl Plane CI Run [34793971279](https://github.com/awop-work/awop-control-plane/actions/runs/34793971279)が成功したことを確認した。Migration適用、Schema／Migration ownership contract、必須AWOP-02-09-R1 PostgreSQL Integration gate、Typecheck、ESLintを含む全Jobが成功している。専用DB gateは`RUN_DATABASE_INTEGRATION=1`で実行され、Test 0件またはskipがあれば失敗するWorkflow条件も確認した。

Worker Summary記録の`npm run db:validate`、`npm run db:generate`、compiled Unit／contract Testsと`git diff --check`も確認した。R1のWrite Scope、全対象項目、受け入れ条件および検証項目を確認済みとして本Ticketを受け入れた。
