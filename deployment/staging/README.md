# AWOP Staging Deploy

Staging Deployの入口と実Deploy処理はこのRepositoryに集約する。VPS自身はGitHubへ接続せず、既存self-hosted Runner上のDockerでLinux amd64 Buildを行い、対象ApplicationだけをKAGOYA VPSへ転送する。

## Deploy source

Stagingは次の2 branchだけをSource of Truthとする。

- `awop-work/awop-web:develop`
- `awop-work/awop-control-plane:develop`

各Application RepositoryでPRが`develop`へmergeされると、そのRepositoryのWorkflowが中央の`Deploy Staging` Workflowをdispatchする。中央Workflowは通知元RepositoryだけをBuild・Deployし、もう一方のApplicationは再Build・再起動しない。WebとControl Planeのdispatchが重なった場合はcomponent単位で並列実行し、同一componentのDeployだけを直列化する。

- `awop-web:develop` merge → WebだけDeploy
- `awop-control-plane:develop` merge → Control PlaneだけDeploy

Trigger元Repositoryはmergeされたexact SHAを使い、そのfull SHAをRelease manifestへ固定する。 `source_repository` と `source_sha` は必須。既存の通知から送られる `target` は通知元との一致確認に使う。GitHub画面から同じ通知内容を送った場合も同じ処理になる。

## 配布前の検証

```sh
npm run check:deployment
npm run test:deployment
```

`npm run test:deployment`はローカルのCommand／Host fixtureで遠隔Deploy Scriptを検証する。空のHostと直前ReleaseからのWeb Deploy、設定不備やMigration status不整合でBuildと公開切替を止める経路、Control Planeのforward Migrationと適用後のstatus再確認を含む。Migration経路はfixtureのDB応答を使い、Stagingには接続しない。実HostのRelease Readiness検証は別途必要である。

