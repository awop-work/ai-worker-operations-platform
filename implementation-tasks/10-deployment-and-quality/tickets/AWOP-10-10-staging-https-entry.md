# AWOP-10-10: Staging基盤とHTTPS入口

- 状態：IN_PROGRESS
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
- [ ] 承認済みの実環境または同等の実行環境でTLS設定とHTTPからHTTPSへのRedirectまたは拒否を検証する
- [x] TLS更新手順と構成検査の記録形式を用意する（実環境での検証完了を意味しない）

## 対象外

- Next.js、Controller、PostgreSQL、Artifact Volumeの配置
- B-07承認だけを根拠にした外部Resource作成、契約、支払い、Credential発行、Data送信
- 複数VPS、複数Active Controller、Kubernetes

## 受け入れ条件

- [ ] 承認済みのStagingでHTTPS以外のApplication Accessを安全にRedirectまたは拒否できる
- [ ] 承認済みのStagingでTLS設定と更新手順を実装担当以外が確認できる
- [ ] 外部Resource作成前に、B-07の構成・価格・Data配置・Domain条件と、対象、設定、送信Data、費用、副作用の個別承認記録を確認できる

## 検証

- [ ] CaddyとReverse Proxyの構成検査
- [ ] HTTP拒否またはRedirectの実環境Test
- [ ] TLS更新手順の実環境確認

Ubuntu Server上の実構築とCaddy実構文検査は、外部環境／CLI未提供のため未実施とし、Staging統合Gateへdeferする。

## ローカル準備Evidence（Coordinator確認）

- [x] Credentialなしの`deployment/staging/Caddyfile`テンプレートを作成した。
- [x] `docs/dev/staging-https.md`へ、構成確認、HTTP→HTTPS、TLS更新、外部操作前の承認確認手順を記録した。
- [x] 設定と手順の静的・ローカル検査を実行した。
- ローカル準備は正式なStaging受入の代替ではない。Caddy実構文検査、実HTTP／HTTPS Redirect、TLS証明書取得・更新、W25ローカルStaging Gate、および対象・設定・送信Dataの個別承認は未確認であるため、元の受け入れ条件と検証項目は未完了のまま`IN_PROGRESS`とする。

## PR #84 Review Follow-up

レビューで、正式なW25ローカルStaging Gateおよび実Caddy／実HTTP・HTTPS検証前に本Ticketを`DONE`としていたことを確認した。ローカル準備の成果物は保持するが、AWOP-10-10の実環境受入は完了扱いに戻さず、AWOP-10-11の依存解放も行わない。外部VPS／Domain／DNS／TLS操作、Resource作成、Data送信は実施していない。

## 進捗更新（2026-09-06）

- 現在状態：`IN_PROGRESS`
- 完了済み：CredentialなしのCaddyfile、TLS／Reverse Proxy手順書、承認確認項目、静的・ローカル検査。これらはPR #84のローカル準備Evidenceとして確認済みである。
- 未完了：W25ローカルStaging Gate（Web／Controller／PostgreSQL／Artifact接続、DB Migration／reset／代表Integration、Local Runner／Git／UI代表経路、必要なCheck）、Ubuntu 24.04上のCaddy／Reverse Proxy実構築、Caddy実構文検査、実StagingのHTTP→HTTPS検証、TLS証明書取得・更新確認、個別明示承認の記録。
- 現時点でAWOP-09-11、AWOP-12-04、AWOP-12-06はいずれも`TODO`であり、W25 Gateは未成立である。AWOP-10-11はAWOP-10-10完了まで`BACKLOG`のままとする。
- 外部VPS／Domain／DNS／TLS操作、Resource作成、Credential発行、Data送信、外部設定変更は今回も実施していない。Gateと対象・設定・送信Dataの個別承認が揃った後に、承認範囲だけを実施し、EvidenceをCoordinatorが確認する。

## 実装メモ

親チケットの一台VPS構成を直接表現し、Cluster用の抽象化や未承認の外部接続を追加しない。初期VPSはKAGOYA CLOUD VPSの2 vCPU、2 GB memory、NVMe SSD 200 GBとし、契約直前にUbuntu Server 24.04 LTS、価格、国内Data配置を再確認する。`awop.app`はPorkbun LLCの1年登録条件と購入直前の登録可能性・非Premium・価格Gateを確認する。B-07の承認は実際の契約やResource作成の許可を含まない。
