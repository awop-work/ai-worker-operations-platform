# AWOP-09-08-C0: Artifact Metadata・Storage・Project境界

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1〜16.3、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10
- 親チケット：AWOP-09-08
- 依存：AWOP-01-03、AWOP-02-07、B-04 Revision 1

## 目的

Artifact Metadataと添付内容を分離して保存し、Task／Project Scopeと承認済みB-04の保持・削除・暗号化条件を適用できる基盤を作る。

## 対象

- [ ] Artifact Metadataと添付内容の保存先を分ける
- [ ] Artifact、Task、Project、共有者、種別、日時の関連を保存する
- [ ] Artifactと参照先TaskのProject一致を検査する
- [ ] Project権限に基づく保存・取得境界を実装する
- [ ] 承認済みB-04の保持、削除、暗号化条件を適用する
- [ ] 一つのArtifact Volumeを使うStorage Integrationを実装する
- [ ] Project合計1 GiB、添付25 MiB、構造化Artifact1 MiBのQuota超過を拒否し、自動削除しない
- [ ] 添付の参照起点、PENDING_DELETION、DELETE_FAILED、翌日再試行、削除後Metadata保持を契約化する
- [ ] Artifact単位AES-256-GCM、別鍵のBackup暗号化、Version付き鍵の保存禁止範囲を契約化する

## 対象外

- Preview UIと利用者確認前の送信制御
- Object Storage抽象化
- 完全Diff、Raw Log、Build Artifact、未加工Sessionの自動保存
- B-04承認値の変更、B-07 Revision 1で承認済みの外部Provider選択を変更または追加すること
- B-07承認を根拠にした契約、購入、Account／Resource作成、Credential発行、Data Upload、外部設定変更、削除

## 受け入れ条件

- [ ] Artifact Metadataと添付内容が分離して保存される
- [ ] ArtifactとTaskのProject不一致を拒否する
- [ ] 他ProjectからArtifactを取得できない
- [ ] 保持、削除、暗号化が承認済みB-04に従う
- [ ] Quota超過で保存を拒否し、自動削除せず、完了必須Artifactを保存できないTaskを完了させない
- [ ] 削除予定の解除、DELETE_FAILED、本体保持、翌日再試行、削除後Metadata／Audit保持を表現できる

## 検証

- [ ] Storage Integration Test
- [ ] Project越境と権限の否定Test
- [ ] B-04適用条件のTest
- [ ] Quota、lifecycle、暗号化、鍵境界のContract Test

## 実装メモ

初期リリースでは一つのArtifact Volumeに限定し、将来用のObject Storage Provider抽象化を追加しない。B-07 Revision 1で外部Backup ProviderはAmazon S3 Standard東京（Region code `ap-northeast-1`）として選択済みだが、C0は選択条件の参照とArtifact Storage契約の確定に限る。契約、Bucket／Resource作成、IAM・Credential発行、Backup Data Upload、外部設定変更は、対象Resource、送信Data、費用、副作用を示した個別明示承認後にだけ行う。C1が手動Previewと明示送信を接続する。
