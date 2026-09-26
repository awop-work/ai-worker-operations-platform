# AWOP Staging Deploy

Staging Deployの入口と実Deploy処理はこのRepositoryに集約する。VPS自身はGitHubへ接続せず、既存self-hosted Runner上のDockerでLinux amd64 Buildを行い、Web／Control PlaneのRelease artifactを作成してKAGOYA VPSへ転送する。

## Deploy source

Stagingは次の2 branchだけをSource of Truthとする。

- `awop-work/awop-web:develop`
- `awop-work/awop-control-plane:develop`

各Application RepositoryでPRが`develop`へmergeされると、そのRepositoryのWorkflowが中央の`Deploy Staging` Workflowをdispatchする。Trigger元Repositoryについてはmergeされたexact SHAを使い、もう一方はその時点の`develop`をcheckoutした後、両方のfull SHAをRelease manifestへ固定する。

`deployment/staging/release.json`にはRepository名と`develop` branchだけを持ち、latest `main`や任意branchをStaging Deployへ使わない。

Stagingへの自動DeployではMigrationを`expand-compatible`として扱う。直前Releaseが新Schemaで動作できない非互換Migrationは`develop`へmergeして自動Deployする対象にせず、通常Deployを止めてRollback／Migration判断へ送る。

## 手動Deploy

GitHub CLIを認証済みにして中央Repositoryから実行する。

```sh
npm run check:deployment
npm run deploy:staging
```

`npm run deploy:staging`は中央Repositoryの`main`にある`deploy-staging.yml`をworkflow_dispatchする。手動実行時はWeb／Control Planeの両方について、その時点の`develop` HEADを解決し、Release manifestへexact SHAを記録する。

## 自動Deploy

`awop-web`または`awop-control-plane`で、PRが`develop`へmergeされたときだけ中央Workflowをdispatchする。Source Repository側はDeploy処理を持たず、次の二値だけを中央へ渡す。

- mergeされたRepository名
- merge commitのfull SHA

Direct pushはこの通知WorkflowのTriggerにしない。通常運用では`develop`をPR経由に制限する。

## BuildとDeploy境界

1. self-hosted Runnerが中央Workflowを受け、Trigger元はmerge SHA、もう一方は`develop`をcheckoutする。
2. checkout後にWeb／Control Plane双方のfull SHAを確定する。
3. read-only Protocol Deploy Keyでprivate `@awop/protocol` dependencyを取得する。
4. `node:24.14.0-bookworm`を`linux/amd64`で実行し、VPSと同じCPU／OS系統向けに`npm ci`とBuildを実行する。
5. Linux用`node_modules`とBuild結果を含むtar artifact、checksum、Release manifestを作る。
6. self-hosted RunnerがArtifactを専用SSH CredentialでKAGOYAへ転送する。
7. Host側で設定・Secret・Runtimeを検査し、Prisma Migrationを適用する。
8. Release directoryへ展開して`/opt/awop/web`と`/opt/awop/control-plane`のsymlinkを切り替える。
9. systemdを再起動し、local health、Migration status、`https://stg.awop.app`の公開healthを確認する。
10. 全Gate成功後だけ`/var/lib/awop/deployments/<release-id>.json`へSanitized Release記録を保存する。

Migration、起動、Healthの失敗時にReset、Migration編集、自動Rollbackは行わない。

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

このTokenはApplication sourceやVPSの読取り権限には使わない。

Build／Deploy jobは既存の`self-hosted` Runnerを使う。Docker Desktopが起動可能であることと、そのRunnerの送信元Global IPがKAGOYA Security GroupのTCP/22許可元に含まれている必要がある。

## VPS側で必要な手動設定

Deploy専用SSH public keyを`ubuntu`の`authorized_keys`へ登録し、`sudo -n true`が成功することを確認する。GitHub用private key、PAT、Protocol Deploy KeyはVPSへ置かない。

初回Deploy前に以下を用意する。

- `/etc/awop/web.env`
- `/etc/awop/control-plane.env`
- `/etc/awop/secrets/database-url`
- `/etc/awop/secrets/application-session-hmac.json`
- `/etc/awop/secrets/oauth-state-hmac.json`
- `/etc/awop/secrets/runner-device-hmac.json`
- `/etc/awop/secrets/confirmation-code-hmac.json`
- `/etc/awop/secrets/backup-encryption-key.json`

Secret directoryは`awop-control-plane:awop-control-plane 0700`、各Secretは同user/groupの`0600`を維持する。

また、公開Health Gateを通す前に`stg.awop.app`のDNSとCaddyのpublic TLS設定をAWOP-10-10として完了しておく。
