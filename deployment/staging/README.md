# AWOP Staging Deploy

Staging Deployの入口と実Deploy処理はこのRepositoryに集約する。VPS自身はGitHubへ接続せず、既存self-hosted Runner上のDockerでLinux amd64 Buildを行い、対象ApplicationだけをKAGOYA VPSへ転送する。

## Deploy source

Stagingは次の2 branchだけをSource of Truthとする。

- `awop-work/awop-web:develop`
- `awop-work/awop-control-plane:develop`

各Application RepositoryでPRが`develop`へmergeされると、そのRepositoryのWorkflowが中央の`Deploy Staging` Workflowをdispatchする。中央Workflowは通知元RepositoryだけをBuild・Deployし、もう一方のApplicationは再Build・再起動しない。

- `awop-web:develop` merge → WebだけDeploy
- `awop-control-plane:develop` merge → Control PlaneだけDeploy

Trigger元Repositoryはmergeされたexact SHAを使い、そのfull SHAをRelease manifestへ固定する。

## 手動Deploy

GitHub CLIを認証済みにして中央Repositoryから実行する。

対象を省略した場合はWebとControl Planeをcomponent単位で順にDeployする。

```sh
npm run check:deployment
npm run deploy:staging
```

片方だけDeployする場合は対象を指定する。

```sh
npm run deploy:staging:web
npm run deploy:staging:control-plane
```

または、

```sh
npm run deploy:staging -- web
npm run deploy:staging -- control-plane
```

対象指定なしの手動Deployでも、WebとControl Planeを同一Releaseとしてまとめて切り替えることはせず、それぞれ独立したartifact、symlink切替、service restart、Health Checkとして処理する。

## 自動Deploy

`awop-web`または`awop-control-plane`で、PRが`develop`へmergeされたときだけ中央Workflowをdispatchする。Source Repository側はDeploy処理を持たず、次の二値だけを中央へ渡す。

- mergeされたRepository名
- merge commitのfull SHA

Direct pushはこの通知WorkflowのTriggerにしない。通常運用では`develop`をPR経由に制限する。

## Component境界

### Web Deploy

1. `awop-web`だけcheckoutする。
2. Linux amd64で`npm ci`とBuildを実行する。
3. Web artifactだけをVPSへ転送する。
4. `/opt/awop/releases/web-<sha>`へ展開する。
5. `/opt/awop/web`だけ切り替える。
6. `awop-web.service`だけrestartする。
7. `127.0.0.1:3000`と`https://stg.awop.app/`を確認する。

Control Plane、Prisma Migration、`awop-control-plane.service`には触れない。

### Control Plane Deploy

1. `awop-control-plane`だけcheckoutする。
2. Linux amd64で`npm ci`とBuildを実行する。
3. Control Plane artifactだけをVPSへ転送する。
4. 必須設定・SecretとMigration状態を検査する。
5. Prisma Migrationを適用する。
6. `/opt/awop/releases/control-plane-<sha>`へ展開し、`/opt/awop/control-plane`だけ切り替える。
7. `awop-control-plane.service`だけrestartする。
8. local/public `/api/health`とMigration状態を再確認する。

Webと`awop-web.service`には触れない。

Migration、起動、Healthの失敗時にReset、Migration編集、自動Rollbackは行わない。

## Release artifact

各Deployは対象Applicationだけを次の4ファイルへまとめ、さらに1つの`release-bundle.tar.gz`としてGitHub Actions Artifactへ渡す。

- `application.tar.gz`
- `service.unit`
- `release-manifest.json`
- `SHA256SUMS`

Release manifestには対象component、Repository、branch、full commit SHA、Workflow Runを記録する。

## CI cleanup

self-hosted RunnerへCIの実行状態を残さないため、各componentのBuild／Package／Verify用Docker containerにはRun固有名を付け、Job終了時に`if: always()`でそのRunが作成したcontainerだけを`docker rm -f`する。通常終了時は各`docker run --rm`でも削除し、失敗・cancel時の明示cleanupを追加で行う。

同時にProtocol一時Credential、Release build／artifact、Deploy download／展開directoryを削除する。共有Runner上の他Projectへ影響する`docker container prune`や`docker system prune`は実行しない。Node Linux imageは次回Buildのcacheとして保持する。

## GitHub側で必要な手動設定

### ai-worker-operations-platform

Repository Actions Secrets:

- `AWOP_SOURCE_READ_TOKEN`: `awop-work/awop-web`と`awop-work/awop-control-plane`だけにContents readを持つfine-grained token
- `AWOP_PROTOCOL_DEPLOY_KEY`: Protocol repositoryをread-onlyで取得できるDeploy Keyのprivate key

GitHub Environment `staging` Secrets:

- `AWOP_STAGING_HOST`: KAGOYA Staging VPSのPublic IPv4またはSSH host
- `AWOP_STAGING_SSH_PRIVATE_KEY`: Staging Deploy専用SSH private key
- `AWOP_STAGING_KNOWN_HOSTS`: fingerprint確認済みのVPS SSH host keyをknown_hosts形式で記録した値

### awop-web / awop-control-plane

両Repositoryに同じSecret名を登録する。

- `AWOP_STAGING_DISPATCH_TOKEN`: 中央Repository `awop-work/ai-worker-operations-platform` のActions Workflow dispatchだけを許可するfine-grained token

Build／Deploy jobは既存の`self-hosted` Runnerを使う。Docker Desktopが起動可能であることと、そのRunnerの送信元Global IPがKAGOYA Security GroupのTCP/22許可元に含まれている必要がある。

## VPS側で必要な手動設定

Deploy専用SSH public keyを`ubuntu`の`authorized_keys`へ登録し、`sudo -n true`が成功することを確認する。GitHub用private key、PAT、Protocol Deploy KeyはVPSへ置かない。

Control Plane初回Deploy前に以下を用意する。

- `/etc/awop/control-plane.env`
- `/etc/awop/secrets/database-url`
- `/etc/awop/secrets/application-session-hmac.json`
- `/etc/awop/secrets/oauth-state-hmac.json`
- `/etc/awop/secrets/runner-device-hmac.json`
- `/etc/awop/secrets/confirmation-code-hmac.json`
- `/etc/awop/secrets/backup-encryption-key.json`

Web初回Deploy前には`/etc/awop/web.env`を用意する。

公開Health Gateを通す前に`stg.awop.app`のDNSとCaddyのpublic TLS設定を完了しておく。Stagingの外部Browser/UI利用者にはCaddyでIP allowlistとBasic認証を要求する。Runner APIは同じIP allowlistの内側でAWOP RunnerのBearer Credentialを使用し、Proxy Basic認証は重ねない。Deploy時のCaddy/TLS経路確認は`stg.awop.app`を`127.0.0.1:443`へresolveしてVPS内から行う。これによりCIへBasic認証Credentialを配布せず、外部Access制限を迂回しない専用loopback経路でReverse Proxyと証明書を確認する。
