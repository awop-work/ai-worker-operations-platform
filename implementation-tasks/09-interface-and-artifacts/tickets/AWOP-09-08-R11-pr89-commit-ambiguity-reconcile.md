# AWOP-09-08-R11: PR #89 transaction結果不確実性の再照合

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PR #89再レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1、16.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10
- 親チケット：AWOP-09-08
- 対象Ticket：AWOP-09-08-R10
- 依存：AWOP-09-08-R10、B-04 Revision 1
- 対象PR：#89

## 目的

caller-owned TransactionがDB commit後に応答だけ失ってrejectした場合でも、永続状態を再照合してcommit済みArtifactを補償削除しない。commit状態が確定できない場合も、bodyを追跡可能なdurable ownershipへ残し、再起動後のreconcileへ収束させる。

## Write Scope

- `src/control-server/persistence/artifact-repository.ts`
- `src/control-server/artifact/artifact-share-ingress.ts`（必要な場合のみ）
- `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- `tests/integration/awop-09-08-artifact-storage.test.ts`
- `tests/integration/awop-09-08-artifact-share-transaction.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-08-R11/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Schema／Migration、Quota値、保持日数、暗号化方式、Secret Scanner、Audit Store schema、Package、共有tsconfig、既存Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。追加Pathが必要な場合は実装を広げず、必要Pathと理由を`partial` ReportでCoordinatorへ返す。

## Start Gate

- Group：AWOP-09-08
- Integration target：`main`
- Group Branch／PR Head Branch：`awop-09-08-artifact-storage`
- Base Snapshot：親Ticket最終受入後の`0490a87d417f1f92d06e9bb4c5d086a8183ed82f`
- 要件Gate：16.1／16.3とB-04は、Artifact Metadata／Audit／Volume bodyを同じcommit結果へ接続し、commit結果不確実性で正常bodyを失わないことを要求する。
- 依存Gate：R10のSTAGING／COMMITTED ownershipが受入済みであり、R11はそのdurable stateを利用した補償前再照合だけを追加する。
- 競合確認：R10は`DONE`で、R11のWrite Scopeと重なる別の未完了Ticketはない。
- 外部操作：WorkerはGitHub操作を行わない。Coordinatorが差分、専用DB Gate、変更後PR CIを確認して同じPR Head Branchへpushする。

## 対象

- [x] transaction runnerがcommit後にrejectした不確定結果を、Audit／Metadata／`COMMITTED` ownership／Volume bodyの再照合でcommit済みとして保持する
- [x] compensation前に永続ownership／Metadataを確認し、`COMMITTED`またはcommitted Metadataがある場合はVolume bodyを削除しない
- [x] `STAGING`かつMetadata不存在を確認できる通常rollbackだけを補償削除し、確認不能な状態はdurable reconcileへ残す
- [x] R10の通常rollback、補償失敗、restart/reconcile、Project境界、Audit安全Metadata契約を維持する

## 対象外

- B-04のQuota値、保持日数、削除手順、暗号化方式、Backup方式の変更
- Secret Scannerの検査仕様、Preview表示、Download／Export、User向け復元
- 新規Schema／Migration、外部Object Storageや新規Providerの導入

## 受け入れ条件

- [x] `transactionRunner`がDB commit成功後に応答だけrejectしても、Audit／Metadata／`COMMITTED` ownership／Volume bodyが残り、正常Artifactを補償削除しない
- [x] compensationはVolume deleteより先に永続状態を再照合し、commit済みまたは不確定なbodyを削除せず、再起動後に追跡可能なstateへ残す
- [x] 実DBでcommit後reject、通常rollback、補償失敗、restart/reconcileの各経路を確認し、既存のR10 Storage／Share契約を壊さない
- [x] Project scopeを越境せず、body／鍵／IV／認証Tagその他の暗号化内部値をAuditやLogへ記録しない
- [x] 対象Unit／Integration、必要なTypecheck／Lint、`git diff --check`が成功する

## 検証

- [x] `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- [x] `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- [x] `tests/integration/awop-09-08-artifact-storage.test.ts`
- [x] `tests/integration/awop-09-08-artifact-share-transaction.test.ts`
- [x] commit成功後runner reject、Metadata／Audit／COMMITTED ownership／Volume保持の否定系
- [x] 通常rollback、補償失敗、restart/reconcileの回帰
- [x] `npm run typecheck:spikes`
- [x] 変更PathのESLintと`git diff --check`

## Coordinator受入記録（2026-09-07）

- Worker attempt-02のSummary、実差分、Write Scope、ACを突合し、R11の補償前再照合が要件09 §16.1／§16.3およびB-04に適合することを確認した。
- UnitはStorage 29/29、Preview／Share 19/19 passed。`npm run typecheck:spikes`、変更5 PathのESLint、`git diff --check`も成功した。
- 専用PostgreSQL（`RUN_DATABASE_INTEGRATION=1`）でStorage／Share Integration 28/28 passed（commit後runner reject、通常rollback、補償失敗、restart／reconcileを含む）。
- 専用DB Gateと既存R10契約の成功を確認したため、Ticketは`_accept`でDONEへ遷移できる。変更後PR CIはCoordinatorがHead更新後に再確認する。

## 実装メモ

R10のdurable STAGING／COMMITTED stateを利用し、caller transactionのpromise結果だけではcommit状態を推測しない。補償処理はroot側で永続Metadata／ownershipを先に読み、`COMMITTED`を確認した場合は正常commitとして保持する。commit状態を確定できない場合はbodyを削除せず、既存のrestart/reconcileへ委譲する。新しいSchemaや外部操作は追加しない。
