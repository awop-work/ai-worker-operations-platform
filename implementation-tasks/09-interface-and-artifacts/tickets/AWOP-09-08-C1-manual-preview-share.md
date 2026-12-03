# AWOP-09-08-C1: 手動Preview・明示共有・Audit結合

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1〜16.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10
- 親チケット：AWOP-09-08
- 依存：AWOP-09-08-C0、B-04 Revision 1

## 目的

利用者が選択したCode Snippet、Diff抜粋、Log抜粋、ScreenshotをローカルPreviewし、明示確認後だけC0のArtifact Storageへ共有する。

## Write Scope

- `src/local-runner/artifact-preview-share.ts`
- `src/control-server/artifact/artifact-share-ingress.ts`
- `tests/unit/awop-09-08-artifact-preview-share.test.ts`
- `tests/integration/awop-09-08-artifact-preview-share.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-08-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

C0 Repository実装、Audit Store／Schema、Runner Transport、Secret Scanner、Preview／共有UI、Object Storage、Production Composition Root、`package.json`、共有`tsconfig`、外部Serviceは変更しない。新しいDownload／Export、自動収集、未選択ArtifactのUploadも追加しない。C0受入後に現在の契約と監査Portを再確認してから`READY`へ昇格する。

## Start Gate（2026-09-06）

- Group：`AWOP-09-08`
- Integration target：`main`
- Group Branch：`awop-09-08-artifact-storage`
- Base Snapshot：`c4456386aa88c9d067b5169b4a18d76e5e1ce98b`
- `AWOP-09-08-C0`は差分、AC、Contract Unit 6件、専用DB Storage Integration 4件、対象TypeScript／ESLint、Build、差分検査を確認して`DONE`へ受入済み。B-04 Revision 1は承認済みである。
- `AWOP-09-10-C0`の`AuditEventAppendPort`とArtifact lifecycle event契約を再利用する。Audit Store／Schemaは変更せず、C0のtransaction-bound Repositoryと同じ呼出し側TransactionへAudit appendを接続する。
- 旧候補`awop-02-07-contract-gates`のC1差分は参考として比較してよいが、複合Commitや旧Ticket状態を取り込まず、現在のC0／Audit契約と本Write Scopeに対して実装・検証する。
- Worker局所ValidationはPreview／Share Unit、境界Integration、対象Typecheck／ESLint、`git diff --check`とする。Repository-wide `npm run check`はC1受入後のGroup統合Snapshotで一度だけ実行する。

## Coordinator変更要求（attempt-02）

- Worker Report、Summary、4対象ファイルの実差分、C0／Audit契約、局所Validationを確認した。Preview前送信禁止、Project越境拒否、Quota伝播、lifecycle Audit正規化は実装済みである。
- 現在の`shareInTransaction`はC0 `create`でArtifact Volumeへ書き込んだ後にAudit appendする。Audit失敗時は外側のDB TransactionがMetadataをrollbackしても、transaction-bound C0 Repositoryは後続rollbackを検知できず、参照不能な暗号化本体がVolumeへ残る。
- 同じ呼出し側Transaction内で、検証済み`ARTIFACT_SHARED`を先にappendし、成功後だけC0 `create`へ進む。Audit失敗時にRepository `create`が呼ばれないことを否定Testで確認する。C0失敗はそのままthrowし、呼出し側Transactionが先行Audit rowをrollbackできる契約を維持する。
- 修正後にTicket局所Validationを再実行し、新しいSummaryとReportを返す。外部前提BlockerではないためTicketは`IN_PROGRESS`を維持する。

## 対象

- [x] Code Snippet、Diff抜粋、Log抜粋、ScreenshotのPreviewを実装する
- [x] 利用者の明示確認前は添付内容をServerへ送信しない
- [x] 確認済み添付だけをC0のArtifact Storageへ保存する
- [x] 共有者、Task、種別、日時をAuditへ記録する
- [x] Preview対象から完全Diff、Raw Log、Build Artifact、未加工Sessionを自動収集しない
- [x] Preview前送信がないことを検証する
- [x] B-04の確認済み添付25 MiB、Project合計1 GiBのQuota境界をC0へ渡し、構造化Artifact1 MiBを超える保存を許可しない
- [x] 添付本体のlifecycle Auditを予定化、解除、成功、失敗、再試行まで記録する

## 対象外

- Artifact Storageの保持・削除・暗号化基盤
- Object Storage抽象化
- 未選択Artifactの自動Upload

## 受け入れ条件

- [x] 利用者の明示確認前に添付をServerへ送らない
- [x] 確認済みArtifactだけがTask／Projectへ関連付けて保存される
- [x] Artifact共有をAuditで追跡できる
- [x] Raw Logや完全Diffを自動保存しない
- [x] 未確認添付、Quota超過、未加工ArtifactをServerへ保存せず、未定義のDownload／Exportを表示しない
- [x] 削除後もArtifact ID、種別、容量、Hash、作成者、作成日時、削除日時、削除理由、Audit Eventを保持できる

## 検証

- [x] Preview Component／境界のUnit Test
- [x] Preview前送信がないことのIntegration Test
- [x] Project越境、未確認Upload、対象外Artifact自動収集の否定Test
- [x] B-04のQuota、lifecycle Audit、削除後Metadata保持のIntegration Test

## Coordinator Acceptance（attempt-03）

- attempt-03の`completed` ReportとSummaryを`_collect`し、4対象Pathの実差分、C0／Audit契約、Acceptance Criteriaを突合した。
- attempt-02 Reviewで検出したAudit失敗時の孤立Volume Riskは、`ARTIFACT_SHARED` Auditを同一Transaction内でC0 `create`より先にappendし、Audit失敗時に`repository.create`を呼ばない順序と否定Testで解消した。C0 errorは再包装せず、呼出し側Transactionが先行Auditをrollbackできる。
- Unit 12件、境界Integration 6件、Runner／Web／Spikes Typecheck、対象ESLint、`npm run build:spikes`、`git diff --check`が成功し、未解決Blockerがないため`_accept AWOP-09-08-C1`を実行した。
- Repository全体回帰は、C0／C1を含むGroup統合SnapshotをCommitした後に一度だけ実行する。

## 実装メモ

Previewと確認はC0のStorage APIより手前で完結させる。利用者確認をServer保存後の表示確認へ置き換えない。
