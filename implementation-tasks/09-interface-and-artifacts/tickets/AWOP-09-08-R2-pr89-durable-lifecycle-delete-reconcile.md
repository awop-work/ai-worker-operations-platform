# AWOP-09-08-R2: PR #89 Artifact lifecycle永続化と削除再照合

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（PR #89レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1、16.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10
- 親チケット：AWOP-09-08
- 対象Ticket：AWOP-09-08-C0、AWOP-09-08-C1
- 依存：AWOP-09-08-C0、AWOP-09-10-C0、B-04 Revision 1
- 対象PR：#89

## 目的

`PENDING_DELETION`、`DELETE_FAILED`、削除基準時刻、再試行、削除日時／理由をdurable Metadataとして保持し、再起動後もB-04 lifecycleを継続できるようにする。Volume削除とDB最終更新の間で障害が起きてもMetadataを`ATTACHED`へ戻さず、本体の実状態を再照合して安全に収束できる削除状態機械にする。

## Write Scope

- `prisma/models/map-artifact-audit.prisma`
- `prisma/schema.prisma`
- `prisma/migrations/`配下の本Ticket用forward-only Migration 1件
- `src/control-server/persistence/artifact-repository-input.ts`
- `src/control-server/persistence/artifact-repository-mapping.ts`
- `src/control-server/persistence/artifact-repository.ts`
- `src/control-server/artifact/artifact-share-ingress.ts`（lifecycle input／Audit intent追随だけ）
- `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- `tests/integration/awop-09-08-artifact-storage.test.ts`
- `tests/unit/awop-09-08-artifact-preview-share.test.ts`（lifecycle契約追随だけ）
- `tests/integration/awop-09-08-artifact-preview-share.test.ts`（lifecycle契約とR1 Scanner fixtureの追随だけ）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-08-R2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Local Runner Preview、Secret Scanner、Artifact encryption／Quota、Audit Store schema、Transaction-bound共有構成、外部Provider、Package、共有tsconfig、既存Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。R3が所有する共有Repository注入方式は変更しない。Migrationは既存Dataを安全な初期状態へ移し、破壊的な削除や履歴書換えを行わない。追加Pathが必要な場合は実装を広げず、必要Pathと理由を`partial` ReportでCoordinatorへ返す。

## Start Gate（2026-09-06）

- Group：AWOP-09-08
- Integration target：`main`
- Group Branch／PR Head Branch：`awop-09-08-artifact-storage`
- Base Snapshot：R1受入後のPR #89 Head `5e22283cf7aac84b1e1c2104dcc7073e05e7c994`
- 要件確認：節16.1／16.3とB-04はbody state、削除日時、削除理由、60日予定化、90日再確認削除、参照復活解除、失敗時本体保持、翌日再試行、削除後Metadata保持を要求する。
- 実差分確認：現行中間stateは返却値だけでDB rowが`ATTACHED`のまま、retry時刻／理由はcaller入力である。Volume削除後のDB失敗では本体が消えてMetadataが`ATTACHED`に残る。
- 競合確認：R1は`5e22283`で受入済み。R1が変更したUnit Testへの追随を含め、現在ActiveなTicketとのWrite Scope重複はない。R3は本Ticket受入後に同じIngressへ追随する。
- 外部操作：GitHub PR #89のレビュー確認と修正Headのpushは利用者が明示的に依頼済み。Workerは外部操作せず、Coordinatorが最終Snapshot確認後にpushする。

## 対象

- [x] lifecycle中間state、保持基準時刻、予定日時、last attempt／retry日時、削除日時／理由をArtifact Metadataへ永続化する
- [x] plan、cancel、retry、deleteがcaller申告state／時刻ではなく現在の永続状態を読み、許可された遷移だけを行う
- [x] 削除開始をVolume操作前にdurable stateへ遷移させ、Volume削除失敗を`DELETE_FAILED`として本体保持と翌日retryへ記録する
- [x] Volume削除成功後のDB最終更新失敗を`ATTACHED`に戻さず、本体有無の再照合で`DELETED`へ収束できるようにする
- [x] 予定化、解除、成功、失敗、再試行のAudit intentを永続状態と一致させる

## 受け入れ条件

- [x] Repositoryを再生成しても`PENDING_DELETION`、`DELETE_FAILED`、基準時刻、retry、削除日時／理由をDBから復元できる
- [x] 猶予中の参照復活は予定をdurably解除し、90日目の再確認前に本体を削除しない
- [x] `ATTACHED`で保持起点を保存した後に有効参照が戻った場合も起点をdurably解除し、後の再解放で古い時刻を再利用しない
- [x] callerのstale／偽造state、lastAttemptAt、deletionReasonで遷移や翌日Gateを迂回できない
- [x] Volume削除失敗ではDBが`DELETE_FAILED`、本体が保持、retry日時が翌日以降となる
- [x] Volume削除成功後にDB finalizationが失敗してもMetadataは`ATTACHED`ではなく再照合可能なstateで、次回処理が本体不在を確認して`DELETED`、deletedAt、reasonへ収束する
- [x] 削除後もArtifact ID、種別、容量、Hash、作成者、作成日時、削除日時、削除理由、Audit用Metadataを保持する
- [x] forward Migration、DB Integration、Contract Unit、Web／Spikes typecheck、対象Lint、`git diff --check`が成功する

## 検証

- [x] `npm run db:validate`
- [x] 本TicketMigrationのforward適用と既存Artifact rowの初期値確認
- [x] `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- [x] `tests/integration/awop-09-08-artifact-storage.test.ts`
- [x] 再起動相当、参照復活、翌日retry、Volume失敗、Volume成功＋DB finalization失敗のfault Test
- [x] lifecycle追随とR1 Scanner fixture追随後のC1 Unit／Integration全件
- [x] `npm run typecheck:web`
- [x] `npm run typecheck:spikes`
- [x] 変更PathのESLintと`git diff --check`

## 実装メモ

DB transactionで外部Volume削除をrollbackできると仮定しない。Volume操作前のdurable intentと、操作後の実状態を再照合できるstateを使う。Volume deleteは同じArtifactに対する再試行で本体不在を安全に扱い、最終DB更新失敗を成功と報告しない。現在stateと時刻の所有者はRepositoryの永続Metadataとする。
