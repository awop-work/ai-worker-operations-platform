# AWOP Staging Deploy

Staging Deployの入口はこのRepositoryに集約する。VPS自身はGitHubへ接続せず、既存self-hosted Runner上のDockerでLinux amd64 Buildを行い、Web／Control PlaneのRelease artifactを作成してKAGOYA VPSへ転送する。

## Release入力

`deployment/staging/release.json`でWebとControl Planeのfull Git commit SHAを固定する。Branch名やlatest mainをDeploy時に解決しない。

`migrationCompatibility`は初回の空環境だけ`initial-clean-deploy`、既存Releaseへの通常Upgradeは旧Applicationと新Schemaの互換性を確認した場合だけ`expand-compatible`とする。非互換Migrationは通常Deployへ流さない。

## 手動Deploy

GitHub CLIを認証済みにして、中央Repositoryから実行する。

```sh
npm run check:deployment
npm run deploy:staging
```

`npm run deploy:staging`は`deploy-staging.yml`を`main`からworkflow_dispatchする。別refを明示する場合だけ`AWOP_DEPLOY_REF`を設定する。

## 自動Deploy

`staging` branchで`deployment/staging/release.json`が更新されたpushでも同じWorkflowを実行する。PRではSecretを使わずRelease定義とScript構文だけを検証し、Deployしない。

## BuildとDeploy境界

1. self-hosted Runnerで固定SHAのWeb／Control Planeをcheckoutする。
2. read-only Protocol Deploy Keyでprivate `@awop/protocol` dependencyを取得する。
3. `node:24.14.0-bookworm`を`linux/amd64`で実行し、VPSと同じCPU／OS系統向けに`npm ci`とBuildを実行する。
4. Linux用`node_modules`とBuild結果を含むtar artifact、checksum、Release manifestを作る。
5. self-hosted RunnerがArtifactを取得し、専用SSH CredentialでKAGOYAへ転送する。
6. Host側で設定・Secret・Runtimeを検査し、Prisma Migrationを適用する。
7. Release directoryへ展開して`/opt/awop/web`と`/opt/awop/control-plane`のsymlinkを切り替える。
8. systemdを再起動し、local health、Migration status、`https://stg.awop.app`の公開healthを確認する。
9. 全Gate成功後だけ`/var/lib/awop/deployments/<release-id>.json`へSanitized Release記録を保存する。

Migration、起動、Healthの失敗時にReset、Migration編集、自動Rollbackは行わない。

## GitHub側で必要な手動設定

中央Repositoryに次を登録する。

Repository Actions Secrets:

- `AWOP_SOURCE_READ_TOKEN`: `awop-work/awop-web`と`awop-work/awop-control-plane`だけにContents readを持つfine-grained token
- `AWOP_PROTOCOL_DEPLOY_KEY`: Protocol repositoryをread-onlyで取得できる既存Deploy Keyのprivate key

GitHub Environment `staging` のSecrets:

- `AWOP_STAGING_HOST`: KAGOYA Staging VPSのPublic IPv4またはSSH host
- `AWOP_STAGING_SSH_PRIVATE_KEY`: Staging Deploy専用SSH private key
- `AWOP_STAGING_KNOWN_HOSTS`: fingerprint確認済みのVPS SSH host keyをknown_hosts形式で記録した値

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
