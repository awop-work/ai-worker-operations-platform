# AWOP-09-08-C0: Artifact Metadata・Storage・Project境界

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1〜16.3
- 対応AC：AC-10
- 親チケット：AWOP-09-08
- 依存：AWOP-01-03、AWOP-02-07、B-04

## 目的

Artifact Metadataと添付内容を分離して保存し、Task／Project Scopeと承認済みB-04の保持・削除・暗号化条件を適用できる基盤を作る。

## 対象

- [ ] Artifact Metadataと添付内容の保存先を分ける
- [ ] Artifact、Task、Project、共有者、種別、日時の関連を保存する
- [ ] Artifactと参照先TaskのProject一致を検査する
- [ ] Project権限に基づく保存・取得境界を実装する
- [ ] 承認済みB-04の保持、削除、暗号化条件を適用する
- [ ] 一つのArtifact Volumeを使うStorage Integrationを実装する

## 対象外

- Preview UIと利用者確認前の送信制御
- Object Storage抽象化
- 完全Diff、Raw Log、Build Artifact、未加工Sessionの自動保存
- B-04未決定値の独断確定

## 受け入れ条件

- [ ] Artifact Metadataと添付内容が分離して保存される
- [ ] ArtifactとTaskのProject不一致を拒否する
- [ ] 他ProjectからArtifactを取得できない
- [ ] 保持、削除、暗号化が承認済みB-04に従う

## 検証

- [ ] Storage Integration Test
- [ ] Project越境と権限の否定Test
- [ ] B-04適用条件のTest

## 実装メモ

初期リリースでは一つのArtifact Volumeに限定し、将来用のObject Storage Provider抽象化を追加しない。C1が手動Previewと明示送信を接続する。
