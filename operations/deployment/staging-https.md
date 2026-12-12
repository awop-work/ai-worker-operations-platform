# Staging HTTPS入口

Stagingの公開入口は `stg.awop.app` のCaddyが担当する。TLSを終端し、APIを `127.0.0.1:3001` のControl Planeへ、Webを `127.0.0.1:3000` へ振り分ける。Stagingのアクセス制限と配布時のVPS内からのHTTPS確認は、[Staging配布手順](https://github.com/awop-work/awop-ops/blob/main/deployment/staging/README.md#vps側で必要な手動設定)に従う。

Caddy設定を検査・更新する前に、承認済みの対象ホストで `caddy.service` の起動設定を読み取り、実際に使用している設定ファイルと読み込むスニペットを確認する。

## HTTP拒否またはRedirectの確認

外部接続が承認された後に限り、対象Hostへ次の確認を行う。ローカル準備中は実行しない。

```sh
curl --silent --show-error --output /dev/null --write-out '%{http_code}\n' \
  --max-redirs 0 "http://stg.awop.app/api/health"
```

期待値は `308` であり、HTTPのApplication応答を直接返さない。HTTPS側は、承認済みHostに対してだけApplicationの健康確認を行う。

## TLS更新手順

1. 対象VPS、Domain、DNS、設定変更、送信Data、費用、副作用、Rollback方法について個別明示承認を記録する。
2. `STAGING_DOMAIN=stg.awop.app`であること、`stg.awop.app`のDNSが対象VPSを指すこと、80/443の到達条件、Caddyの永続Storageを確認する。
3. 現行の証明書管理方法、Caddy設定、アクセス制限を確認し、変更前に復旧用の設定を確保する。証明書と秘密鍵はホスト側で管理する。
4. 稼働中のサービスと同じEnvironmentFile、設定形式、import先で変更候補を検証する。検証成功後に対象サービスのreload手順で反映する。
5. HTTPS応答、HTTPからの `308` Redirect、証明書の有効期限、Caddyの更新ログを確認する。Caddyの自動更新を妨げるDNS・80/443到達性の異常は修正前に新しい外部設定変更承認を確認する。
6. 更新失敗時は現行の有効な証明書を削除せず、ログと到達性を確認してから承認済みRollbackを行う。手動で証明書ファイルを生成・配置しない。

## 外部操作前の承認確認項目

実Resourceへ接続または変更する前に、Coordinatorは次を確認して記録する。

- B-07のVPS構成、価格、国内Data配置、Domain条件が購入・契約直前の確認値と一致している。
- 対象Resource（VPS、Domain、DNS、TLS）と変更する設定が特定されている。
- 送信Dataの範囲（この入口ではHTTP request/responseとTLS管理Metadata）と送信先が特定されている。
- 費用、更新、外部設定変更、証明書更新失敗時の副作用とRollbackが確認されている。
- 上記に対する個別明示承認があり、承認がない場合は接続、Credential発行、Data送信、Resource作成を開始しない。

実Stagingの判定は `stg.awop.app` を対象に行う。公開Hostを変更する場合は構成Decisionを更新する。
