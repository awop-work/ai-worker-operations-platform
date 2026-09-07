# AWOP-09-08: Artifact Storageと手動Preview

- 状態：DONE
- 優先度：P0
- 見積もり：10人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1〜16.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10
- 依存：AWOP-01-03、AWOP-02-07-D0、B-04 Revision 1

## 目的

構造化Artifactと利用者が選んだ添付だけを、Project権限に従って保存し、承認済みB-04 Revision 1の容量、保持、削除、暗号化境界を適用する。

## 対象

- [x] Artifact Metadataと添付内容の保存先を分ける
- [x] Code Snippet、Diff抜粋、Log抜粋、ScreenshotのPreviewを実装する
- [x] 共有者、Task、種別、日時をAuditへ記録する
- [x] Project合計1 GiB、確認済み添付1件25 MiB、構造化Artifact1件1 MiBの上限を適用し、上限到達時は新規保存を拒否する
- [x] Metadata／lifecycle Auditの保持、添付本体の0〜60日保持・60〜90日猶予・90日目再確認削除、削除失敗再試行を適用する
- [x] DB／Artifact Volumeの暗号化、添付のArtifact単位AES-256-GCM、Version付き鍵の保存禁止範囲を適用する
- [x] 送信直前のexact ArtifactをLocal RunnerのSecret Scanner境界へ接続し、callerの検査成功自己申告を許可しない

## 対象外

- 完全Diff、Raw Log、Build Artifact、未加工Sessionの自動保存
- B-04承認値を変更すること
- B-07 Revision 1で承認済みの外部Provider選択（VPS、Domain Registrar、外部Backup先）を変更または追加すること
- B-07承認を根拠にした契約、購入、Account／Resource作成、Credential発行、Data Upload、外部設定変更、削除

## 受け入れ条件

- [x] 利用者の明示確認前に添付をServerへ送らない
- [x] Artifactと参照先TaskのProject不一致を拒否する
- [x] 保持、削除、暗号化を承認済みB-04どおりに適用する
- [x] Project合計1 GiB、添付25 MiB、構造化Artifact1 MiBを超える新規保存を拒否し、自動削除と必須Artifactの強制完了を行わない
- [x] 削除予定解除、DELETE_FAILEDと翌日再試行、削除後Metadata／Audit保持を記録する
- [x] 完全Diff、Raw Log、Build Artifact、未加工SessionをQuota／Backupへ入れず、未定義のDownload／Exportを追加しない
- [x] 未検査、Secret検出、検査失敗、検査対象不一致のArtifactをControl Serverへ送らない
- [x] Artifact共有Audit、Metadata、Volume本体を一つのcommit結果へ接続し、rollbackまたは補償失敗時に追跡不能なbodyを残さない

## 検証

- [x] Storage Integration Test
- [x] Project越境と権限の否定Test
- [x] Preview前送信がないことのTest
- [x] B-04のQuota、lifecycle、削除失敗、AES-256-GCM、鍵保存境界のContract／Integration Test

## 実装メモ

