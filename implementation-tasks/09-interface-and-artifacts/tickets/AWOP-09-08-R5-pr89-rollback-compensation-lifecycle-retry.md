# AWOP-09-08-R5: PR #89 rollback補償とlifecycle再試行整合

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（PR #89再レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1、16.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10
- 親チケット：AWOP-09-08
- 対象Ticket：AWOP-09-08-R2、AWOP-09-08-R3
- 依存：AWOP-09-08-R2、AWOP-09-08-R3、AWOP-09-08-R4、AWOP-09-10-C0
- 対象PR：#89

## 目的

Artifact共有Transactionがrollbackした場合に、Audit、Metadata、暗号化済みVolume本体をすべて残さない。削除失敗後の再試行では、本体が存在する削除予定とVolume削除済みのDB再照合待ちをdurable stateから区別し、有効参照の復活時に前者だけを解除して保持起点をリセットする。

## Write Scope

- `src/control-server/artifact/artifact-share-ingress.ts`
- `src/control-server/persistence/artifact-repository.ts`
- `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- `tests/integration/awop-09-08-artifact-preview-share.test.ts`
- `tests/integration/awop-09-08-artifact-share-transaction.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-08-R5/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Prisma Schema／Migration、Secret Scanner、Audit Store schema、Quota／暗号化方式、Production Composition Root、Package、共有tsconfig、既存Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。Schema／Migrationまたは追加Pathが必要と判明した場合は実装を広げず、必要Pathと理由を`partial` ReportでCoordinatorへ返す。

## Start Gate（2026-09-06）

- Group：AWOP-09-08
- Integration target：`main`
- Group Branch／PR Head Branch：`awop-09-08-artifact-storage`
- Base Snapshot：PR #89 Head `0d02ddf11c372ff7150448f844f2fa878d326998`
- 要件Gate：`requirements/09-interface-and-artifacts.md` 16.1／16.3とB-04 Revision 1は、Artifact lifecycle Metadata、参照復活時の予定解除、削除失敗時の本体保持、翌日再試行を要求する。
- 依存Gate：R2〜R4とAWOP-09-10-C0は実差分、Acceptance Criteria、局所Validation、必要な専用DB Gateを確認して`DONE`。
- Review Evidence：PR #89の2026-09-06再レビューで、outer Transaction rollback後のVolume孤立と、`DELETE_FAILED`再試行後の参照復活拒否／古い保持起点再利用をHighとして確認した。
- 競合確認：同じWrite Scopeを変更する`IN_PROGRESS`／`BLOCKED` Ticketはない。
- 外部操作：WorkerはGitHub操作を行わない。Coordinatorが受入と最終Snapshot確認後に同じPR Head Branchへpushする。

## 対象

- [x] Artifact共有Transactionのcommit／rollback結果を共有境界で確定し、rollbackまたはcommit failure時に書込み済みVolume本体を補償削除する
- [x] Audit、Artifact Metadata、Volume本体のいずれかだけが残る共有失敗経路をなくす
- [x] `DELETE_FAILED`から再試行した本体存在中の`PENDING_DELETION`を参照復活時に解除可能にする
- [x] Volume削除済みでDB finalization待ちの`PENDING_DELETION`は解除せず、再照合で`DELETED`へ収束させる
- [x] 予定解除時に古い`referenceReleasedAt`を消去し、次回参照消失時の新しい保持起点から60日／90日を再計算する

## 受け入れ条件

- [x] 外側Transactionを意図的にrollbackした実DB IntegrationでAudit、Metadata、Volume本体がすべて残らない
- [x] commit failureまたはrollback補償のVolume削除失敗を成功扱いせず、安全に再照合できるか明示的な失敗として返す
- [x] `DELETE_FAILED -> retry -> reference restored -> cancel -> reference removed again`で旧`referenceReleasedAt`を再利用しない
- [x] Volume削除後のDB finalization失敗状態では`cancelDeletion()`を拒否し、再実行で削除済みMetadataへ収束する
- [x] caller suppliedのlifecycle state、時刻、削除理由を信頼せず、現在のdurable Metadataから判定する既存境界を維持する
- [x] 対象Unit／Integration、専用PostgreSQL Transaction／Storage Integration、Web／Spikes typecheck、対象Lint、`git diff --check`が成功する

## 検証

- [x] `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- [x] `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- [x] `tests/integration/awop-09-08-artifact-preview-share.test.ts`
- [x] `tests/integration/awop-09-08-artifact-share-transaction.test.ts`
- [x] outer rollback後のAudit／Metadata／Volume全消去と、補償失敗の否定Test
- [x] 削除失敗後retryの参照復活、予定解除、再release、保持期間再計算のRegression
- [x] Volume削除済みfinalization待ちのcancel拒否と再照合Test
- [x] `npm run typecheck:web`
- [x] `npm run typecheck:spikes`
- [x] 変更PathのESLintと`git diff --check`

## 実装メモ

外側Transaction callbackの完了とcommit成功は同一ではない。Volume書込みをTransaction commit前に行う場合は、Transaction ownerがcommit failureを捕捉できるAPIへ共有経路を閉じ、書込み済みArtifact IDを用いて補償する。削除lifecycleでは、再試行開始前に本体が残る状態と、Volume削除後にDB finalizationだけが残る状態を、caller入力ではなく永続Metadataから一意に判定する。未公開環境のため、旧overloadや迂回経路を後方互換目的で残さない。
