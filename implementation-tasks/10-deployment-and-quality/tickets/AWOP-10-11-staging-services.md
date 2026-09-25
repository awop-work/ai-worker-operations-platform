# AWOP-10-11: Staging Application・DB・Artifact配置

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1
- 対応AC：Release Readiness
- 親チケット：AWOP-10-01
- 依存：AWOP-10-10、B-07

## 目的

`https://stg.awop.app`のStaging HTTPS入口の後段へ、B-07承認済みのKAGOYA CLOUD VPS Ubuntu Server 24.04 LTS、Web、Controller、DB、Artifactを安全に配置する。

## 対象

- [ ] Next.js、Workflow Controller、PostgreSQL、Artifact VolumeをStagingへ配置する
- [ ] Controllerを一台だけActiveにできる構成を確認する
- [ ] DBとArtifactをInternetへ直接公開しない構成検査を追加する

## 対象外

- HTTPS入口、TLS更新、Caddy設定の変更
- B-07承認だけを根拠にした契約、外部Resource作成、Credential発行、Data送信、複数VPS、Kubernetes

## 受け入れ条件

- [ ] HTTPS入口経由でWebとControllerへ接続できる
- [ ] DBとArtifactへInternetから直接接続できない
- [ ] Controllerが一台だけActiveになることを構成検査で確認できる
- [ ] 外部Resource作成前に、B-07の構成・価格・Data配置と、対象、設定、送信Data、費用、副作用の個別承認記録を確認できる

## 検証

- [ ] Staging構成検査
- [ ] DBとArtifactの非公開確認
- [ ] Active Controller重複の否定Test

## 実装メモ

AWOP-10-10で固定した`stg.awop.app`の入口と親チケットの一台VPS構成を再利用する。Application、PostgreSQL、Artifact VolumeのData配置国は日本とし、DBやArtifactを公開するための追加Proxy、Cluster、Object Storage Adapterは作らない。VPS外BackupはB-07 Revision 2で承認したAmazon S3 Standard東京（`ap-northeast-1`）を使う。Block Public Access、SSE-S3、TLS、最小権限IAM、既存Application側AES-256-GCM送信前暗号化を前提とするが、S3 Bucket作成、IAM Credential発行、Backup Data Uploadは本Ticketで実行しない。
