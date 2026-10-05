# AWOP Production Deploy

現在 Staging として稼働している VPS 上の AWOP 環境を、その実体を増やさず Production へ昇格する。

## 構成

```text
feature / fix
    ↓ PR
develop
    ↓ 開発・検証
    ↓ PR
main
    ↓ merge
Application Repository の dispatch
    ↓
ai-worker-operations-platform / Deploy Production
    ↓
現在の VPS・現在の配置先
    ├─ Web           127.0.0.1:3000
    ├─ Control Plane 127.0.0.1:3001
    ├─ /opt/awop
    ├─ /etc/awop
    ├─ /var/lib/awop
    ├─ awop-web.service
    └─ awop-control-plane.service
         ↓
     https://awop.app
```

Production 用に 3100/3101、`/opt/awop-production`、`awop-production-*` service、2つ目の DB を新設しない。現在の Staging 環境そのものを Production として扱う。

## Deploy source

Production の Source of Truth は次の main branch とする。

- `awop-work/awop-web:main`
- `awop-work/awop-control-plane:main`

各 Application Repository で PR が main へ merge されたとき、中央の `Deploy Production` workflow を dispatch する。develop への merge では Production deploy を行わない。

中央 workflow は通知元 Repository の exact merged commit SHA を使い、対象 component だけを Build / Preflight / Deploy する。手動実行では Web / Control Plane / both を選択できる。

## 既存 Deploy 機構

現在の Staging deploy で使用している self-hosted Runner、Linux amd64 Docker build、Build 前 preflight、Prisma Migration 検査、Artifact checksum、component 単位 deploy、release symlink 切替、systemd restart、Health Check、安全停止、互換 rollback、Evidence、cleanup をそのまま Production に昇格する。

配置先は変えず、環境識別、Source branch、公開 Origin、GitHub Environment / Secret 名を Production へ変更する。

## GitHub 設定

中央 Repository に GitHub Environment `production` を用意する。

- `AWOP_SOURCE_READ_TOKEN`
- `AWOP_PROTOCOL_DEPLOY_KEY`
- `AWOP_PRODUCTION_HOST`
- `AWOP_PRODUCTION_SSH_PRIVATE_KEY`
- `AWOP_PRODUCTION_KNOWN_HOSTS`

`AWOP_PRODUCTION_HOST` は現在 Staging deploy 先として使用している同じ VPS を指す。

Application Repository 側の中央 workflow dispatch 用 Secret は `AWOP_PRODUCTION_DISPATCH_TOKEN` とする。

## VPS の Production 昇格

原則として次の実体をそのまま使用する。

- `/opt/awop`
- `/etc/awop`
- `/var/lib/awop`
- `awop-web.service`
- `awop-control-plane.service`
- Web port `3000`
- Control Plane port `3001`
- 現在の PostgreSQL database / role

DB 名や role 名に Staging 由来の名前が残っていても、名前変更だけを目的とした DB 移行は Production 切替条件にしない。権限・接続先・Backup の正しさを優先する。

## Production 切替

公開前に少なくとも次を Production 値へ変更する。

- `APP_BASE_URL=https://awop.app`
- `AWOP_AUTH_HMAC_ENVIRONMENT=production`
- GitHub OAuth App / callback URL
- Session / OAuth / Runner 等の Production 用設定
- Caddy の `awop.app` route
- DNS / TLS
- Backup / Artifact の Production 運用設定

Caddy は `awop.app` を現在の loopback port へ向ける。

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

切替作業中は `awop.app` に一時的に Basic 認証 / IP 制限を残して Smoke Test してよい。Web、`/api/health`、OAuth、Session、Project 操作、Runner、Artifact、Migration / DB、Backup を確認した後に Production route の Basic 認証 / IP 制限を解除する。先に解除しない。

`stg.awop.app` の旧 route は Production 公開確認後に停止・削除する。

## Staging の扱い

切替後、現在の VPS 上には Production だけが存在する。develop は CI / Test による開発・検証 branch とし、この VPS へ deploy しない。

将来 Staging を再度用意する場合は Production と別環境として新設し、Production の DB、Secret、Artifact、service、port、deploy credential を共有しない。

## 手動 Deploy

```sh
npm run check:deployment
npm run test:deployment
npm run deploy:production
```

component 単位:

```sh
npm run deploy:production:web
npm run deploy:production:control-plane
```
