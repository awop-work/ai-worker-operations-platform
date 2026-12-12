# AWOP-03-05-R3: PR #4 Contract Version追加とApprovalの直列化

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（Concurrency／Transaction境界）
- 対応要件：[03 RequestとTask Contract](../../../requirements/03-request-contract.md) §6.2、§6.5
- 対応ADR：[ADR 0002](../../../decisions/0002-database-table-definitions.md) §Scope、Version、Request／Contract、Concurrency
- 対応AC：AWOP-03-05の最新承認待ちVersion、同時更新拒否、Approval／Request／Audit原子性
- 親チケット：AWOP-03-05
- 先行Follow-up：AWOP-03-05-R1、AWOP-03-05-R2（ともにDONE）
- 対象PR：#4
- 依存：AWOP-03-05-R1、AWOP-03-05-R2

## PR実行Context

- Runtime Repository：`control-plane`
- Integration target：`main`
- Runtime base SHA：`dd4a3339b317c17567fd62015d300e7a489f6a18`
- 対象PR Head：`c316cef15dcc749cd6cfcedda09e8ad56aecf452`
- PR Head Branch：`migrate/awop-03-05-contract-approval`
- PR：[ #4](https://github.com/awop-work/awop-control-plane/pull/4)

このFollow-upは、PR #4の最新Headで判明したContract Version追加とRequester Approvalの競合だけを扱う。R1／R2のDB／API Integrationと必須CI Gateは維持し、PR #3／#5のFollow-up、仕様Repositoryの製品実装、PRのMergeは扱わない。元PRのsource branchへ反映する前に、Coordinatorが差分、受入条件、PR CIを再確認する。

## レビュー指摘の判定

### High：required-fix

レビューでは、`TaskContractVersionStore.persistAppend()`がProject rowを`SELECT ... FOR UPDATE`でlockする一方、`TaskContractApprovalStore.approve()`はRequestとlatest pending Versionを読んだ後にApprovalを作成しており、同じlockをlatest判定前に取得していないと指摘された。

次の順序が現行実装で成立する。

1. V1が最新の承認待ちVersionとして存在する。
2. Approval transaction AがV1をlatestとして読む。
3. Version append transaction BがV2を追加してcommitする。
4. AがV1のApproval、Request `APPROVED`、Auditをcommitする。

この結果、V2が存在するのにV1が有効化される。これは次の正本に反する。

- `requirements/03-request-contract.md` §6.5はRequesterが最新の承認待ちVersionを承認し、承認済みVersionを上書きせず新Versionで再承認することを要求する。
- 同要件§6.2は同時更新時に古い状態を基準にした更新を拒否し、最新状態で判定し直すことを要求する。
- AWOP-03-05とD1は「最新の承認待ちVersion」「同時承認で一件」「ApprovalとRequest APPROVED遷移の原子性」を受入条件にする。
- ADR 0002は不変Versionの追記、期待Version付きの状態変更、Concurrencyの否定Testを要求する。

したがって、CIがgreenであっても、この競合は仕様上のHigh required-fixである。

## 目的

Contract Version appendとApprovalのlatest判定を同一のProject／Contract Root serialization primitiveへ参加させる。Approvalがlatest pending Versionを確認してからcommitするまで、Version追加が同じ境界を越えてV2を確定できないようにし、どちらが先に直列化されたかに応じて一貫した結果を返す。

## Write Scope

- `src/control-server/persistence/task-contract-version/store.ts`
- `src/control-server/persistence/task-contract-approval/store.ts`
- `tests/unit/awop-03-05-d0-contract-version-store.test.ts`
- `tests/unit/awop-03-05-d1-requester-approval.test.ts`
- `tests/integration/awop-03-05-d0-contract-version-store.test.ts`
- `tests/integration/awop-03-05-d1-requester-approval.test.ts`
- `implementation-tasks/summaries/tickets/03-request-contract/AWOP-03-05-R3/`（CoordinatorがReportからmaterializeするSummary）

既存のProject row／同等の承認対象Root lockを共有するために新しい共有Moduleが必要な場合は、Workerは理由をReportで返し、CoordinatorのScope確認を受ける。Prisma Schema／Migration、API Route、Workflow、他Repository、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。汎用Lock／Queue基盤を追加せず、既存Transaction境界を使う。

## 対象

- [x] Approval transactionがlatest pending Versionを読む前に、Version appendと同じProject／Contract Root serialization primitiveを取得する
- [x] lock取得後のlatest判定、Approval作成、Request `APPROVED`遷移、Audit appendを同一Transactionで維持する
- [x] V1 latest→Approval開始とV2 appendの競合を意図的に発生させ、V2が先に確定した場合はV1を承認せず、副作用なしに拒否する
- [x] Approvalが先に直列化された場合はV1だけを原子的に承認し、その後のV2追加を新しいpending Versionとして一貫して扱う
- [x] 既存のRequester-only、stale expectedVersion、double／concurrent approval、immutable Version、rollback、private responseの境界を壊さない

## 対象外

- Contract Version／ApprovalのSchema／Migration設計変更
- Request APIの公開契約、Requester認可、Audit storeの別設計
- WorkflowのTask／Execution、Human Gate、Runner、UI、PRのMerge

## 受け入れ条件

- [x] Version appendとApprovalのlatest判定が同一の明示的serialization primitiveで直列化され、Approval開始後のV2確定をlatest判定の外側に通さない
- [x] V2がApprovalより先にcommitした場合、V1のApproval、Request状態／Version、Auditの部分副作用を残さず拒否する
- [x] Approvalが先にcommitした場合、V1のApproval、Request `APPROVED`、Auditが一つのTransactionで確定し、後続V2は新pending Versionになる
- [x] 同時／二重Approvalでは有効なApprovalが一件だけで、異なるVersion／Digest／stale expectedVersionは副作用なしに拒否される
- [x] Approval済みVersionは更新／削除されず、再承認は新Versionへ進み、Conversationを複製しない
- [x] 対象Unit／DB・API Integration、Typecheck、ESLint、`git diff --check`が成功し、変更はWrite Scope内である

## 検証

- [x] Project／Contract Root lockの取得順と、Version append／Approval双方が同じprimitiveを使うことをUnitで確認する
- [x] 専用`awop_test`でV1／V2 append・Approvalの競合を再現し、両方の直列化順序、拒否理由、Approval／Request／Auditの副作用を確認する
- [x] 既存D0／D1のRequester-only、stale、同時Approval、immutable、rollback、private responseを非Skipで再実行する
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`
- [x] 対象PR HeadのPR CIで通常checkとD0／D1専用DB Gateを確認する

## Evidence

- 判定：High required-fix。PR #4 Head `87f1aaa`の最新レビュー、`requirements/03-request-contract.md` §6.2／§6.5、AWOP-03-05／D0／D1、ADR 0002を照合した。
- 修正：Version appendとApprovalが共有するProject row `FOR UPDATE`をApprovalのlatest pending読取前にも取得するようにし、Unitで`request-read → project-lock → latest-pending-read`の順序を固定した。実DB Integrationへ、Approval先行時にV2 appendがlock待ちになり、Approval後にV2が新pending Versionになる回帰を追加した。既存のV2先行／stale拒否、同時Approval、rollback、immutable、private response回帰は維持した。
- 検証：Workerの`db:generate`、`db:validate`、対象Typecheck、対象ESLint、D0／D1 Unit 12件、`git diff --check`が成功。ローカル専用DBなしではIntegrationがskipされたが、修正後PR CI run `34532029094`（Head `c316cef`）で通常checkとD0／D1専用PostgreSQL Gateがsuccessし、Gateのzero-skip／zero-todo条件を通過した。
- Push：Commit `c316cef`をPR #4の元ブランチへforceなしでPushした。
