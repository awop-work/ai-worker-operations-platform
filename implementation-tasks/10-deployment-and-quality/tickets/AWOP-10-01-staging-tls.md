# AWOP-10-01: Staging、Caddy、TLS

- 状態：TODO
- 優先度：P0
- 見積もり：8人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1
- 対応AC：Release Readiness
- 依存：AWOP-01-01、B-07

## 目的

本番候補と同じ構成で、Web、Controller、DB、Artifactを早期に検証できるStagingを作る。

## 対象

- [ ] Ubuntu LTS、Caddy、TLS、Reverse Proxyを設定する
- [ ] Next.js、Workflow Controller、PostgreSQL、Artifact Volumeを配置する
- [ ] DBとArtifactをInternetへ直接公開しない

## 対象外

- 複数VPS、複数Active Controller、Kubernetes
- 契約先の決定前に外部Resourceを作成すること

## 受け入れ条件

- [ ] HTTPS以外のApplication Accessを安全にRedirectまたは拒否する
- [ ] Controllerを一台だけActiveにできる
- [ ] 外部Resource作成前に対象、設定、送信データの承認を得る

## 検証

- [ ] 構成検査
- [ ] TLS更新手順の確認
- [ ] DBとArtifactの非公開確認

## 実装メモ

一台のVPS構成を直接表現し、Cluster用の抽象化を追加しない。
