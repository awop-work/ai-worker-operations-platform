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

#244 を merge しても、この Staging deploy 経路は停止・変更しない。

## Production deploy の準備状態

Production の配布元は次の `main` ブランチとする。

- `awop-work/awop-web:main`
- `awop-work/awop-control-plane:main`

Production と Staging のホストは、それぞれの GitHub Environment の配布先設定で指定する。各ホストで同じポート、ディレクトリ構成、systemd のサービス名を使うため、両環境を並行運用するときは同じサービス実体を配布先に指定しない。

Webと旧Control PlaneのReleaseにはStagingと同じ方法でNode.jsを同梱する。Runtimeの検証と旧Releaseへの復旧条件は [StagingのRelease payload](../staging/README.md#release-payload) を参照する。

Production 用に 3100/3101、`/opt/awop-production`、`awop-production-*` service、2つ目の DB は作らない。

## 有効化 Gate

Production workflow はコードを main に置いても、Repository variable

```text
AWOP_PRODUCTION_DEPLOY_ENABLED=true
```

が設定されるまで build / deploy job を実行しない。

未設定または `true` 以外では Production deploy は skip する。

この variable は切替作業を開始するときだけ設定する。#244 の merge 時点では設定しない。

## Rust Control Plane の昇格

`awop-control-plane` の Actions 変数 `AWOP_PRODUCTION_RUST_CONTROL_PLANE` を `true` にすると、`main` への PR マージで中央の `Deploy Production` が起動し、Rust 版を昇格する。中央の `AWOP_PRODUCTION_DEPLOY_ENABLED=true` も必要になる。初回は下記の受付停止と排出を先に済ませる。G2 までは、未設定または `false` で TypeScript 版を選べる。Staging のランタイムは独立して設定する。

自動昇格は `main` 先端のマージ結果と全ファイルの Git ツリーが一致する、成功済みの Rust Staging 配布を探す。squash や merge でコミット ID が変わっても同じ成果物を使い、両方のコミットを配布記録から追跡できる。Staging が未完了、成果物が期限切れ、内容が異なる、または `main` が次のマージに進んだ場合、この通知による昇格は停止する。対象が `main` 先端であれば、Staging 成功後に同じマージの通知を再実行できる。

手動で昇格する場合は、中央の `Deploy Production` に `target=control-plane` と成功した `Deploy Staging` の run ID を `staging_rust_run` として渡す。検索用の記録を導入する前の成果物も、有効期限内なら run ID で指定できる。

ProductionではStagingが保存したアーカイブとunitを再利用し、成功記録のrun・attempt・commit・artifact digestを照合する。Production用manifestと実行記録には昇格元のRelease IDとrun・attemptを残す。Productionの事前検査、マイグレーション再照合、起動後のDBとHealthの確認、既存の有効化Gateは引き続き適用する。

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

Rust 版の稼働後に旧 Control Plane へ戻す場合も、運用者は新規受付を停止し、受付停止に対応した保存済みの旧版を選ぶ。配布スクリプトは現在の Rust 版の `awop-db` で旧版の移行履歴と残件を照合する。未適用の移行、履歴の不一致、処理残件があれば旧版への切替を保留する。切戻しはアプリケーションだけを切り替え、Prisma の migration 適用は実行しない。
