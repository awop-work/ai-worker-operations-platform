# AWOP-03-05-R2: PR #4 必須DB／API Integration Gate

- 状態：BLOCKED
- 優先度：P0
- 見積もり：1人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（CI）
- 対応要件：[03 RequestとTask Contract](../../../requirements/03-request-contract.md) §6.3、§6.5、[13 Decisions](../../../requirements/13-decisions.md) A-16
- 対応AC：AWOP-03-05 AC-01、Requester-only Approval、不可変Version、20.1共通安全確認
- 親チケット：AWOP-03-05
- 先行Follow-up：AWOP-03-05-R1（DONE）
- 対象PR：#4
- 依存：AWOP-03-05-R1、PR #4の現行D0／D1 Integration Test

## PR実行Context

- Runtime Repository：`control-plane`
- Integration target：`main`
- Runtime base SHA：`dd4a3339b317c17567fd62015d300e7a489f6a18`
- 対象PR Head：`b0904d52352c0a6d43b75603b60cf5a5cf477bc0`
- PR Head Branch：`migrate/awop-03-05-contract-approval`
- PR：[ #4](https://github.com/awop-work/awop-control-plane/pull/4)
- 最新CI：Control Plane CI run `34471511490` は成功しているが、D0／D1のDB／API Testは全件Skip

このFollow-upは、AWOP-03-05-R1で追加したD0／D1 Integration Testを、PR必須CIの実DB／API Gateとして実行可能にする。元PRのsource branchへ反映する前に、Coordinatorが差分、PR Head、CI設定を再確認する。

## レビュー指摘と仕様突合

- PR #4の最新レビューは、`.github/workflows/ci.yml`にPostgreSQL Service、専用`awop_test`、`RUN_DATABASE_INTEGRATION=1`、安全な`TEST_DATABASE_URL`がなく、D0／D1 Integration Testが緑のまま全件Skipされると指摘した。
- `requirements/03-request-contract.md` §6.3は未承認Requestの非公開を、§6.5はRequester-only Approval、不可変Version、新Versionでの再承認を要求する。親Ticket AWOP-03-05 AC-01はこれらをDB／API経路で受入する。
- したがって、Unit Testだけが成功し、DB／API Gateを未実行のままPRを通過させる状態は、親Ticketの受入条件および既存R1の目的に反する必須修正である。

## 目的

PRの必須`npm run check`でD0／D1 Integration TestをSkipさせず、専用loopback PostgreSQLへ接続して失敗を可視化する。CI設定が欠落または変更された場合は、静かなSkipではなくPreflightまたはTest設定の失敗として検出する。

## Write Scope

- `.github/workflows/ci.yml`
- `tests/integration/awop-03-05-d0-contract-version-store.test.ts`（CI fail-closedに必要な最小修正がある場合だけ）
- `tests/integration/awop-03-05-d1-requester-approval.test.ts`（CI fail-closedに必要な最小修正がある場合だけ）
- `implementation-tasks/summaries/AWOP-03-05-R2/`（CoordinatorがReportからmaterializeするSummary）

WorkflowにはTest専用の非本番接続値だけを設定し、Repository Secretや実環境Credentialを追加しない。Prisma Schema／Migration、Contract Version／Approvalの実装、API、UI、他のWorkflow、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。Integration Testを単にSkip条件の追加で通過させない。

## 対象

- [ ] CI JobがPostgreSQL Serviceを起動し、専用`awop_test` DBをhealth check後に使用する
- [ ] `RUN_DATABASE_INTEGRATION=1`とloopback限定の`TEST_DATABASE_URL`を、既存Testが読む形で設定する
- [ ] 必須設定の欠落時に、D0／D1が緑のSkipではなくCI失敗になる
- [ ] D0／D1の既存Test意図（private response、Requester-only、stale／同時Approval、immutable Version、rollback）を変更しない

## 対象外

- Contract Version／Approval Store、Request API、Prisma Schema／Migrationの変更
- 新しいテストシナリオ、外部DB、Production Credential、Release／Staging環境
- Control Plane Repository全体のFull Check以外の回避実装

## 受け入れ条件

- [ ] `.github/workflows/ci.yml`に、認証付きの専用PostgreSQL Serviceと`awop_test`接続が定義される
- [ ] 必須CI環境変数が設定され、D0／D1のIntegration Testが非Skipで通常の`npm run check`から実行される
- [ ] PostgreSQL Service、環境変数、Preflightのいずれかが欠落・不正な場合、CIが明示的に失敗し、Skipで成功しない
- [ ] 実装／Testの変更はWrite Scope内で、R1のDB／API不変条件と矛盾しない
- [ ] Workflow／Testの局所Validationと`git diff --check`に成功し、修正CommitをPR #4のsource branchへforceなしでPushできる

## 検証

- [ ] Workflowの構文・Service／env／Preflight設定の局所検証
- [ ] D0／D1 Integration Testの実行経路とSkip 0件を確認できるValidation Evidence
- [ ] 必要な対象Test／Typecheck／Lint
- [ ] `git diff --check`
- [ ] Repository全体の`npm run check`とPR CIは、修正後PR HeadのIntegration Gateで確認する

## Evidence

- PR #4最新レビュー：D0／D1 Integration TestがCIで全件Skipされ、必須DB／API Gateが成立していない。
- 既存R1：専用`awop_test`でD0／D1をCoordinator-owned Gateとして非Skip実行済み。今回の修正対象は、同じ安全なTestをPR CIへ接続するWorkflow境界に限定する。
- Worker-2 attempt-02：Workflow YAML、fail-closed Preflight、Write Scope検証、`git diff --check`が成功し、変更は`.github/workflows/ci.yml`だけだった。Summaryは[20260910T172617Z-worker-2-attempt-02](../../summaries/AWOP-03-05-R2/20260910T172617Z-worker-2-attempt-02.md)に記録した。
- Coordinator確認：PR #4のsource branch用修正Commit `696b15d`を作成し、差分と`git diff --check`を確認した。GitHub remoteはWorkflow変更のPushに必要な`workflow` scope不足で拒否したため、PR Headは`b0904d5`のままで、修正後PR CI／D0・D1非SkipEvidenceを取得できない。GitHub認証の再承認が外部権限前提となるため、Ticketを`BLOCKED`とした。
