# AWOP-09-19-C19-R14-C: control-planeの受入済み残差分PR Snapshot

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/initial-analysis-progress-20261006
- PR Delivery Branch：delivery/accepted-local-changes-20261007
- 優先度：P1
- 見積もり：1人日
- 対応要件：親R14と該当DONE Ticket
- 対応AC：PR Snapshotの必要検証と依存固定
- 依存：AWOP-09-19-C19-R14-P

## 目的

受入済み差分を独立PR Snapshotで検証し、今回のPRだけを確実に引き渡せる状態にする。

## Write Scope

実作業先はSession内dist/r14-pr-integrationのlinked worktree。ReportはそのGit root相対Pathで記載する。以下はそのSnapshot内だけのScopeで、元Session/通常checkoutへの書込許可ではない。

- `prisma/migrations/20261006000000_initial_analysis_progress/migration.sql`
- `prisma/migrations/20261007000000_code_graph_recursive_edges/migration.sql`
- `prisma/schema.prisma`
- `src/app/api/projects/[projectId]/baseline-analysis/route-implementation.ts`
- `src/app/api/projects/[projectId]/baseline-analysis/setup-read.ts`
- `src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts`
- `src/app/api/projects/[projectId]/maps/route-serialization.ts`
- `src/app/api/projects/[projectId]/settings/route-serialization.ts`
- `src/app/api/runner/v1/initial-analysis/progress/route.ts`
- `src/auth/server-bootstrap.ts`
- `src/control-server/analysis/baseline-map-draft.ts`
- `src/control-server/analysis/change-set-draft-payload-input.ts`
- `src/control-server/analysis/change-set-draft.ts`
- `src/control-server/analysis/initial-analysis.ts`
- `src/control-server/persistence/analysis-binding-repository-input.ts`
- `src/control-server/persistence/analysis-binding-repository-store.ts`
- `src/control-server/persistence/baseline-draft-map-projection.ts`
- `src/control-server/persistence/baseline-draft-map-snapshot.ts`
- `src/control-server/persistence/baseline-draft-map-transaction.ts`
- `src/control-server/persistence/baseline-draft-repository-transaction.ts`
- `src/control-server/persistence/project-dashboard-read-model-contract.ts`
- `src/control-server/persistence/project-dashboard-read-model-map-mapping.ts`
- `src/control-server/persistence/project-dashboard-read-model-reader.ts`
- `src/control-server/persistence/project-dashboard-read-model-selects.ts`
- `src/control-server/persistence/project-dashboard-read-model-types.ts`
- `src/control-server/persistence/project-map-read-model-mapping.ts`
- `src/control-server/persistence/project-settings-read-repository.ts`
- `src/control-server/runner/initial-analysis-production-transport.ts`
- `src/control-server/runner/initial-analysis-progress.ts`
- `src/control-server/runner/initial-analysis-runner-draft-ingress.ts`
- `src/control-server/runner/initial-analysis-runner-transport.ts`
- `src/instrumentation.ts`
- `tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts`
- `tests/baseline-analysis-api/route.test.ts`
- `tests/integration/awop-08-04-baseline-draft-persistence.test.ts`
- `tests/integration/baseline-analysis-api/taskless-baseline-confirm.integration.test.ts`
- `tests/integration/initial-analysis-progress.test.ts`
- `tests/project-maps/repository-setup-projection.test.ts`
- `tests/unit/awop-08-04-initial-baseline-server-contract.test.ts`
- `tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts`
- `tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts`
- `tests/unit/initial-analysis-progress.test.ts`
- `tests/unit/project-analysis-setup.test.ts`
- `tsconfig.control-plane-tests.json`
- `package.json`
- `package-lock.json`
- `dist/r14-pr-integration/` の生成物とローカル依存。

## 作業と制約

Base/Branchと今回の限定差分を確認する。Coordinatorの保存入力とSource比較を使い、作業中のContext 3/Repository Scope拡張を含めない。Source/Testの不具合があれば必要最小の修正と原因をReportへ記載する。仕様拡張や無関係なリファクタリングを追加しない。元Session・通常checkout・node_modulesを共有して書き換えず、Snapshot専用依存を使う。Commit/Push/PRと実DBはCoordinator工程。既存署名配布物・Installed App・登録・認証情報を操作しない。

供給されるProtocol公開Commitをpackage/lockへ固定し独立Installする。Repository Build/必要型検査、変更したRoute/Read Model/AnalysisのUnitと対象Lintを実行する。Coordinator実DB Gateはinitial-analysis-progress、baseline-draft persistence、taskless-baseline-confirmを専用隔離schemaで実行する。DBなしのskipを成功とはしない。Migration生成Clientの実体を確認し、Client stubなら公式generateをSnapshotで実行する。

## 受け入れ条件

- [x] 所有Repositoryの必要型検査/compile/対象Test/Lint（設定がある場合）とdiff checkが成功し、限定Scope・未確認Gateを正確にReportへ示す。
- [x] Consumerの公開Protocol固定Commitを揃える。P/W先行検証時の依存待ちは明示し、Coordinator供給後に変更境界だけ確認する。
- [x] Sourceに秘密値/絶対Path/生ログ/環境/配布生成物を含めない。Actorの担当Source検証が済めばcompleted handoffとし、担当外CI/DBはその旨を記録する。

## 検証

- [x] 上記Snapshotの必要最小の局所検証。成功済み全体検証を担当交代だけで再実行しない。外部AIと実会話は送信しない。

## 固定Protocolと実CWD

公開Protocol固定Commitはd79d70e28a149ebc2180462d61dfdec7f1b596b3（github:awop-work/awop-protocol#d79d70e28a149ebc2180462d61dfdec7f1b596b3）。PのProducer検証は128件全成功、pack54項目で完了し、公開SHAをConsumer入力として使用可能。Pのcompleted handoff整理中も固定契約による先行が可能。

全Commandは cd dist/r14-pr-integration したlinked worktreeで実行する。SourceのBranchはdelivery/accepted-local-changes-20261007。元Session rootでnpm/Source/依存を書き換えない。package/lockへ公開SHAを固定して独立Install/prepareする。親の保存入力との比較とReportへ実CWDを明示する。既に成功した同じSourceのUI Test/Build等は反復せず、公開Protocolへの依存変更で影響する型検査/必要な境界だけ確認する。

## Coordinator受入

保存入力44 Source/Test/Migrationのchecksum一致と追加package/lock固定SHAを確認。Workerのschema validate、全型検査、Next.js/Repository Build、対象65件全成功、対象Lintを採用。PR環境のQuery Engine欠落を公式db:generateで復旧し、Source変更なしで専用loopback awop_testの隔離schemaによる進捗、Baseline Draft persistence、Taskless confirmを実行。27件成功、失敗/skipなし。認可・replay・順序・競合・terminal fencing・rollback・複数Repository・env除外・確定EvidenceとCode Graphを確認。開発/本番DBや稼働Serverは変更していない。

## PR

https://github.com/awop-work/awop-control-plane/pull/136。Base develop、Head 0ae71f32999068aa3f97a2f8a6122a56d56d82af、限定46ファイル、競合なし。CI取得時IN_PROGRESS。通常checkout/Sessionの基準更新は完了し、追加Sourceを保持。
