# AWOP-09-08-R6: PR #89 rollback補償失敗のdurable cleanup

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（PR #89再レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1、16.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10
- 親チケット：AWOP-09-08
- 対象Ticket：AWOP-09-08-R5
- 依存：AWOP-09-08-R5、AWOP-09-10-C0、B-04 Revision 1
- 対象PR：#89

## 目的

共有Transaction rollback後のVolume補償削除が失敗しても、暗号化済みbodyをAudit／Metadataなしの追跡不能な孤立状態へ残さない。cleanup対象と再試行情報をdurableに記録し、process再起動後に対象を特定して削除完了へ収束できるようにする。

## Write Scope

- `prisma/models/map-artifact-audit.prisma`
- `prisma/migrations/00000000000021_awop_09_08_artifact_cleanup_recovery/migration.sql`（必要な場合に新規作成）
- `src/control-server/persistence/artifact-repository.ts`
- `src/control-server/persistence/artifact-repository-mapping.ts`
- `src/control-server/artifact/artifact-share-ingress.ts`
- `src/control-server/audit/audit-event-contract.ts`
- `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- `tests/integration/awop-09-08-artifact-preview-share.test.ts`
- `tests/integration/awop-09-08-artifact-share-transaction.test.ts`
- `tests/integration/awop-09-08-artifact-storage.test.ts`
- `tests/integration/prisma-baseline.test.ts`（Migrationを追加する場合のbaseline追随だけ）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-08-R6/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Secret Scanner、Quota値、暗号化方式、Production Composition Root、Package、共有tsconfig、既存Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。追加Pathが必要な場合は実装を広げず、必要Pathと理由を`partial` ReportでCoordinatorへ返す。

## Start Gate（2026-09-07）

- Group：AWOP-09-08
- Integration target：`main`
- Group Branch／PR Head Branch：`awop-09-08-artifact-storage`
- Base Snapshot：PR #89 Head `3466dbbb5f06f9bfaf15458c8f2543d67739fe79`
- 要件Gate：16.1とB-04はArtifact lifecycle Metadata、削除失敗、再試行、Auditをdurableに追跡することを要求する。
- 依存Gate：R5とAWOP-09-10-C0は実差分、AC、局所Validation、専用DB Gateを確認して`DONE`。
- Review Evidence：PR #89の2026-09-07再レビューで、rollback補償delete失敗時にAudit／MetadataなしのVolume本体が残り、再起動後にcleanup対象を復元できないことをHighとして確認した。
- 競合確認：同じWrite Scopeを変更する`IN_PROGRESS`／`BLOCKED` Ticketはない。R7は本Ticket受入後に逐次実行する。
- 外部操作：WorkerはGitHub操作を行わない。Coordinatorが受入と最終Snapshot確認後に同じPR Head Branchへpushする。

## 対象

- [x] rollback補償delete失敗時にcleanup対象Artifact ID、Project、状態、基準時刻、再試行時刻、失敗理由を安全なdurable stateへ保存する
- [x] rollback済みの共有Artifactを通常のcommitted Artifactとして表示・Quota算入・後続利用しない
- [x] process再起動後にdurable cleanup stateから対象を列挙し、Volume削除とcleanup完了記録へ収束する
- [x] cleanup予定化、失敗、再試行、成功を安全なAuditへ接続し、bodyや鍵、暗号化内部値を記録しない
- [x] 通常rollbackで補償成功するR5経路を維持する

## 受け入れ条件

- [x] 補償delete失敗後も、Volume bodyに対応するdurable cleanup recordが残り、追跡不能なbodyが存在しない
- [x] 再起動したRepository／cleanup serviceが同recordから再試行し、Volume body削除とcleanup完了へ収束する
- [x] cleanup再試行のVolume削除またはDB finalization失敗を成功扱いせず、次回再試行可能なdurable stateを保持する
- [x] cleanup recordは元Projectへscopeされ、別Projectからの参照・操作を拒否する
- [x] outer rollback時にAudit／Artifact Metadataがcommitされず、通常補償成功時はVolume bodyも残らない
- [x] 対象Unit／Integration、Fresh Migration、専用PostgreSQL fault／restart Integration、対象Typecheck／Lint、`git diff --check`が成功する

## 検証

- [x] 補償delete失敗→durable cleanup記録→process再起動→retry成功のfault Integration
- [x] retry中のVolume失敗とDB finalization失敗を再実行して収束する否定Test
- [x] Project越境、通常rollback、Audit／Metadata rollback、秘密情報非記録のRegression
- [x] Migrationを追加する場合はFresh専用PostgreSQLへの全Migration適用とbaseline検証
- [x] `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- [x] `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- [x] `tests/integration/awop-09-08-artifact-preview-share.test.ts`
- [x] `tests/integration/awop-09-08-artifact-share-transaction.test.ts`
- [x] `tests/integration/awop-09-08-artifact-storage.test.ts`
- [x] `npm run typecheck:web`
- [x] `npm run typecheck:spikes`
- [x] 変更PathのESLintと`git diff --check`

## 実装メモ

補償失敗をError返却だけで終了せず、再起動後にもcleanup対象を再構成できる最小のdurable recordを用いる。rollbackした共有Artifactを通常Metadataへ偽装せず、cleanup専用stateまたは同等の明確な所有境界に分ける。未公開環境のため、旧APIや追跡不能経路を後方互換目的で残さない。

2026-09-07、Worker attempt 2〜7のReport／Summaryと実差分を確認した。Fresh専用PostgreSQLへの全Migration適用、Prisma baseline、append-only triggerを維持したDB Integration 20件の反復実行、Unit 33件、対象Typecheck／Lint、`git diff --check`を確認した。DB fault注入の境界、retry Audit回数、Volumeが`ArtifactRepositoryError`を返す経路を差し戻して修正し、transaction-bound Repositoryはroot cleanup clientとAudit append portを型／runtimeで必須化した。差分、AC、局所Validationを満たすためCoordinatorが受入した。
