# AWOP-09-08: Artifact Storageと手動Preview

- 状態：TODO
- 優先度：P0
- 見積もり：10人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.1〜16.3
- 対応AC：AC-10
- 依存：AWOP-01-03、AWOP-02-07、B-04

## 目的

構造化Artifactと利用者が選んだ添付だけを、Project権限に従って保存する。

## 対象

- [ ] Artifact Metadataと添付内容の保存先を分ける
- [ ] Code Snippet、Diff抜粋、Log抜粋、ScreenshotのPreviewを実装する
- [ ] 共有者、Task、種別、日時をAuditへ記録する

## 対象外

- 完全Diff、Raw Log、Build Artifact、未加工Sessionの自動保存
- B-04で未決定の値を独断で固定すること

## 受け入れ条件

- [ ] 利用者の明示確認前に添付をServerへ送らない
- [ ] Artifactと参照先TaskのProject不一致を拒否する
- [ ] 保持、削除、暗号化を承認済みB-04どおりに適用する

## 検証

- [ ] Storage Integration Test
- [ ] Project越境と権限の否定Test
- [ ] Preview前送信がないことのTest

## 実装メモ

初期リリースでは一つのArtifact Volumeを使い、Object Storage抽象化は追加しない。
