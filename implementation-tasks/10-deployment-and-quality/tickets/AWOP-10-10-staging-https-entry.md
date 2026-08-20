# AWOP-10-10: Staging基盤とHTTPS入口

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1
- 対応AC：Release Readiness
- 親チケット：AWOP-10-01
- 依存：AWOP-01-01、B-07

## 目的

承認済みのStaging環境で、Ubuntu LTS、Caddy、TLS、Reverse Proxyの安全な入口を成立させる。

## 対象

- [ ] Ubuntu LTS上にCaddyとReverse Proxyを設定する
- [ ] TLS設定とHTTPからHTTPSへのRedirectまたは拒否を検証する
- [ ] TLS更新手順と構成検査の記録形式を用意する

## 対象外

- Next.js、Controller、PostgreSQL、Artifact Volumeの配置
- B-07承認前の外部Resource作成、契約、支払い
- 複数VPS、複数Active Controller、Kubernetes

## 受け入れ条件

- [ ] HTTPS以外のApplication Accessを安全にRedirectまたは拒否できる
- [ ] TLS設定と更新手順を実装担当以外が確認できる
- [ ] 外部Resource作成前に対象、設定、送信データの承認記録を確認できる

## 検証

- [ ] CaddyとReverse Proxyの構成検査
- [ ] HTTP拒否またはRedirectのTest
- [ ] TLS更新手順の確認

## 実装メモ

親チケットの一台VPS構成を直接表現し、Cluster用の抽象化や未承認の外部接続を追加しない。
