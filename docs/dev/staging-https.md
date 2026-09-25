# Staging HTTPS入口

この文書と `deployment/staging/Caddyfile` は、外部VPS、Domain、DNS、TLS
Resourceへ接続しないローカル準備物である。実Stagingの構築完了や外部承認の代替にはしない。

## 構成

- CaddyがHTTP入口を受け、`308`で同じHostのHTTPSへRedirectする。
- CaddyがHTTPSを終端し、`127.0.0.1:3000`のNext.js ApplicationへReverse Proxyする。
- 実Stagingの公開Hostは`stg.awop.app`とし、実環境では`STAGING_DOMAIN=stg.awop.app`を使用する。`STAGING_DOMAIN`は非秘密のHost名であり、Credentialを設定ファイルへ保存しない。
- テンプレートは `tls internal` を使う。これは外部ACMEへ接続しないローカル検査用のTLSである。
- PostgreSQL、Artifact Volume、Controllerの公開設定はこのTicketの対象外であり、Caddyの公開先へ直接指定しない。

## ローカル構成検査

ローカルでCaddyを導入済みの場合だけ、予約済みの検査Hostを使って構文を確認する。

```sh
STAGING_DOMAIN=staging.invalid caddy validate \
  --config deployment/staging/Caddyfile \
  --adapter caddyfile
```

`staging.invalid`はローカル構文検査専用であり、実Staging Hostとして使用しない。検査は設定の構文確認であり、VPS、DNS、ACME、Application、Databaseへ接続しない。Caddyが利用できない環境では、専用Unit Testの静的検査を実行する。

## HTTP拒否またはRedirectの確認

外部接続が承認された後に限り、対象Hostへ次の確認を行う。ローカル準備中は実行しない。

```sh
curl --silent --show-error --output /dev/null --write-out '%{http_code}\n' \
  --max-redirs 0 "http://${STAGING_DOMAIN}/health"
```

期待値は `308` であり、HTTPのApplication応答を直接返さない。HTTPS側は、承認済みHostに対してだけApplicationの健康確認を行う。

## TLS更新手順

1. 対象VPS、Domain、DNS、設定変更、送信Data、費用、副作用、Rollback方法について個別明示承認を記録する。
2. `STAGING_DOMAIN=stg.awop.app`であること、`stg.awop.app`のDNSが対象VPSを指すこと、80/443の到達条件、Caddyの永続Storageを確認する。
3. 実Stagingへ切り替えるときだけ `tls internal` を削除し、CaddyのAutomatic HTTPSに証明書の取得・更新を任せる。証明書や秘密鍵をRepositoryへ保存しない。
4. 承認済み環境で `caddy validate --config deployment/staging/Caddyfile --adapter caddyfile` を実行し、成功後に `caddy reload --config deployment/staging/Caddyfile --adapter caddyfile` を実行する。
5. HTTPS応答、HTTPからの `308` Redirect、証明書の有効期限、Caddyの更新ログを確認する。Caddyの自動更新を妨げるDNS・80/443到達性の異常は修正前に新しい外部設定変更承認を確認する。
6. 更新失敗時は現行の有効な証明書を削除せず、ログと到達性を確認してから承認済みRollbackを行う。手動で証明書ファイルを生成・配置しない。

## 外部操作前の承認確認項目

実Resourceへ接続または変更する前に、Coordinatorは次を確認して記録する。

- B-07のVPS構成、価格、国内Data配置、Domain条件が購入・契約直前の確認値と一致している。
- 対象Resource（VPS、Domain、DNS、TLS）と変更する設定が特定されている。
- 送信Dataの範囲（この入口ではHTTP request/responseとTLS管理Metadata）と送信先が特定されている。
- 費用、更新、外部設定変更、証明書更新失敗時の副作用とRollbackが確認されている。
- 上記に対する個別明示承認があり、承認がない場合は接続、Credential発行、Data送信、Resource作成を開始しない。

この確認を完了するまで、テンプレートの`staging.invalid`検査以外を実Staging受入として扱わない。実Staging受入では`stg.awop.app`以外のHostを代替採用せず、変更する場合は構成Decisionを更新する。
