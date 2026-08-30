# AWOP-09-08: Artifact Storageと手動Preview

- 状態：TODO
- 優先度：P0
- 見積もり：10人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1〜16.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10
- 依存：AWOP-01-03、AWOP-02-07、B-04 Revision 1

## 目的

構造化Artifactと利用者が選んだ添付だけを、Project権限に従って保存し、承認済みB-04 Revision 1の容量、保持、削除、暗号化境界を適用する。

## 対象

- [ ] Artifact Metadataと添付内容の保存先を分ける
- [ ] Code Snippet、Diff抜粋、Log抜粋、ScreenshotのPreviewを実装する
- [ ] 共有者、Task、種別、日時をAuditへ記録する
- [ ] Project合計1 GiB、確認済み添付1件25 MiB、構造化Artifact1件1 MiBの上限を適用し、上限到達時は新規保存を拒否する
- [ ] Metadata／lifecycle Auditの保持、添付本体の0〜60日保持・60〜90日猶予・90日目再確認削除、削除失敗再試行を適用する
- [ ] DB／Artifact Volumeの暗号化、添付のArtifact単位AES-256-GCM、Version付き鍵の保存禁止範囲を適用する

## 対象外

- 完全Diff、Raw Log、Build Artifact、未加工Sessionの自動保存
- B-04承認値を変更すること

## 受け入れ条件

- [ ] 利用者の明示確認前に添付をServerへ送らない
- [ ] Artifactと参照先TaskのProject不一致を拒否する
- [ ] 保持、削除、暗号化を承認済みB-04どおりに適用する
- [ ] Project合計1 GiB、添付25 MiB、構造化Artifact1 MiBを超える新規保存を拒否し、自動削除と必須Artifactの強制完了を行わない
- [ ] 削除予定解除、DELETE_FAILEDと翌日再試行、削除後Metadata／Audit保持を記録する
- [ ] 完全Diff、Raw Log、Build Artifact、未加工SessionをQuota／Backupへ入れず、未定義のDownload／Exportを追加しない

## 検証

- [ ] Storage Integration Test
- [ ] Project越境と権限の否定Test
- [ ] Preview前送信がないことのTest
- [ ] B-04のQuota、lifecycle、削除失敗、AES-256-GCM、鍵保存境界のContract／Integration Test

## 実装メモ

初期リリースでは一つのArtifact Volumeを使い、Object Storage抽象化は追加しない。B-04の外部Backup先、契約先、製品、配置地域はB-07で別途決定する。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-08-C0](./AWOP-09-08-C0-artifact-storage-contract.md) | 5 | AWOP-01-03、AWOP-02-07、B-04 | TODO |
| [AWOP-09-08-C1](./AWOP-09-08-C1-manual-preview-share.md) | 5 | C0、B-04 | TODO |

合計10人日。C0でArtifact Metadata、Storage、Project境界、B-04適用を固定し、C1で手動Preview、明示共有、Auditを接続する。
