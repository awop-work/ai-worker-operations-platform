# AWOP-09-08-R9: PR #89 削除確認不能のdurable failure再照合

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PR #89再レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1、16.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10
- 親チケット：AWOP-09-08
- 対象Ticket：AWOP-09-08-R7
- 依存：AWOP-09-08-R8、B-04 Revision 1
- 対象PR：#89

## 目的

削除attempt開始後のVolume read／delete／存在確認が完了できない場合も、削除成功や即時再試行として扱わず、`DELETE_FAILED`、翌日retry、失敗Auditへdurableに収束させる。

## Write Scope

- `src/control-server/persistence/artifact-repository.ts`
- `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- `tests/integration/awop-09-08-artifact-storage.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-08-R9/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Prisma Schema／Migration、Artifact共有Ingress、Secret Scanner、Audit Store schema、Quota／暗号化方式、Package、共有tsconfig、既存Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。追加Pathが必要な場合は実装を広げず、必要Pathと理由を`partial` ReportでCoordinatorへ返す。

## Start Gate

- Group：AWOP-09-08
- Integration target：`main`
- Group Branch／PR Head Branch：`awop-09-08-artifact-storage`
- Base Snapshot：R8受入後のGroup Head
- 要件Gate：16.3とB-04は、削除失敗を`DELETE_FAILED`として本体保持・翌日再試行し、予定化／失敗／再試行をAuditへ記録することを要求する。
- 依存Gate：R8のcleanup ID再利用FenceをCoordinatorが受入するまで開始しない。
- 競合確認：R8とWrite Scopeが重なるため逐次実行する。R10は本Ticket受入後に実行する。
- 外部操作：WorkerはGitHub操作を行わない。Coordinatorが受入と最終Snapshot確認後に同じPR Head Branchへpushする。

## 対象

- [x] delete attempt開始後のVolume read失敗を`DELETE_FAILED`へdurableに遷移させる
- [x] Volume delete失敗とdelete後の存在確認不能を`DELETE_FAILED`、retryAt、失敗Auditへ収束させる
- [x] body不在を正に確認できた場合だけ`DELETED`へfinalizeし、確認不能を削除済み扱いにしない
- [x] `DELETE_FAILED`の翌日retryが同じ安全なstate machineへ入り、即時再実行を許可しない

## 対象外

- cleanup recordとArtifact ID再利用Fence（R8）
- body write前のdurable staging ownership（R10）
- B-04の保持日数、Quota、暗号化方式、Audit schemaの変更

## 受け入れ条件

- [x] 初回read、delete後verification read、retry中のread／delete／verificationの確認不能は、`DELETE_FAILED`と翌日`retryAt`を残す
- [x] 各失敗経路で`ARTIFACT_DELETION_FAILED` Audit intentが返り、削除成功Auditや`DELETED`を偽装しない
- [x] body不在を確認できる再照合だけが`DELETED`へ進み、Metadata／Auditを保持する
- [x] `DELETE_FAILED`からretry前に同じdeleteを直接再実行できない回帰を確認する
- [x] 対象Unit／専用PostgreSQL Integration、Spikes typecheck、対象Lint、`git diff --check`が成功する

## 検証

- [x] `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- [x] `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- [x] `tests/integration/awop-09-08-artifact-storage.test.ts`
- [x] read／delete／verification fault、翌日retry、Audit sequenceの否定系
- [x] `npm run typecheck:spikes`
- [x] 変更PathのESLintと`git diff --check`

## 実装メモ

attempt markerを保存した後のすべての外部Volume不確実性を、既存のdurable lifecycle stateへ落とす。bodyがないことを正に確認できない限り成功扱いにせず、内部Errorやbody値を外部へ返さない。

## Coordinator受入確認

- 2026-09-07: attempt-02 Report、実差分、ACを突合した。変更は本TicketのWrite Scope内で、追加実装はない。
- Unit 20/20、preview/share Unit 19/19、`npm run typecheck:spikes`、対象ESLint、`git diff --check`は成功。
- Coordinatorが同一Snapshotで専用PostgreSQL Integration 14/14（R9追加2件、R8／R6回帰を含む）を成功確認した。
