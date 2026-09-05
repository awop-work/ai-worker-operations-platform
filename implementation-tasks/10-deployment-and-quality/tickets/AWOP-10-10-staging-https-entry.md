# AWOP-10-10: Staging基盤とHTTPS入口

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1
- 対応AC：Release Readiness
- 親チケット：AWOP-10-01
- 依存：AWOP-01-01、B-07

## Write Scope

- `deployment/staging/Caddyfile`（新規。外部Resourceへ接続せず、StagingのHTTPS入口とReverse Proxyを再現するためのCredentialなし設定テンプレート）
- `docs/dev/staging-https.md`（新規。Caddy構成、HTTP拒否またはRedirect、TLS更新手順、外部操作前の承認確認項目を記録する）
- `tests/unit/awop-10-10-staging-https-config.test.ts`（新規。設定テンプレートと手順の静的・ローカル検査）
- `implementation-tasks/summaries/AWOP-10-10/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

この実行単位は外部作業前のローカル準備に限定する。外部VPS／Domain／DNS／TLSへの接続、Resource作成、契約、支払い、Credential発行、Data送信、外部設定変更、既存Application／DB／Artifactの配置は行わない。`W25`のローカルStaging開始Gateと個別明示承認が未成立の間は、外部環境の受入完了を記録しない。

## 目的

承認済みのStaging環境で、B-07承認済みのKAGOYA CLOUD VPS Ubuntu Server 24.04 LTS、Caddy、TLS、Reverse Proxyの安全な入口を成立させる。

## 対象

- [ ] Ubuntu Server 24.04 LTS上にCaddyとReverse Proxyを設定する
- [x] TLS設定とHTTPからHTTPSへのRedirectまたは拒否を検証する
- [x] TLS更新手順と構成検査の記録形式を用意する

## 対象外

- Next.js、Controller、PostgreSQL、Artifact Volumeの配置
- B-07承認だけを根拠にした外部Resource作成、契約、支払い、Credential発行、Data送信
- 複数VPS、複数Active Controller、Kubernetes

## 受け入れ条件

- [x] HTTPS以外のApplication Accessを安全にRedirectまたは拒否できる
- [x] TLS設定と更新手順を実装担当以外が確認できる
- [x] 外部Resource作成前に、B-07の構成・価格・Data配置・Domain条件と、対象、設定、送信Data、費用、副作用の個別承認記録を確認できる

## 検証

- [ ] CaddyとReverse Proxyの構成検査
- [x] HTTP拒否またはRedirectのTest
- [x] TLS更新手順の確認

Ubuntu Server上の実構築とCaddy実構文検査は、外部環境／CLI未提供のため未実施とし、Staging統合Gateへdeferする。

## 実装メモ

親チケットの一台VPS構成を直接表現し、Cluster用の抽象化や未承認の外部接続を追加しない。初期VPSはKAGOYA CLOUD VPSの2 vCPU、2 GB memory、NVMe SSD 200 GBとし、契約直前にUbuntu Server 24.04 LTS、価格、国内Data配置を再確認する。`awop.app`はPorkbun LLCの1年登録条件と購入直前の登録可能性・非Premium・価格Gateを確認する。B-07の承認は実際の契約やResource作成の許可を含まない。
