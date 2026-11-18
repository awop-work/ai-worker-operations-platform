# AWOP Production Deploy

Production deploy の実装を先に main へ配置するが、現在の Staging 環境は切替日までそのまま運用する。

## 現在の運用

```text
develop
  ↓ merge
Deploy Staging
  ↓
現在のVPS
  ├─ /opt/awop
  ├─ /etc/awop
  ├─ /var/lib/awop
  ├─ awop-web.service
  ├─ awop-control-plane.service
  ├─ Web           127.0.0.1:3000
  └─ Control Plane 127.0.0.1:3001
       ↓
   https://stg.awop.app
```

#244 を merge しても、この Staging deploy 経路は停止・変更しない。

## Production deploy の準備状態

Production の Source of Truth は将来の切替後に次の main branch とする。

- `awop-work/awop-web:main`
- `awop-work/awop-control-plane:main`

Production deploy は現在の Staging deploy と同じ Build / Preflight / Migration / Artifact / Health Check / Rollback の仕組みを使い、同じ VPS・同じ配置先を Production として昇格する。

Node.js も Staging と同様に各 Application Release に同梱する。Version の決定、検証、旧 Release への復旧時の扱いは [Staging の Release payload](../staging/README.md#release-payload) を参照する。

Production 用に 3100/3101、`/opt/awop-production`、`awop-production-*` service、2つ目の DB は作らない。

## 有効化 Gate

Production workflow はコードを main に置いても、Repository variable

```text
AWOP_PRODUCTION_DEPLOY_ENABLED=true
```

が設定されるまで build / deploy job を実行しない。

未設定または `true` 以外では Production deploy は skip する。

この variable は切替作業を開始するときだけ設定する。#244 の merge 時点では設定しない。

## Application Repository 側

`awop-web` と `awop-control-plane` の `main merge -> Deploy Production dispatch` 変更は、切替用PRとして別に保持する。

- awop-web #39
- awop-control-plane #133

これらは切替日まで merge しない。

## Production 切替時

切替時は次の順で実施する。

1. Staging deploy を停止する。
2. Production 用 GitHub Environment / Secrets を設定する。
3. VPS の `APP_BASE_URL` を `https://awop.app` へ変更する。
4. `AWOP_AUTH_HMAC_ENVIRONMENT=production` へ変更する。
5. GitHub OAuth App / callback URL を Production 用へ変更する。
6. Caddy / DNS / TLS を `awop.app` へ向ける。
7. Repository variable `AWOP_PRODUCTION_DEPLOY_ENABLED=true` を設定する。
8. Application Repository の切替PRを merge する。
9. Production deploy を実行し、Smoke Testする。
10. 最後に Basic 認証 / IP 制限を解除する。
11. Production確認後に `stg.awop.app` の旧routeを停止する。

Caddy の Production route は現在の loopback port を使用する。

```caddyfile
awop.app {
    handle /api/* {
        reverse_proxy 127.0.0.1:3001
    }
    handle {
        reverse_proxy 127.0.0.1:3000
    }
}
```

## 検証

Staging と Production の両方の配置契約を検査する。

```sh
npm run check:deployment
npm run test:deployment
```

現在の Staging 手動 deploy は引き続き利用できる。

```sh
npm run deploy:staging
npm run deploy:staging:web
npm run deploy:staging:control-plane
```

Production の手動 dispatch は実装済みだが、有効化Gateが false の間は deploy job が実行されない。

```sh
npm run deploy:production
npm run deploy:production:web
npm run deploy:production:control-plane
```
