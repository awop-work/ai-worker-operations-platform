# AWOP Production Deploy

Web と Control Plane はそれぞれ、`develop` への PR マージで Staging に、`main` への PR マージで Production に配布する。Web は両環境とも Next.js のビルドを使う。

## Staging の配置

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

## Production deploy の準備状態

Production の配布元は次の `main` ブランチとする。

- `awop-work/awop-web:main`
- `awop-work/awop-control-plane:main`

中央ワークフローは通知元リポジトリとマージコミットの SHA を受け取り、該当するコンポーネントを配布する。既存の通知に `target` が含まれる場合は通知元との一致を確認する。

Production と Staging のホストは、それぞれの GitHub Environment の配布先設定で指定する。各ホストで同じポート、ディレクトリ構成、systemd のサービス名を使うため、両環境を並行運用するときは同じサービス実体を配布先に指定しない。

Web ReleaseはNode.jsを同梱し、Control Plane ReleaseはRustの実行ファイルとSQL Migrationを同梱する。[Stagingと共通の配布物](../staging/README.md#release-payload)

Production 用に 3100/3101、`/opt/awop-production`、`awop-production-*` service、2つ目の DB は作らない。

## 有効化 Gate

Production workflow はコードを main に置いても、Repository variable

```text
AWOP_PRODUCTION_DEPLOY_ENABLED=true
```

が設定されるまで build / deploy job を実行しない。

未設定または `true` 以外では Production deploy は skip する。

このvariableは、対象環境の本番配布が承認されてから設定する。

## Rust Control Plane の配布

`awop-control-plane` の PR を `main` にマージすると、中央の `Deploy Production` がそのマージコミットをチェックアウトし、Rust 版を Linux amd64 向けにビルドして配布する。Staging の配布履歴にかかわらず、配布記録の `builtFromCommit` にビルド元の SHA が残る。初回切替には下記の受付停止と排出が必要になる。

業務ライブラリ分離後のコミットでは、Stagingと同じく、ビルド対象コミットに同梱された業務ライブラリの固定版を使う。 [Control Planeのビルド入力](../staging/README.md#control-plane-deploy)

配布用の self-hosted Runner には rustup と Rust 1.99.1 を用意する。最初の旧版→Rust 切替の前に、受付停止に対応した旧版と、このリポジトリの service unit を先に導入する。運用者が対象 Runner を PAUSED にし、Control Plane ホストで次の空ファイルを作ると、旧版・Rust 版とも新しい実行を受け付けなくなる。実行中の指示の取得、安全処理、結果の返送は続く。

```sh
sudo install -o root -g root -m 0644 /dev/null /etc/awop/hold-new-executions
```

旧サービスの `/api/health` が `X-AWOP-Admission: held` を返すのは、ファイルを認識し、開始済みの受付処理が終わった時点。配布スクリプトはこの応答と `awop-db check-drain-local` の成功を確認してからサービス停止・SQL 適用・リンク切替に進む。移行前の旧版がこの応答に未対応なら、切替は保留される。切替後も同じファイルを保持し、新サービスの応答を確認する。切戻しでも受付と DB の残件を再検査する。対象版、DB、ヘルスチェックの確認が済んだら、運用者が `sudo unlink /etc/awop/hold-new-executions` で受付を再開し、対象 Runner の稼働状態を戻す。

Rust 版から Rust 版への通常更新では、配布処理が `/etc/awop/hold-new-executions.deploy` に自身の run と attempt を記録して新規受付を停止する。排出を確認して更新し、DB とヘルスチェックの成功後に自身のファイルだけを解除する。運用者の受付停止は独立して維持する。前回の `.deploy` が残っている場合は次の配布を停止する。記録された試行の結果、稼働版、DB、受付状態を照合してから運用者が解除する。

## Application Repository 側

`awop-web` と `awop-control-plane` は、それぞれ `main` へのマージで中央の `Deploy Production` にリポジトリ名とマージ SHA を通知する。Web の事前検査では、配布先で `awop-web` ユーザーが `/etc/awop/web.env` を読み取れることを確認する。

## 既存 Staging ホストを Production 専用に転用する場合

以下はホスト用途を変更する場合の作業である。通常の `main` マージでは、稼働中の Staging の配布とルートを維持する。

1. Staging deploy を停止する。
2. Production 用 GitHub Environment / Secrets を設定する。
3. VPS の `APP_BASE_URL` を `https://awop.app` へ変更する。
4. `AWOP_AUTH_HMAC_ENVIRONMENT=production` へ変更する。
5. GitHub OAuth App / callback URL を Production 用へ変更する。
6. Caddy / DNS / TLS を `awop.app` へ向ける。
7. Repository variable `AWOP_PRODUCTION_DEPLOY_ENABLED=true` を設定する。
8. Application Repository の切替PRを merge する。
9. 本番配布の承認後、対象アプリの PR を `main` にマージし、配布の完了後に Smoke Test を行う。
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

Control Planeの切戻し候補は、直前に配布が成功したRust Releaseに限る。配布記録と現在のDBとの互換性を確認し、候補Releaseの `awop-db` で移行履歴を照合する。条件を満たした場合はアプリケーションのリンクだけを切り戻す。判断と停止条件は[障害時の復旧手順](../../docs/dev/rollback-recovery-decision.md)を参照する。
