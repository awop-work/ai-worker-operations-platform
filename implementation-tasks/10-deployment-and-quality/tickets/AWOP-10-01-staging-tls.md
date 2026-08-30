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

親チケットはB-07承認、外部Resource作成許可、二つの子チケットの完了後にRelease Readinessの受け入れ条件を確認して完了とする。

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

## B-01反映

- B-01 Revision 1は`APPROVED`。Production originは`https://awop.app`、TLSのDomainは`awop.app`とする。
- Caddyは`awop.app`でTLSを終端し、Landing、Login、認証後の画面を同一Origin配下のRouteへ転送する。別Application subdomainは初期リリースに設けない。
- `awop.app`の取得可否と価格は契約時にRegistrarで再確認する。B-07の外部Resource、契約先、料金、Data地域、Backup先は未承認のまま維持する。
- 承認Evidenceは`implementation-tasks/13-decisions/tickets/AWOP-13-13-b01-service-domain-decision.md`と`implementation-tasks/13-decisions/open-decisions.md`のB-01承認履歴を参照する。

## Coordinator Review (2026-08-26)

Human Gateで、Staging／本番候補のHTTPS入口はCaddyを採用することを確定した。単一VPS上でCaddyがTLS終端、証明書の取得・更新、HTTPからHTTPSへのRedirect、Next.jsへのReverse Proxyを担当し、Next.jsはlocalhostで単一Processとしてsystemd管理する。Nginx、custom server、Cluster用の抽象化は追加しない。

この記録は構成方針の確定であり、外部VPS、Domain、DNS、TLS証明書、GitHub、Secretへ接続またはResource作成を行ったものではない。B-07承認、外部Resource作成許可、awop.appのRegistrar契約とStaging設定は未確定である。AWOP-10-10／AWOP-10-11の開始条件は、各Ticketの正式依存と`EXECUTION_ORDER.md`の既存のStaging開始Gate／子チケットGateに従う。
