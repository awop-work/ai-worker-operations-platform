# AWOP-10-01: Staging、Caddy、TLS

- 状態：TODO
- 優先度：P0
- 見積もり：8人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1
- 対応AC：Release Readiness
- 依存：AWOP-01-01、B-07
- 子チケット：AWOP-10-10、AWOP-10-11

## 子チケット

- [AWOP-10-10: Staging基盤とHTTPS入口](./AWOP-10-10-staging-https-entry.md)
- [AWOP-10-11: Staging Application・DB・Artifact配置](./AWOP-10-11-staging-services.md)

親チケットはB-07承認値の確認、外部Resource作成に対する個別の明示承認、二つの子チケットの完了後にRelease Readinessの受け入れ条件を確認して完了とする。B-07の承認だけでは契約、購入、Resource作成、Credential発行、Data Uploadを実行しない。

## 目的

本番候補と同じ構成で、Web、Controller、DB、Artifactを早期に検証できるStagingを作る。

## 対象

- [ ] B-07承認済みのKAGOYA CLOUD VPS Ubuntu Server 24.04 LTS、2 vCPU、2 GB memory、NVMe SSD 200 GBを前提に、Caddy、TLS、Reverse Proxyを設定する
- [ ] Next.js、Workflow Controller、PostgreSQL、Artifact Volumeを配置する
- [ ] DBとArtifactをInternetへ直接公開しない

## 対象外

- 複数VPS、複数Active Controller、Kubernetes
- B-07の承認だけを根拠に、契約、購入、VPS、Domain、DNS、TLSその他の外部Resourceを作成すること

## 受け入れ条件

- [ ] HTTPS以外のApplication Accessを安全にRedirectまたは拒否する
- [ ] Controllerを一台だけActiveにできる
- [ ] 外部Resource作成前に、B-07の構成・価格・Data配置・Domain条件と、対象、設定、送信Data、費用、副作用の個別承認を確認する

## 検証

- [ ] 構成検査
- [ ] TLS更新手順の確認
- [ ] DBとArtifactの非公開確認

## 実装メモ

一台のVPS構成を直接表現し、Cluster用の抽象化を追加しない。

## B-01反映

- B-01 Revision 1は`APPROVED`。Production originは`https://awop.app`、TLSのDomainは`awop.app`とする。
- Stagingの公開Hostは`stg.awop.app`とする。Productionの同一Origin要件は`awop.app`に適用し、`stg.awop.app`はProduction切替前の検証環境として分離する。
- Caddyは`awop.app`でTLSを終端し、Landing、Login、認証後の画面を同一Origin配下のRouteへ転送する。別Application subdomainは初期リリースに設けない。
- `awop.app`の取得可否と価格は契約時にRegistrarで再確認する。B-07 Revision 1により、RegistrarはPorkbun LLC、登録は1年単位とする。購入直前に登録可能、非Premium、初年度8.75 USD以下、更新・移管14.93 USD以下を確認し、一つでも満たさなければ購入せずB-01とB-07を`OPEN`へ戻す。
- 承認Evidenceは`implementation-tasks/13-decisions/tickets/AWOP-13-13-b01-service-domain-decision.md`と`implementation-tasks/13-decisions/open-decisions.md`のB-01承認履歴を参照する。

## B-07反映

- 初期VPSはKAGOYA CLOUD VPSのUbuntu Server 24.04 LTS、2 vCPU、2 GB memory、NVMe SSD 200 GB、日額28円、月額上限770円の日額・月額契約とする。Application、PostgreSQL、Artifact VolumeのData配置国は日本であり、契約直前に価格・構成・国内配置を再確認する。
- `AWOP-10-08`で2 GBが不合格の場合はB-04のQuotaを変えず、同じKAGOYA CLOUD VPSの4 vCPU、4 GB memory、NVMe SSD 600 GB、日額63円、月額上限1,760円へ変更して再検証する。4 GB不合格または安全な変更不可ならB-07を`OPEN`へ戻す。
- Domainは自動更新、Registrar Lock、2要素認証を有効にし、RegistrarとAuthoritative DNSを固定結合せずAuthorization Codeを取得できる契約を維持する。実契約、DNS設定、TLS証明書取得は別途明示承認後に行う。
- B-07で承認した条件が確認できない、または個別承認がない場合は外部Resourceを作成せず、外部接続・Credential発行・Data送信を開始しない。

## Coordinator Review (2026-08-26)

Human Gateで、Staging／本番候補のHTTPS入口はCaddyを採用することを確定した。単一VPS上でCaddyがTLS終端、証明書の取得・更新、HTTPからHTTPSへのRedirect、Next.jsへのReverse Proxyを担当し、Next.jsはlocalhostで単一Processとしてsystemd管理する。Nginx、custom server、Cluster用の抽象化は追加しない。

この記録は構成方針の確定であり、Staging Hostを`stg.awop.app`とすることを含む。外部VPS、Domain、DNS、TLS証明書、GitHub、Secretへ接続またはResource作成を行ったものではない。B-07 Revision 1の選択条件は確定済みだが、契約、購入、外部Resource作成、Credential発行、Staging設定、Data送信は個別明示承認がないため未実行である。AWOP-10-10／AWOP-10-11の開始条件は、各Ticketの正式依存と`EXECUTION_ORDER.md`の既存のStaging開始Gate／子チケットGateに従う。
