# AWOP-09-08-R3: PR #89 Artifact共有のTransaction binding強制

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（PR #89レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1、16.3
- 対応AC：AC-10
- 親チケット：AWOP-09-08
- 対象Ticket：AWOP-09-08-C1
- 依存：AWOP-09-08-R2、AWOP-09-10-C0
- 対象PR：#89

## 目的

Artifact共有のproduction-facing構成から通常Repositoryの直接注入を除去し、共有AuditとArtifact Metadataを必ず同じcaller-owned Transactionへ接続する。外側Transactionがrollbackした場合にAuditまたはArtifact Metadataだけがcommitされる経路をなくす。

## Write Scope

- `src/control-server/artifact/artifact-share-ingress.ts`
- `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- `tests/integration/awop-09-08-artifact-preview-share.test.ts`
- `tests/integration/awop-09-08-artifact-share-transaction.test.ts`（新規）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-08-R3/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Artifact Repository実装、Prisma Schema／Migration、Local Runner Preview／Secret Scanner、Audit Store schema、lifecycle状態機械、Quota／暗号化、Production Composition Root、Package、共有tsconfig、既存Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。R2受入後のIngress lifecycle契約を維持する。追加Pathが必要な場合は実装を広げず、必要Pathと理由を`partial` ReportでCoordinatorへ返す。

## Start Gate

- Group：AWOP-09-08
- Integration target：`main`
- Group Branch／PR Head Branch：`awop-09-08-artifact-storage`
- Base Snapshot：R2受入後のGroup Head `de6f0563b9cd0439ebef1fa0e5eecda7188f3ad5`
- 依存Gate：R2の差分、Migration、専用DB Integration、AC、局所ValidationはCoordinator受入済み。R3は同じIngressへ後続で変更できる。
- 外部操作：GitHub PR #89のレビュー確認と修正Headのpushは利用者が明示的に依頼済み。Workerは外部操作せず、Coordinatorが最終Snapshot確認後にpushする。

## 対象

- [x] `artifactRepository`直接注入と旧constructor overloadをproduction-facing構成から除去する
- [x] caller TransactionからRepositoryを生成するfactoryを必須にする
- [x] Audit appendとArtifact Metadata createが同じTransaction clientへboundされる契約を型とruntime validationで強制する
- [x] Audit失敗前のVolume未書込みと、Repository失敗時のAudit rollbackを維持する

## 受け入れ条件

- [x] 直接Repositoryだけの構成はconfiguration errorとなり共有できない
- [x] `shareInTransaction(T1)`はT1から生成したRepository以外を利用できない
- [x] 外側Transactionを意図的にrollbackした実DB IntegrationでAuditとArtifact Metadataがともに残らない
- [x] Audit失敗ではRepository create／Volume writeが0回である
- [x] Repository失敗では同じTransactionの先行Auditがrollbackされる
- [x] 対象Unit／Integration、Web／Spikes typecheck、対象Lint、`git diff --check`が成功する

## 検証

- [x] `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- [x] `tests/integration/awop-09-08-artifact-preview-share.test.ts`
- [x] `tests/integration/awop-09-08-artifact-share-transaction.test.ts`
- [x] 直接注入拒否、外側rollback、Audit失敗、Repository失敗の否定Test
- [x] `npm run typecheck:web`
- [x] `npm run typecheck:spikes`
- [x] 変更PathのESLintと`git diff --check`

## 実装メモ

Repository instanceが同じTransactionへboundされているというcallerの主張を信頼しない。Transaction clientをfactoryへ渡してその場でRepositoryを構成し、共有処理のAuditとMetadataが同じrollback境界にあることを実DBで確認する。VolumeはDB transaction外のため、Auditを先にappendしてからRepository createするC1の順序を維持する。
