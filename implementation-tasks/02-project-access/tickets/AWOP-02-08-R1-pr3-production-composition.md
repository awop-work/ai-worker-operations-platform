# AWOP-02-08-R1: PR #3 Project Access本番Compositionと原子的失効

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[02 Project、認証、権限](../../../requirements/02-project-access.md) §4.5、[13 Decisions](../../../requirements/13-decisions.md) §22
- 対応AC：AWOP-02-08のProject退出／Role・Permission変更連携、20.1共通安全確認
- 親チケット：AWOP-02-08
- 対象Ticket：AWOP-02-08
- 対象PR：#3
- 依存：AWOP-02-07、IP-13 Action Matrix

## Group実行Context

- Canonical Group：`AWOP-02-08`
- Integration target：`main`
- Runtime base SHA：`dd4a3339b317c17567fd62015d300e7a489f6a18`
- Handoff snapshot SHA：`b1bff15`（#3〜#5の既存HandoffをCoordinatorが同一Group Branchへ集約）
- Group Branch：`coordination/control-plane-pr3-pr5-review`
- Group Worktree：CoordinatorがRuntime Root配下に作成する専用Worktree
- Branch owner：Coordinator
- レビュー開始時点のPR Head：`213e275e9b38475d75daa1d7b41c7f2ee798e491`
- PR Head Branch：`migrate/awop-02-08-project-access`
- PR：[#3](https://github.com/awop-work/awop-control-plane/pull/3)

このFollow-upは#3のHandoff実装を基点にする。#4／#5のFollow-upとは同一のCoordinator管理Group Branchを使うが、各TicketのWrite Scopeは重複させない。元PRのHead Branchへの外部Pushは、修正内容と対象をCoordinatorが確認した後に別途判断する。

## 目的

通常のControl Server本番CompositionからProject Accessの失効Portを外せない状態にし、Membership変更、対象ProjectのBrowser／Runner失効、active TaskのWAITING遷移、Auditを同一の安全なMutation経路で成立させる。

## Coordinator Review

- Coordinator-owned DB/API Gateを登録済み環境から実行し、専用schemaのProject退出／Role変更／Permission変更、WAITING遷移、Audit、rollback、Last Admin、duplicate／replay、他Project不変を確認した。結果は1件成功、失敗0件、Skip 0件。
- duplicate Leaveの応答は、退出後にactive Membershipがないため403 `ROLE_PERMISSION_ACCESS_DENIED`となることを確認した。これは`requirements/02-project-access.md` §4.5および`requirements/12-acceptance-scenarios.md` §20.1の、非参加Projectの存在情報を返さない境界に適合する。
- attempt-06のWorker outcomeは、Worker Host側のDB接続未完了による`partial`だったが、Coordinatorが同じ修正SnapshotへDB/API Gateを再実行して成功を確認した。attempt-07はlocal-test-dbのWorker環境プロファイル停止、attempt-08は環境依存なしで完了した。製品コード、Schema、Migrationの追加変更はない。

## レビュー指摘と仕様突合

- PR #3では`MembershipRepository`と`RolePermissionMutation`の`projectAccessMutationPort`がoptionalで、Port未接続の通常構築がMembership／Role／Permissionをcommitできる。
- `requirements/02-project-access.md` §4.5は、Projectからの退出でBrowser／Runner権限を失効させ、active Taskを安全に停止してWAITINGにし、他Projectの権限を維持することを要求する。Port未接続のproduction pathはこの不変条件を迂回するため、修正が必要である。
- Last Admin保護、callback失敗時のrollback、重複／再送時の安全な収束も、production compositionから実Portを強制しなければ保証できない。

## Write Scope

- `src/control-server/authorization/role-permission-mutation.ts`
- `src/control-server/persistence/membership-repository.ts`
- `src/control-server/persistence/project-repository.ts`
- `src/control-server/project-access/project-access-mutation.ts`
- `src/auth/server-bootstrap.ts`
- `src/auth/server-runtime-owner.ts`
- `src/instrumentation.ts`
- `src/app/api/projects/[projectId]/roles/route.ts`
- `tests/unit/awop-02-08-project-access-handoff.test.ts`
- `tests/integration/awop-02-08-project-access-production.test.ts`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-08-R1/`（CoordinatorがReportからmaterializeするSummary）

実装時に追加Pathが必要な場合は、Workerは実装を広げず、理由を`partial` Reportで返す。Prisma Schema／Migration、Controller／Runner本体、UI、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。Productionでのoptional Portやin-memory defaultを残すためだけの後方互換は追加しない。

## 対象

- [x] Productionの通常構築でProject Access Mutation Portを必須化し、Port未接続のMembership／Role／Permission mutationを拒否する
- [x] Project退出とRole／Permission変更の通常API経路が、対象ProjectだけのBrowser／Runner binding失効、active TaskのWAITING遷移、Auditを実Portへ接続する
- [x] Membership mutation、binding revoke、WAITING通知の失敗時に同一Transactionの変更をrollbackし、部分的な権限状態を残さない
- [x] Last Admin self-exitとRole／Permission変更の安全条件をproduction compositionで回帰する
- [x] 同一Projectのduplicate／replayを安全に収束または拒否し、他ProjectのMembership、Binding、Taskを変更しないことをDB／API経路で確認する

## 対象外

- 実際のController／Runner process停止処理そのもの
- IP-13 Action Matrixの決定内容、Task状態機械本体、UI、外部Service、Schema／Migrationの新規設計
- Control Plane Repository全体のFull Check（変更後PR CIへ委譲）

## 受け入れ条件

- [x] Production compositionからPortを省略した構築経路がなく、未設定または不完全な失効依存はfail-closedで起動／mutationを拒否する
- [x] 通常の退出API／Role・Permission mutationで、対象ProjectのBrowser／Runner権限失効とactive TaskのWAITING遷移が成立する
- [x] callbackまたはAuditの失敗時にMembership／Role／Permissionを含むMutation全体がrollbackされ、再試行可能な状態になる
- [x] Last Admin保護、duplicate／replay、Project越境の各否定系で、対象外Projectに副作用を残さない
- [x] 専用DB／API Integration TestがSkipされず、production compositionからの実経路を検証する
- [x] 変更がWrite Scope内で、対象Unit／DB・API Integration、Typecheck、ESLint、`git diff --check`に成功する

## 検証

- [x] Project退出、Role変更、Permission変更、Port必須化のUnit Test
- [x] 専用`awop_test`の通常Composition経由DB／API Integration Test（失効、WAITING、Audit、rollback）
- [x] Last Admin、他Project不変、duplicate／replay、未接続Portの否定系
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`

## Evidence

- Coordinator DB/API Gate：専用schemaのIntegration 1件成功、失敗0件、Skip 0件
- Coordinator Unit：Project Access handoff 7件成功、失敗0件、Skip 0件
- `tsconfig.control-plane-tests.json`／`tsconfig.repository-remaining.json` Typecheck、対象Unit／Integration ESLint、`git diff --check`：成功
- Worker attempt-06：`tests/integration/awop-02-08-project-access-production.test.ts`のduplicate Leave期待値を403および`ROLE_PERMISSION_ACCESS_DENIED`へ修正。Coordinatorが実差分とWrite Scopeを確認済み
- Worker attempt-08：既存差分の完了確認、Build／Unit／Typecheck／ESLint／`git diff --check`成功。CoordinatorがPR #3元Branchの隔離Snapshotで同じ検証と専用DB/API Gateを再実行済み
- Control Plane PR #3へ修正Commit `2e612f0`をforceなしでPush済み。Push後PR headは`2e612f0dc955cb13a83fa4438b9e6ea3102957d5`、CIは確認時点で`IN_PROGRESS`

## 実装メモ

既存のProject Access Mutation Port、Transaction-bound Repository、Audit／WAITING Portを再利用する。Test doubleはTest専用注入に限定し、productionのdefault pathでin-memory Portやoptional callbackへフォールバックしない。実際のTransaction所有者とAPI compositionを確認し、同じMutationで全副作用をcommitまたはrollbackする。
