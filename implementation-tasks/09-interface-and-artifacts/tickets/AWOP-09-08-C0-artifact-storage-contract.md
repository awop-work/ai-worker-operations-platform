# AWOP-09-08-C0: Artifact Metadata・Storage・Project境界

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1〜16.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10
- 親チケット：AWOP-09-08
- 依存：AWOP-01-03、AWOP-02-07-D0、B-04 Revision 1

## 目的

Artifact Metadataと添付内容を分離して保存し、Task／Project Scopeと承認済みB-04の保持・削除・暗号化条件を適用できる基盤を作る。

## Write Scope

- `src/control-server/persistence/artifact-repository.ts`
- `src/control-server/persistence/artifact-repository-input.ts`
- `src/control-server/persistence/artifact-repository-mapping.ts`
- `tests/unit/awop-09-08-artifact-storage-contract.test.ts`
- `tests/integration/awop-09-08-artifact-storage.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-08-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のPrisma Model／Migration、Audit Store、Project Scope本体、Preview／共有UI、Object Storage Provider抽象化、外部Backup操作、`package.json`、共有`tsconfig`は変更しない。初期リリースの一つのArtifact VolumeとMetadata／本体境界をこのScope内で実装し、将来の複数Backendを追加しない。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由をReportでCoordinatorへ返す。

## Start Gate（2026-09-06）

- Group：`AWOP-09-08`
- Integration target：`main`
- Group Branch：`awop-09-08-artifact-storage`
- Base Snapshot：`a5d68d6d7bd0595ee5bb24c30c2baa75f4206b85`
- `AWOP-01-03`、`AWOP-02-07-D0`は`DONE`、B-04 Revision 1は承認済みであることを確認した。D3が本Ticketを待つため、未完了の`AWOP-02-07`親をC0の開始依存にはしない。
- 旧候補は`awop-02-07-contract-gates`の`cd54341`にある。参考として比較してよいが、同Branchの複合CommitやTicket状態を取り込まず、現在のmain契約と本Write Scopeに対して実装・検証する。
- Worker局所ValidationはContract Unit、専用DB Storage Integration、対象Typecheck／ESLint、`git diff --check`とする。Repository-wide `npm run check`はC1受入後のGroup統合Snapshotへdeferする。

## Coordinator retry条件（attempt-05）

- attempt-04は、永続Worker Hostの環境に安全な`TEST_DATABASE_URL`がexportされておらず、`local-test-db` Profile preflightでCodex起動前に終了した。製品または外部前提のBlockerではないためTicketは`IN_PROGRESS`を維持する。
- attempt-05はProfile `none`で実装、Contract Unit、対象Typecheck／ESLint、`git diff --check`を行う。環境変数ファイルの値を読み取り・表示せず、専用DB IntegrationはCoordinatorが受入Gateで安全なローカル実行方法を使って補完する。

## Coordinator Review（attempt-05）

- Worker Report、Summary、Write Scope内の実差分を確認した。Contract Unit 6件、対象TypeScript／ESLint、`npm run build:spikes`、`git diff --check`は成功している。
- Coordinatorが安全なloopback専用DB `awop_test`をresetし、`RUN_DATABASE_INTEGRATION=1`かつalias解決を有効にして専用Storage Integrationを実行した。4件すべて非Skipで成功し、Metadata／暗号化本体の分離、Project越境拒否、Quota超過拒否と自動削除なしを確認した。接続値、Credential、環境変数値は記録していない。
- Production Composition Root、Object Storage Provider、Audit Store接続は本Ticketの対象外である。C0では注入される単一`ArtifactVolume`境界、Prisma Metadata永続化、暗号化Envelope、lifecycle result／Audit intentを受入対象とする。
- attempt-05はDB Integration未実行を理由に`partial`で終了したため、Runtimeの`_accept`条件を満たさなかった。attempt-06では製品差分を不用意に変更せず、上記Coordinator Evidenceと現在の差分、AC、非DB局所Validationを再確認し、新しいSummaryと`completed` Reportを返す。新たな不整合を検出した場合だけ、その内容をReportへ記録する。

## 対象

- [x] Artifact Metadataと添付内容の保存先を分ける
- [x] Artifact、Task、Project、共有者、種別、日時の関連を保存する
- [x] Artifactと参照先TaskのProject一致を検査する
- [x] Project権限に基づく保存・取得境界を実装する
- [x] 承認済みB-04の保持、削除、暗号化条件を適用する
- [x] 一つのArtifact Volumeを使うStorage Integrationを実装する
- [x] Project合計1 GiB、添付25 MiB、構造化Artifact1 MiBのQuota超過を拒否し、自動削除しない
- [x] 添付の参照起点、PENDING_DELETION、DELETE_FAILED、翌日再試行、削除後Metadata保持を契約化する
- [x] Artifact単位AES-256-GCM、別鍵のBackup暗号化、Version付き鍵の保存禁止範囲を契約化する

## 対象外

- Preview UIと利用者確認前の送信制御
- Object Storage抽象化
- 完全Diff、Raw Log、Build Artifact、未加工Sessionの自動保存
- B-04承認値の変更、B-07 Revision 1で承認済みの外部Provider選択を変更または追加すること
- B-07承認を根拠にした契約、購入、Account／Resource作成、Credential発行、Data Upload、外部設定変更、削除

## 受け入れ条件

- [x] Artifact Metadataと添付内容が分離して保存される
- [x] ArtifactとTaskのProject不一致を拒否する
- [x] 他ProjectからArtifactを取得できない
- [x] 保持、削除、暗号化が承認済みB-04に従う
- [x] Quota超過で保存を拒否し、自動削除せず、完了必須Artifactを保存できないTaskを完了させない
- [x] 削除予定の解除、DELETE_FAILED、本体保持、翌日再試行、削除後Metadata／Audit保持を表現できる

## 検証

- [x] Storage Integration Test
- [x] Project越境と権限の否定Test
- [x] B-04適用条件のTest
- [x] Quota、lifecycle、暗号化、鍵境界のContract Test

## Coordinator Acceptance（attempt-06）

- attempt-06の`completed` Reportと新規Summaryを`_collect`し、製品Source／Testに追加変更がないことを確認した。
- 現在の5対象Path、Acceptance Criteria、Contract Unit 6件、対象TypeScript／ESLint、`npm run build:spikes`、専用DB Storage Integration 4件、`git diff --check`を突合し、未解決Blockerがないため`_accept AWOP-09-08-C0`を実行した。
- Repository全体回帰はC1受入後のGroup統合Snapshot／PR CIへdeferする。C1ではlifecycle Audit intentのappendと状態整合、手動Preview、明示共有を確認する。

## 実装メモ

初期リリースでは一つのArtifact Volumeに限定し、将来用のObject Storage Provider抽象化を追加しない。B-07 Revision 1で外部Backup ProviderはAmazon S3 Standard東京（Region code `ap-northeast-1`）として選択済みだが、C0は選択条件の参照とArtifact Storage契約の確定に限る。契約、Bucket／Resource作成、IAM・Credential発行、Backup Data Upload、外部設定変更は、対象Resource、送信Data、費用、副作用を示した個別明示承認後にだけ行う。C1が手動Previewと明示送信を接続する。