初期リリースでは一つのArtifact Volumeを使い、Object Storage抽象化は追加しない。B-07 Revision 1でVPS、Domain Registrar、外部Backup Providerの選択条件は承認済みであり、外部Backup先はAmazon S3 Standard東京（Region code `ap-northeast-1`）とする。B-07のProvider選択承認は外部操作の実行許可とは別であり、契約、購入、Account／Resource作成、Credential発行、Data Upload、外部設定変更、削除は、対象Resource、送信Data、費用、副作用を示した個別明示承認後にだけ行う。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-08-C0](./AWOP-09-08-C0-artifact-storage-contract.md) | 5 | AWOP-01-03、AWOP-02-07-D0、B-04 | DONE |
| [AWOP-09-08-C1](./AWOP-09-08-C1-manual-preview-share.md) | 5 | C0、B-04 | DONE |
| [AWOP-09-08-R1](./AWOP-09-08-R1-pr89-secret-scan-boundary.md) | 3（レビュー追補） | C1、AWOP-05-05 | DONE |
| [AWOP-09-08-R2](./AWOP-09-08-R2-pr89-durable-lifecycle-delete-reconcile.md) | 5（レビュー追補） | C0、AWOP-09-10-C0、B-04 | DONE |
| [AWOP-09-08-R3](./AWOP-09-08-R3-pr89-transaction-bound-share.md) | 2（レビュー追補） | R2、AWOP-09-10-C0 | DONE |
| [AWOP-09-08-R4](./AWOP-09-08-R4-pr89-migration-baseline-shape.md) | 1（CI追補） | R2、R3 | DONE |
| [AWOP-09-08-R5](./AWOP-09-08-R5-pr89-rollback-compensation-lifecycle-retry.md) | 5（再レビュー追補） | R2、R3、R4、AWOP-09-10-C0 | DONE |
| [AWOP-09-08-R6](./AWOP-09-08-R6-pr89-durable-rollback-cleanup.md) | 5（再レビュー追補） | R5、AWOP-09-10-C0、B-04 | DONE |
| [AWOP-09-08-R7](./AWOP-09-08-R7-pr89-delete-failed-cancel-reconcile.md) | 2（再レビュー追補） | R6、B-04 | DONE |
| [AWOP-09-08-R8](./AWOP-09-08-R8-pr89-cleanup-reuse-fence.md) | 3（再レビュー追補） | R7、B-04 | DONE |
| [AWOP-09-08-R9](./AWOP-09-08-R9-pr89-deletion-read-failure-reconcile.md) | 3（再レビュー追補） | R8、B-04 | DONE |
| [AWOP-09-08-R10](./AWOP-09-08-R10-pr89-durable-staging-ownership.md) | 5（再レビュー追補） | R8、R9、B-04 | DONE |
| [AWOP-09-08-R11](./AWOP-09-08-R11-pr89-commit-ambiguity-reconcile.md) | 3（再レビュー追補） | R10、B-04 | DONE |

合計10人日。C0でArtifact Metadata、Storage、Project境界、B-04適用を固定し、C1で手動Preview、明示共有、Auditを接続する。

## Group実行Context（2026-09-06）

- Canonical Group：`AWOP-09-08`
- Integration target：`main`
- Group Branch：`awop-09-08-artifact-storage`
- Base Snapshot：`a5d68d6d7bd0595ee5bb24c30c2baa75f4206b85`
- Project Scope依存は、D3が本TicketのArtifact契約を待つ循環を避け、C0が利用する共有判定契約の所有Ticket `AWOP-02-07-D0`へ正規化する。
- 旧`awop-02-07-contract-gates`の09-08差分は参考Evidenceとして保持するが、複合Commitを取り込まず、現在のmain契約に対してC0／C1を個別に再検証する。

## Coordinator統合受入（2026-09-06）

- C0はContract Unit 6件と専用PostgreSQL Storage Integration 4件、C1はUnit 12件と境界Integration 6件が成功し、両子Ticketを`DONE`へ受入した。
- C1の初回レビューでAudit失敗時に暗号化済みVolume本体だけが残る順序不整合を検出し、Audit成功後にC0 Repositoryへ保存するよう修正した。Audit失敗時に`repository.create`を呼ばない否定Testも確認した。
- Group Branchのコミット`0b32baa`に対して`NODENV_VERSION=24.14.0 nodenv exec npm run check`が成功した。全1420 Test中1187 passed／0 failed／233 skippedで、Lint、Typecheck、Spike Build、Web Build、File Size Gateも成功した。
- File Size警告2件と既存TestのESLint警告1件、Edge Runtimeの`node:crypto`警告は既存の対象外事象であり、AWOP-09-08の受入を妨げる失敗はない。
- Production compositionと外部Backup Providerに対する契約、Resource作成、Credential発行、Data Upload、外部設定変更は本Ticketの対象外として維持する。

## PR #89レビュー再開記録（2026-09-06）

PR #89 Head `47579b9`のHigh 4件を節16.1〜16.3、B-04、C0／C1の実差分へ照合した。caller指定`scanStatus`によるSecret検査迂回、中間lifecycle state／時刻／理由の非永続化、Volume削除後DB失敗による`ATTACHED`不整合、通常Repository直接注入によるAudit／Metadata Transaction分離はいずれも修正が必要である。

Secret Scanner実装、隔離、伏字、Queue、再送はAWOP-09-09へ残し、R1ではC1の自己申告入力を廃止してexact dataを必須Scanner Portへ接続する。lifecycleと削除crash整合は同じSchema／Repository状態機械を所有するR2へ統合する。Transaction bindingはR2とIngressのWrite Scopeが重なるためR3としてR2受入後に実施する。R1／R2／R3の受入と変更後PR CIを確認するまで親Ticketを`IN_PROGRESS`とする。

