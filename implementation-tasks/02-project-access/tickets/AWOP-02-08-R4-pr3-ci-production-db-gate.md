# AWOP-02-08-R4: PR #3 production DB／API Integration必須CI Gate

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（CI／Integration Gate）
- 対応要件：[02 Project、認証、権限](../../../requirements/02-project-access.md) §4.5、[12 Acceptance Scenarios](../../../requirements/12-acceptance-scenarios.md) §20.1
- 対応ADR：[ADR 0002](../../../decisions/0002-database-table-definitions.md)、[ADR 0004](../../../decisions/0004-correlation-transport-contract.md)
- 対応AC：AWOP-02-08のAPI／Event Integration Test、20.1共通安全確認
- 親チケット：AWOP-02-08
- 先行Follow-up：AWOP-02-08-R1、AWOP-02-08-R2（ともにDONE）
- 対象PR：#3
- 依存：AWOP-02-08-R1、AWOP-02-08-R2

## PR実行Context

- Runtime Repository：`control-plane`
- Integration target：`main`
- Runtime base SHA：`dd4a3339b317c17567fd62015d300e7a489f6a18`
- 対象PR Head：`d02eb60765496e46d77a690762c47c0b00195144`
- PR Head Branch：`migrate/awop-02-08-project-access`
- PR：[ #3](https://github.com/awop-work/awop-control-plane/pull/3)

このFollow-upは、R1で追加されたproduction composition DB／API Integration Testが、必要な専用PostgreSQL環境なしの`npm run check`ではSkipされてもgreenになる問題だけを扱う。Project Accessの認可、Transaction、WAITING連携の製品挙動は変更しない。HighのController境界修正はAWOP-02-08-R3で別管理し、Write Scopeを重複させない。

## レビュー指摘の判定

### Medium：required-fix

`tests/integration/awop-02-08-project-access-production.test.ts`は`RUN_DATABASE_INTEGRATION=1`と専用loopback `TEST_DATABASE_URL`が揃ったときだけ実行される。一方、PR #3の現行CIはPostgreSQL serviceとこれらの環境変数を設定せず、通常の`npm run check`だけを実行している。そのためCIが成功しても、production compositionのDB／API経路がSkipされていないことを保証できない。

AWOP-02-08のAPI／Event Integration受入条件と、`requirements/02-project-access.md` §4.5の対象Project限定失効・安全側WAITING・他Project不変をmerge gateで確認する必要があるため、レビュー指摘は仕様に照らして有効なrequired-fixである。

## 目的

PR #3のrequired CIに専用loopback PostgreSQLと`awop_test`を用意し、migration後にproduction composition Integration Testを明示的に起動する。TestのSkip／Todoを成功として扱わず、rollback、対象ProjectのBinding失効、他Projectの保持、WAITINGのReplay／Conflict回帰がmerge gateとして実行されたことを機械的に確認する。

## Write Scope

- `.github/workflows/ci.yml`
- `tsconfig.control-plane-tests.json`（production Integration TestのCompile／検出に必要な最小変更だけ）
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-08-R4/`（CoordinatorがReportからmaterializeするSummary）

Test内容やProduction Sourceの変更が必要になった場合は、このTicketのScopeへ勝手に追加せず、R3または別の正式Ticketへ返す。`src/`、`tests/`、Prisma Schema／Migration、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。

## 対象

- [x] CI jobに専用PostgreSQL serviceを定義し、専用データベースとloopback接続を使う
- [x] Integration Gateで`RUN_DATABASE_INTEGRATION=1`と専用loopback `TEST_DATABASE_URL`を明示し、URL／DB名／host／schemaのfail-closed preflightを行う
- [x] migrationをIntegration Testより前に適用し、production Integration TestのCompiled Pathを存在確認して明示起動する
- [x] 通常の`npm run check`と専用DB Gateを分離し、通常checkでは広いDB Integrationを有効化しない
- [x] TAPその他の機械的集計で、tests／pass、fail、cancelled、skipped、todoを検証し、Skip／Todoを成功扱いしない

## 対象外

- `PrismaProjectTaskWaitingEventPort`、Run Controller、Command Outbox、認可／永続化ロジックの変更
- R3で扱うTask／Execution／Runner停止境界とIntegration Fixtureの意味変更
- 外部DB、Production Credential、PRのMerge、他RepositoryのCI

## 受け入れ条件

- [x] PR #3のCIが専用loopback `awop_test` PostgreSQLを起動し、必要なmigrationを適用する
- [x] `RUN_DATABASE_INTEGRATION=1`と専用`TEST_DATABASE_URL`をGateの実行環境へ注入し、preflightが欠落・誤ったhost／DB／schemaをfail-closedで拒否する
- [x] `tests/integration/awop-02-08-project-access-production.test.ts`をCompiled Artifactから明示的に実行し、production composition経路が非Skipで完了する
- [x] Gateの集計で`pass = tests`、`fail = 0`、`cancelled = 0`、`skipped = 0`、`todo = 0`を確認する
- [x] rollback、対象ProjectだけのRunner／Repository Binding失効、他Project保持、WAITINGのReplay／Conflict回帰が、専用Integration／既存UnitのRequired Gateとして実行される
- [x] 通常`npm run check`も同じPR Snapshotで成功し、既存のWeb Build／Typecheck／Lint／Unitを壊さない
- [x] 変更がWrite Scope内で、`git diff --check`に成功する

## 検証

- [x] CI YAML／Scriptの静的確認とCompiled Test Pathの存在確認
- [x] 専用PostgreSQL、migration、production Integration Testの非Skip実行
- [x] TAP集計のzero-skip／zero-todo確認
- [x] `git diff --check`
- [x] 対象PR HeadのPR CIで通常checkと専用DB Gateの両方を確認する

## Evidence

- 判定：Medium required-fix。PR #3 Head `bd5a1432`のレビュー本文、production Integrationの環境Gate、現行CIの`npm run check`のみの構成、AWOP-02-08のIntegration受入条件を照合した。
- 修正：`.github/workflows/ci.yml` と `tsconfig.control-plane-tests.json` に専用PostgreSQL／fail-closed preflight／migration／通常check分離／production Compiled Gate／TAP zero-skip・zero-todo検証を追加し、Commit `d02eb60`をPR #3の元ブランチへforceなしでPushした。
- PR CI Evidence：run `34531245072`（Head `d02eb607`）で、DB service初期化、preflight、migration、通常check、`Run mandatory AWOP-02-08 production database integration gate`がすべてsuccess。GateスクリプトがCompiled PathとTAPの非Skip／zero-todo条件を検証して完了した。
- 依存：R1／R2はDONE。R4のWrite ScopeはR3の製品挙動修正と重複せず、R3は別途先行条件待ちで管理する。
