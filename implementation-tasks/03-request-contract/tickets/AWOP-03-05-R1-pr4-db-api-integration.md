# AWOP-03-05-R1: PR #4 Contract Version／Approval DB・API統合Gate

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[03 RequestとTask Contract](../../../requirements/03-request-contract.md) §6.3、§6.5、[13 Decisions](../../../requirements/13-decisions.md) A-16
- 対応AC：AWOP-03-05 AC-01、不可変Contract Version、Requester-only Approval、20.1共通安全確認
- 親チケット：AWOP-03-05
- 対象Ticket：AWOP-03-05
- 対象PR：#4
- 依存：AWOP-03-01、AWOP-03-04、AWOP-02-07

## Group実行Context

- Canonical Group：`AWOP-03-05`
- Integration target：`main`
- Runtime base SHA：`dd4a3339b317c17567fd62015d300e7a489f6a18`
- Handoff snapshot SHA：`b1bff15`（#3〜#5の既存HandoffをCoordinatorが同一Group Branchへ集約）
- Group Branch：`coordination/control-plane-pr3-pr5-review`
- Group Worktree：CoordinatorがRuntime Root配下に作成する専用Worktree
- Branch owner：Coordinator
- レビュー開始時点のPR Head：`0019f1173baba9605fc26328ae95f7c62badbe60`
- PR Head Branch：`migrate/awop-03-05-contract-approval`
- PR：[#4](https://github.com/awop-work/awop-control-plane/pull/4)

このFollow-upは#4のHandoff実装を基点にする。#4の親Ticketが明記するDB／API Integration Gateを、現行Control Planeのimport、DB環境、通常Approval API経路へ接続して検証する。元PRのHead Branchへの外部Pushは、修正内容と対象をCoordinatorが確認した後に別途判断する。

## 目的

Contract Version StoreとRequester Approvalを専用DB／API経路で検証し、Requester-only、最新pending Version、同時Approval、immutable approved Version、Transaction rollback、private responseの境界を実装とTestで確定する。

## Blocker

- （解消）登録済みのローカル環境ファイルを値を表示せずテストプロセスへ限定注入し、専用DBへ接続できることをCoordinatorが確認した。Worker Hostを再起動せずにCoordinator-owned DB Gateを実行する。

## Coordinator Review

- Coordinator-owned D0/D1 Integrationを専用`awop_test`へ接続して実行した結果、D0は3件成功、D1の専用DB確認は成功した。
- D1の5件は、テスト後処理がappend-onlyの`audit_events`へ`deleteMany`を実行し、DBのappend-only guardに拒否された。これは実装／テスト境界の修正対象であり、外部Blockerではない。
- WorkerはAudit Eventを削除・trigger無効化・Skip追加で回避せず、append-only不変条件を保ったままFixture isolation／rollbackを修正する。修正後、Coordinatorが同じDB Gateを再実行する。
- 次のWorker AttemptはこのFixture修正と局所Validationを担当し、固定Hostの`local-test-db`環境に依存しない。DB Gateの非Skip結果はCoordinatorが修正後Snapshotで取得する。

## レビュー指摘と仕様突合

- PR #4はD0／D1のUnit中心のHandoffで、親Ticketが要求するDB／API Integration Gateが現行Repositoryの専用DBで非Skip実行されていない。
- `requirements/03-request-contract.md` §6.3はApproval前のRequest／ConversationをRequesterだけに非公開とし、§6.5はRequesterだけがApprovalでき、Approval済みVersionを上書きせず、新Versionで再承認することを要求する。
- したがって、Unit Testが成功していても、同時／二重Approval、stale expectedVersion、非Requester、rollback、approved Version update／delete拒否、private responseを実DB／APIで確認するまで受入不可である。

## Write Scope

- `src/control-server/persistence/task-contract-version/index.ts`
- `src/control-server/persistence/task-contract-version/store.ts`
- `src/control-server/persistence/task-contract-approval/index.ts`
- `src/control-server/persistence/task-contract-approval/store.ts`
- `src/control-server/request/request-api.ts`
- `src/app/api/projects/[projectId]/requests/[requestId]/approval/route.ts`
- `tests/integration/awop-03-05-d0-contract-version-store.test.ts`
- `tests/integration/awop-03-05-d1-requester-approval.test.ts`
- `tests/unit/awop-03-05-d1-requester-approval.test.ts`
- `tsconfig.control-plane-tests.json`
- `tsconfig.repository-remaining.json`
- `implementation-tasks/summaries/tickets/03-request-contract/AWOP-03-05-R1/`（CoordinatorがReportからmaterializeするSummary）

実装時に追加Pathが必要な場合は、Workerは実装を広げず、理由を`partial` Reportで返す。Prisma Schema／Migration、他領域のAPI、UI、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。Integration TestをSkip条件の追加で通過させない。

## 対象

- [x] 既存のContract Version／Approval StoreとAPIを現行Control Planeのimport／DB環境へ接続し、専用`awop_test`で非Skip実行する
- [x] Requester-only、latest pending、stale expectedVersion、同時／二重ApprovalをDBの競合込みで検証する
- [x] Approval済みVersionのupdate／delete拒否、未承認からTaskへ進めない不変条件を検証する
- [x] Transaction途中失敗時のrollbackと、Approval前のprivate response／非Requesterへの非存在化をAPI経路で検証する

## 対象外

- Contract／Plan／Task包含検査、Task状態機械、UI、外部通知、Schema／Migrationの新規設計
- Control Plane Repository全体のFull Check（変更後PR CIへ委譲）

## 受け入れ条件

- [x] 専用DBのIntegration TestがSkipされず、Version作成・Approval・API responseを通常経路で検証する
- [x] 非Requester、stale expectedVersion、同時／二重Approvalでは一つだけが成功し、古い入力は副作用なしに拒否される
- [x] Approval済みVersionの変更／削除が拒否され、変更は新Versionと再Approvalへ進む
- [x] Transaction途中失敗でVersion、Approval、Audit等の部分書込みを残さずrollbackする
- [x] Approval前のRequest／Conversationおよびprivate Approval Routeの存在情報が許可されない利用者へ漏れない
- [x] 変更がWrite Scope内で、対象Unit／DB・API Integration、Typecheck、ESLint、`git diff --check`に成功する

## 検証

- [x] Contract Version StoreのDB Integration Test
- [x] Requester Approval APIのDB／API Integration Test
- [x] 非Requester、stale version、同時／二重、approved update／delete、rollback、private responseの否定系
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`

CoordinatorのDB Gateは、登録済みローカル環境ファイルをNodeの`--env-file-if-exists`でテストプロセスへ限定注入して実行する。URL、Password、Credentialは出力・記録しない。

## Evidence

- Coordinator DB Gate：専用schemaのD0／D1 Integration 9件成功、失敗0件、Skip 0件
- Coordinator Unit：Requester Approval 6件成功、失敗0件、Skip 0件
- `tsconfig.repository-remaining.json`／`tsconfig.control-plane-tests.json` Typecheck、対象Integration ESLint、`git diff --check`：成功
- 修正Commit：Control Plane PR #4 のHeadへ `b0904d5` をforceなしでPush済み

## 実装メモ

旧HandoffのTest意図を現行Control PlaneのRepository境界へ移植し、専用DBのMigration／Generated Clientを前提にする。Isolation／unique制約だけに依存せず、結果と副作用を確認する。Test環境が未提供ならTicketをBLOCKEDへ自動変更せず、Coordinatorへ外部前提として報告する。