固定したControl Planeコミットで実施した空DBへの適用とアップグレードの結果は、[Rust互換性検証記録](../../docs/migrations/rust/compatibility-matrix.md)を参照する。新しいMigrationの実DB検証には、[Control PlaneのRust結合試験](../../docs/dev/local-postgresql.md#rust結合試験)を使う。

配布前に特定の2版で移行を確認する場合は、基準版と配布候補の `prisma/migrations` をそれぞれ固定コミットから読み取り、既存SQLの名前・順序・SHA-256が一致していることを確認する。次の2経路には独立した空のローカル試験DBを使う。 `CREDENTIALS_DIRECTORY` と `AWOP_DATABASE_URL_CREDENTIAL` は実行ごとに試験対象を指す。

- 新規導入の確認は、配布候補の `awop-db apply-local` と候補の移行ディレクトリを使う。
- 前進適用の確認は、同じ `awop-db apply-local` で基準版の移行ディレクトリを適用してから、候補のディレクトリを `plan-local` と `apply-local` に渡す。移行後は候補のディレクトリを `check-local` に渡し、履歴とSQLを照合する。

## 自動Deploy

`awop-web`または`awop-control-plane`で、PRが`develop`へmergeされたときだけ中央Workflowをdispatchする。通知元は次の値で配布対象を特定する。

- mergeされたRepository名
- merge commitのfull SHA

Control Plane の通知は `target=control-plane` とマージ SHA を指定する。中央ワークフローはそのコミットの Rust 版をビルドして配布する。

Direct pushはこの通知WorkflowのTriggerにしない。通常運用では`develop`をPR経由に制限する。

## Component境界

### Web Deploy

1. `awop-web`だけcheckoutする。
2. 依存をInstallし、Web設定が読めることをStaging VPSで検査する。
3. 設定検査に成功した後だけLinux amd64 Buildを実行する。
4. Web artifactだけをVPSへ転送し、`/opt/awop/releases/<releaseId>`へ展開する。
5. `/opt/awop/web`だけ切り替える。
6. `awop-web.service`だけrestartする。
7. `127.0.0.1:3000`と`https://stg.awop.app/`を確認する。

Web配布の対象はWebのリリースと `awop-web.service` に限る。

### Control Plane Deploy

1. 通知された `awop-control-plane` のSHAをcheckoutする。
2. 事前検査用のLinux amd64版 `awop-ops` と `awop-db` をビルドする。
3. 配布先で必須設定・資格情報とDB上のMigration履歴、チェックサムを読み取り専用で検査する。
4. 検査成功後、CargoでLinux amd64のReleaseをビルドし、`awop-package-release` で実行ファイルとSQL Migrationを梱包する。
5. Control Planeの配布物をVPSへ転送し、リリースIDに対応するディレクトリに展開する。
6. Migration状態を再検査してから、未適用のSQL Migrationを適用する。
7. `/opt/awop/control-plane` を切り替え、`awop-control-plane.service` を再起動する。
8. ローカルと公開入口の `/api/health`、Migration状態を確認する。

業務ライブラリ分離後のコミットをビルドする場合、Cargoはそのコミットの `Cargo.lock` と `vendor/` に含まれるProject Access、Repository Map、Workflowの固定版を使う。`application.tar.gz` 内の `RELEASE-MANIFEST.json` に記録した `cargoLockSha256` で、ビルドに使ったロックファイルを照合できる。 [業務ライブラリの版管理](../../docs/adr/0009-control-plane-crate-ownership.md#独立ライブラリの版管理とci)

Migration適用または適用後status確認が失敗した場合は状態を不明としてControl Plane Serviceを停止し、Reset、Migration編集、Application切替を行わない。起動またはHealth失敗時は、直前の成功Release記録が検証でき、Control Planeでは直前ReleaseのMigration statusが現Schemaとの互換を明示する場合だけApplication symlinkを戻す。復旧後にlocal／public HealthとControl Plane Schema statusを再確認し、結果をattempt Auditへ記録する。互換性または適用状態が不明ならApplication Rollbackを行わず、Serviceを停止して確認完了まで停止状態を維持する。DB Restoreおよび逆Migrationは自動実行しない。

## Rollback, Health Check, and Audit validation

既存のローカル異常注入Testで、Application起動／Health失敗時のRollbackと復旧後のHealth・Schema・Audit、およびMigration途中失敗時の停止継続を確認する。これは実Stagingでの失敗経路確認の代替ではない。

C1のDeploy ScriptをStagingへ配置した後、通常のControl Plane Deploy成功経路で配置とHealth・Schema確認を行う。Coordinatorが対象操作の別途許可を得るまでStagingへ接続・Deployしない。過去Releaseの手動切替やsource commitの往復は、新しいRollback処理を通らないためC1の検証Evidenceにしない。

実Stagingで失敗経路を確認する場合は、事前に故障注入方法、想定停止時間、復旧条件と手順を別途確定する。新しいFault Hookを追加せず、共有Staging DBへMigration失敗を注入しない。各Deployのattempt recordからRelease識別子、stage、Rollback結果、Health／Schema結果、所要時間をAuditとして確認する。

## Release payload

WebとControl Planeは共通で `application.tar.gz`、`service.unit`、`release-manifest.json`、`SHA256SUMS` を転送する。

- **Web**は、Linux amd64用の `awop-node` も転送する。Node.jsは中央リポジトリの `.nvmrc` の版を使い、Web Releaseに同梱する。配布前に転送したNode.jsとRelease内の実行ファイルが一致することを照合する。
- **Control Plane**は、Linux amd64用の `awop-ops` も転送する。事前検査には `awop-ops` と `awop-db` を使う。Releaseには `bin/awop-control-plane`、`bin/awop-db` とSQL Migrationを含める。

ワークフローは同じ self-hosted Runner のジョブでビルドしてVPSへ直接転送する。共通ファイルと補助バイナリのチェックサムを配布先で照合する。VPSの `/tmp` に置く事前検査用の実行ファイルは、配布ユーザーと対象サービスユーザーが実行できる必要がある。

Release manifestには対象component、Repository、branch、full commit SHA、Workflow Run IDとattemptに加え、Build前に確定する`sourceReleaseId`と、`application.tar.gz`・`service.unit`から算出した`artifactDigest`を記録する。最終`releaseId`は`<target>-<commit先頭12桁>-<artifactDigest先頭16桁>`とし、同じcommitを再Buildして成果物が変わった場合は別Releaseとして保存する。

事前検査の失敗は既存symlinkを切り替えず、後続Build／Deployへ進まない。Build前はArtifact digestが未確定なので、事前検査は`sourceReleaseId=<target>-<commit先頭12桁>`で識別し、`/var/lib/awop/deployments/<sourceReleaseId>.attempt-<runId>-<attempt>.json`へ記録する。Build後のDeployは同じWorkflow attemptの事前検査記録を照合し、最終`releaseId`とArtifact digestを持つ別のattempt記録へ進行状態を保存する。`/var/lib/awop/deployments/<releaseId>.json`はそのArtifactの最後に成功したDeployを保持し、過去の成功がない場合は失敗状態も記録する。Control Plane記録は互換宣言と検証状態を別に持ち、このattemptで証拠がない互換性は`unverified`とする。Migration適用後のstatus再確認が成功した場合は、検証済みpreflightの保留Migration名を`appliedMigrations`へ記録する。検証前の失敗では適用Migration名を確定せず、部分状態と事前／事後Migration statusを記録する。直前Release ID、旧Schemaを削除できる条件も記録する。Secret、接続URL、Credential、Raw Logは記録しない。

### Rust Control Plane

G1-AとG1-Bの開始条件・受入項目は[移行表](../../docs/migrations/rust/compatibility-matrix.md)を参照する。

`LoadCredential` を使う Staging では、サービスが systemd の資格情報ディレクトリを使い、配布時の DB 検査はホストの資格情報を使う。

Release manifestはschema version 3を使い、Control Planeには `runtime: "rust"` とMigration名・SHA-256を記録する。Rust Control Planeは `AWOP_DATABASE_URL_CREDENTIAL` が指す資格情報と、ポートを明示したループバックPostgreSQLの接続先を使う。

配布は `expand-compatible` を維持する。配布前に `awop-db plan-local` の結果を事前検査の名前とSHA-256で照合する。保留分は `apply-planned-local` がロック取得後に再照合して適用し、起動後に `check-local` とHealthを確認する。

Rust版の通常更新では、配布処理が `/etc/awop/hold-new-executions.deploy` に自身のrunとattemptを記録し、新規受付を停止する。実行中の処理が排出されたことを確認してから更新し、DBとHealthの確認後に自身の停止ファイルを解除する。運用者の停止ファイルは独立して維持する。前回の `.deploy` が残っていれば次の配布は停止する。記録された試行の結果、稼働版、DB、受付状態を照合してから運用者が解除する。

異なるRuntimeから切り替える環境で必要な受付停止と排出は、[本番配布の初回切替手順](../production/README.md#rust-control-plane-の配布)と、[Rust移行の記録](../../docs/migrations/rust/compatibility-matrix.md)を参照する。

## CI cleanup

self-hosted RunnerへCIの実行状態を残さないため、各componentのBuild／Package／Verify用Docker containerにはRun固有名を付け、Job終了時に`if: always()`でそのRunが作成したcontainerだけを`docker rm -f`する。通常終了時は各`docker run --rm`でも削除し、失敗・cancel時の明示cleanupを追加で行う。

同時にProtocol／Staging SSH一時CredentialとRelease build directoryを削除する。共有Runner上の他Projectへ影響する`docker container prune`や`docker system prune`は実行しない。Node Linux imageは次回Buildのcacheとして保持する。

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
- `/etc/awop/secrets/github-oauth-client-id`
- `/etc/awop/secrets/github-oauth-client-secret`

`/etc/awop/secrets` は `awop-control-plane:awop-control-plane` / `0700`、各Secretは `awop-control-plane:awop-control-plane` / `0600` とする。Control PlaneのStaging envには `AWOP_GITHUB_OAUTH_CLIENT_ID_CREDENTIAL=github-oauth-client-id` と `AWOP_GITHUB_OAUTH_CLIENT_SECRET_CREDENTIAL=github-oauth-client-secret` を設定する。

Web初回Deploy前には`/etc/awop/web.env`を用意する。

公開Health Gateを通す前に`stg.awop.app`のDNSとCaddyのpublic TLS設定を完了しておく。Stagingの外部Browser/UI利用者にはCaddyでIP allowlistとBasic認証を要求する。Runner APIは同じIP allowlistの内側でAWOP RunnerのBearer Credentialを使用し、Proxy Basic認証は重ねない。Deploy時のCaddy/TLS経路確認は`stg.awop.app`を`127.0.0.1:443`へresolveしてVPS内から行う。これによりCIへBasic認証Credentialを配布せず、外部Access制限を迂回しない専用loopback経路でReverse Proxyと証明書を確認する。

Control Planeの切戻し候補は、直前に配布が成功したRust Releaseに限る。配布記録と現在のDBとの互換性を確認し、候補Releaseの `awop-db` で移行履歴を照合する。条件を満たした場合はアプリケーションのリンクだけを切り戻す。判断と停止条件は[障害時の復旧手順](../../docs/dev/rollback-recovery-decision.md)を参照する。
