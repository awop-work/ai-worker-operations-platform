# AWOP-09-08-R10: PR #89 body write前のdurable staging ownership

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（PR #89再レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1、16.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10
- 親チケット：AWOP-09-08
- 対象Ticket：AWOP-09-08-R7
- 依存：AWOP-09-08-R8、AWOP-09-08-R9、B-04 Revision 1
- 対象PR：#89

## 目的

外部Artifact Volumeへbodyを書き込む前にdurableな所有権を確立し、cleanup ownershipのDB書込み自体が失敗しても追跡不能なbodyを作らない。共有commit成功、outer rollback、process再起動の各経路を同じ所有状態から回復可能にする。

## Write Scope

- `prisma/models/map-artifact-audit.prisma`
- `prisma/migrations/`のうち本Ticketで新規作成するMigrationだけ
- `src/control-server/persistence/artifact-repository.ts`
- `src/control-server/persistence/artifact-repository-mapping.ts`
- `src/control-server/artifact/artifact-share-ingress.ts`（必要な場合のみ）
- `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- `tests/integration/awop-09-08-artifact-storage.test.ts`
- `tests/integration/awop-09-08-artifact-share-transaction.test.ts`
- `tests/integration/prisma-baseline.test.ts`（Migration追加時のbaseline追随だけ）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-08-R10/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Secret Scanner、Quota値、暗号化方式、Audit Store schema、Package、共有tsconfig、既存Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。追加Pathが必要な場合は実装を広げず、必要Pathと理由を`partial` ReportでCoordinatorへ返す。

## Start Gate

- Group：AWOP-09-08
- Integration target：`main`
- Group Branch／PR Head Branch：`awop-09-08-artifact-storage`
- Base Snapshot：R9受入後のGroup Head
- 要件Gate：16.1／16.3とB-04は、Artifact lifecycle Metadata／Audit／Volumeを追跡可能な整合点へ接続し、削除失敗時も本体を失わないことを要求する。
- 依存Gate：R8のID再利用FenceとR9の削除確認不能failureをCoordinatorが受入するまで開始しない。
- 競合確認：R8／R9とWrite Scopeが重なるため逐次実行する。
- 外部操作：WorkerはGitHub操作を行わない。Coordinatorが受入、Fresh Migration／専用DB Gate、最終Snapshot確認後に同じPR Head Branchへpushする。

## 対象

- [x] body write前にroot側のstaging／cleanup ownershipをdurableに作成し、作成失敗時はVolumeへ書き込まない
- [x] share commit成功時にownershipをcommitted Artifactと安全に区別し、active cleanup Fenceを残さない
- [x] outer rollback／callback failure時はdurable ownershipからcleanupへ収束し、Audit／Metadataなしのbodyを残さない
- [x] process再起動後にstaging／cleanup ownershipを列挙し、committed Metadataの有無を再照合してcleanup完了へ収束する
- [x] Project境界、Quota、AES-256-GCM、Audit安全Metadataの既存契約を維持する

## 対象外

- B-04のQuota値、保持日数、暗号化方式、Backup方式の変更
- Secret Scannerの検査仕様、Preview表示、Download／Export、User向け復元
- 外部Object Storageや新規Providerの導入

## 受け入れ条件

- [x] 初回staging／cleanup ownership Transactionをfaultさせても、Volume bodyが書かれず、追跡不能なbodyが存在しない
- [x] staging ownership作成後のVolume put、Metadata commit、outer rollback、process再起動の各faultを再実行可能なdurable stateへ収束させる
- [x] 正常shareではAudit／Metadata／Volume bodyがcommit結果へ接続し、active staging／cleanup recordが再共有を誤って削除しない
- [x] rollback後のownership recoveryはProject scopeを越境せず、body／鍵／暗号化内部値をAuditやLogへ記録しない
- [x] Fresh専用PostgreSQLへのMigration適用、baseline、専用fault／restart Integration、対象Unit／Typecheck／Lint、`git diff --check`が成功する

## 検証

- [x] `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- [x] `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- [x] `tests/integration/awop-09-08-artifact-storage.test.ts`
- [x] `tests/integration/awop-09-08-artifact-share-transaction.test.ts`
- [x] `tests/integration/prisma-baseline.test.ts`
- [x] staging／ownership作成fault、正常commit、outer rollback、restart／reconcileの否定系
- [x] `npm run db:validate`
- [x] `npm run typecheck:spikes`
- [x] 変更PathのESLintと`git diff --check`

## 実装メモ

Schema／stateの追加は、body write前のdurable ownershipと既存cleanup recoveryの責務境界を明確にする最小構成に限る。通常Artifact Metadataへstaging行を偽装せず、commit成功後にだけactive cleanup対象から外す。Migrationは既存baseline形状とappend-only Audit制約へ追随させる。

## Coordinator受入確認

- 2026-09-07: attempt-03 Report、全実差分、Acceptance Criteriaを突合した。変更は本TicketのWrite Scope内で、attempt-03の追加実装はない。
- Storage contract Unit 27/27、Preview/Share Unit 19/19、`db:generate`、`db:validate`、Spikes typecheck、対象ESLint、baseline（2 passed／2 skipped）、`git diff --check`が成功。
- CoordinatorがFresh専用PostgreSQLへ全Migrationを適用し、Storage 19/19＋Share 8/8＝27/27（failure 0、skip 0、fixture cleanup成功）を確認した。