R3はUnit 17件、境界Integration 6件、専用PostgreSQL Transaction Integration 4件、Web／Spikes typecheck、対象Lint、`git diff --check`の成功を確認して`DONE`へ受入した。PR #89の変更後Headに対するCI確認が残るため、親Ticketは`IN_PROGRESS`を維持する。

最新main統合後のPR Head `fbca3f7`はBuild／Lint／Typecheckが成功し、Unit TestだけがArtifact lifecycle Migrationの複数`ADD COLUMN`をbaseline検証器が誤解釈して失敗した。R4でMigration SQL shapeだけを追補し、変更後HeadのCI成功まで親Ticketを`IN_PROGRESS`とする。

R4はbaseline Test 2件、Fresh専用PostgreSQLへの全22 Migration適用、R2 Storage Integration 7件、R3 Transaction Integration 4件、Repository maintenance typecheck、Schema検証、差分検査の成功を確認して`DONE`へ受入した。変更後PR CI待ちのため親Ticketは`IN_PROGRESS`を維持する。

PR #89 Head `3d09c71`のGitHub CIはBuild／Lint／Typecheck／Unit Testの4ジョブすべて成功した。High 4件へのR1〜R3修正、CI追補R4、親Acceptance Criteriaと最終Gateが揃ったため、親AWOP-09-08を`DONE`へ受入した。

PR #89 Head `0d02ddf1`への再レビューHigh 2件を16.1／16.3とB-04へ再照合した。outer Transaction rollback後に暗号化済みVolume本体だけが残る経路と、`DELETE_FAILED`再試行後に参照復活による予定解除を拒否して古い保持起点を再利用する経路はいずれも要件不適合である。R5でrollback補償、Volume削除済み再照合待ちとの区別、参照復活時の予定解除と保持起点リセットを修正し、局所Validation、専用DB Gate、変更後PR CIを確認するまで親Ticketを`IN_PROGRESS`とする。

R5はWorker-local Unit 29件、Preview／share Integration 6件、Web／Spikes typecheck、Spikes build、対象ESLint、差分検査と、Coordinator専用PostgreSQL Transaction Integration 5件、Storage Integration 7件の成功を確認して`DONE`へ受入した。変更後PR HeadのGitHub CI確認が残るため、親Ticketは`IN_PROGRESS`を維持する。

PR #89 Head `efc7c1c2d43faff4934bc861b046e4e04aecdc28`のGitHub CIはBuild／Lint／Typecheck／Unit Testの4ジョブすべて成功した。R5の修正、専用DB Gate、親Acceptance Criteria、最終SnapshotのRepository-wide Gateが揃ったため、親AWOP-09-08を最終受入する。

PR #89 Head `3466dbbb`への再レビューHigh 2件を16.1／16.3とB-04へ照合した。補償delete失敗後の追跡不能Volume bodyと、body削除済み`DELETE_FAILED`のcancelによる`ATTACHED`誤復帰はいずれも要件不適合である。durable cleanupをR6、cancel前のVolume再照合をR7へ分割し、両Ticketの局所／専用DB Validationと変更後PR CIを確認するまで親Ticketを`IN_PROGRESS`とする。

R6はrollback補償失敗を永続cleanup recoveryへ記録し、再起動後も回収できることを専用PostgreSQL Integration 20件とUnit 33件で確認した。R7は`DELETE_FAILED`のcancel前にVolume本体を再照合し、本体欠落時の復帰拒否と削除完了への再照合、Volume読取失敗時のMetadata不変を専用DB 10件とUnit 16件で確認した。PR #89 Head `5f30f8270ce7c4695d0e555205be7d305789ad23`のBuild／Lint／Typecheck／Unit Testはすべて成功し、親Acceptance Criteriaと最終Gateが揃ったため、親AWOP-09-08を`DONE`へ受入した。

PR #89 Head `642987054ce0382cb2051ab15016c03e2d61acf4`への再レビューHigh 3件を16.1／16.3とB-04へ照合した。cleanup中の同一Artifact ID再共有による新body削除、削除中のVolume確認不能時に`DELETE_FAILED`／翌日retry／Auditを迂回する経路、cleanup ownership作成Transaction自体の失敗による追跡不能bodyはいずれも要件不適合である。R8でcleanup ID再利用Fence、R9で削除確認不能のdurable failure、R10でbody write前のdurable staging ownershipを逐次修正し、各局所／専用DB Validationと変更後PR CIを確認するまで親Ticketを`IN_PROGRESS`とする。

R9は初回／再照合のVolume read・delete・verification不確実性を`DELETE_FAILED`、翌日retry、失敗Auditへdurableに収束させ、Unit 20件、preview／share Unit 19件、専用PostgreSQL Integration 14件、Spikes typecheck、対象Lint、差分検査を確認して`DONE`へ受入した。R8／R9の依存成立を確認したため、R10をREADYへ進め、同TicketのFresh Migration／専用DB Gate完了まで親を`IN_PROGRESS`で維持する。

R10はbody write前の`STAGING` ownership、正常`COMMITTED` handoff、outer rollback／補償、再起動再照合を実装し、Fresh専用PostgreSQLへ全Migrationを適用したStorage 19/19＋Share 8/8、Unit 27/27、Preview／Share Unit 19/19、baseline、Schema／Typecheck／Lint、差分検査を確認して`DONE`へ受入した。子Ticketは全て完了したが、最終PR CIと親Acceptance Criteriaの確認が残るため親を`IN_PROGRESS`で維持する。

## Coordinator最終受入確認（2026-09-07）

- C0／C1およびPR #89追補R1〜R10の全子Ticketを、実差分、Acceptance Criteria、局所Validation、必要なMigration／Integration／fault Evidenceと突合して`DONE`へ受入した。
- B-04のQuota、保持・削除Lifecycle、AES-256-GCM暗号化、鍵保存境界、Secret Scanner境界、共有Audit、rollback／補償整合を、各子TicketのUnit／Integration EvidenceおよびFresh専用PostgreSQL Gateで確認した。
- 最終Group SnapshotのCoordinator Fresh専用PostgreSQLは全Migration適用後のStorage 19/19＋Share 8/8＝27/27（failure 0、skip 0、fixture cleanup成功）。
- PR #89 Head `d880540606279217aedfc2c8aa59a2779c90246e`のGitHub CI（Build／Lint／Typecheck／Unit Test）は4件すべて`SUCCESS`。
- 上記により親Acceptance Criteria、検証Gate、子Ticket依存が成立し、親AWOP-09-08を最終受入する。

## PR #89 再レビュー追補（2026-09-07）

PR #89 Head `0490a87d417f1f92d06e9bb4c5d086a8183ed82f`への再レビューで、`transactionRunner`がDB commit後に応答だけrejectした場合、`share()`の無条件補償deleteが正常にcommit済みのVolume bodyを削除し得るHigh指摘を確認した。これは16.1／16.3、B-04のMetadata／Audit／Volume整合に対する要件不適合であるため、親Ticketを`IN_PROGRESS`へ戻し、R10依存のR11を起票した。R11受入と変更後PR CI確認まで親Acceptanceを保留する。

## R11 Coordinator受入（2026-09-07）

- R11は、補償前にProject／cleanup ownership／Artifact Metadataをroot側で再照合し、`COMMITTED`または確認不能なbodyをVolumeから削除せず、未追跡bodyをdurable cleanupへ委譲する実装と回帰を追加した。
- Worker Summary、実差分、ACを突合し、Storage Unit 29/29、Preview／Share Unit 19/19、専用PostgreSQL Storage／Share Integration 28/28、`npm run typecheck:spikes`、対象ESLint、`git diff --check`の成功を確認してR11を`DONE`へ受入した。
- R11により親Acceptance Criteriaは再び成立したが、PR #89の変更後Headに対するGitHub CI確認が残るため、親Ticketは`IN_PROGRESS`を維持する。

## Coordinator最終受入（2026-09-07）

- R11受入後のPR #89 Head `81decf28ae9685dd9c7a07d4e99c68e7e0ad4fa9`について、GitHub CIのBuild／Lint／Typecheck／Unit Test 4ジョブがすべて`SUCCESS`となったことを確認した。
- C0／C1およびR1〜R11の全子Ticketが`DONE`で、親Acceptance Criteria、専用PostgreSQL Integration、局所Validation、変更後PR CIが揃ったため、親AWOP-09-08を`_accept`で`DONE`へ遷移する。
