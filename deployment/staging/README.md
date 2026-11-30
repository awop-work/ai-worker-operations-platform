# AWOP Staging Deploy

Staging Deployの入口と実Deploy処理はこのRepositoryに集約する。VPS自身はGitHubへ接続せず、既存self-hosted Runner上のDockerでLinux amd64 Buildを行い、対象ApplicationだけをKAGOYA VPSへ転送する。

## Deploy source

Stagingは次の2 branchだけをSource of Truthとする。

- `awop-work/awop-web:develop`
- `awop-work/awop-control-plane:develop`

各Application RepositoryでPRが`develop`へmergeされると、そのRepositoryのWorkflowが中央の`Deploy Staging` Workflowをdispatchする。中央Workflowは通知元RepositoryだけをBuild・Deployし、もう一方のApplicationは再Build・再起動しない。WebとControl Planeのdispatchが重なった場合はcomponent単位で並列実行し、同一componentのDeployだけを直列化する。

- `awop-web:develop` merge → WebだけDeploy
- `awop-control-plane:develop` merge → Control PlaneだけDeploy

Trigger元Repositoryはmergeされたexact SHAを使い、そのfull SHAをRelease manifestへ固定する。

## 手動Deploy

GitHub CLIを認証済みにして中央Repositoryから実行する。

対象を省略した場合はWebとControl Planeをcomponent単位で並列Deployする。

```sh
npm run check:deployment
npm run test:deployment
npm run deploy:staging
```

`npm run test:deployment`はローカルのCommand／Host fixtureで遠隔Deploy Scriptを検証する。空のHostと直前ReleaseからのWeb Deploy、設定不備やMigration status不整合でBuildと公開切替を止める経路、Control Planeのforward Migrationと適用後のstatus再確認を含む。Migration経路はfixtureのDB応答を使い、Stagingには接続しない。実HostのRelease Readiness検証は別途必要である。

実際のControl Plane Migration treeを使う専用PostgreSQL検証は、通常のfixtureとは別のopt-in entryから実行する。実行前に`AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN=yes`と`AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL`をローカル環境に設定する。DB URLは`localhost`、`127.0.0.1`、`::1`のいずれかを指し、DB名が`awop_deploy_contract_test_`と専用suffixで始まり、schemaが`public`である必要がある。一般の`DATABASE_URL`は使わない。

Source Repositoryの指定CommitからSchemaとMigrationだけを一時Exportし、priorのMigrationがtargetで削除・並べ替え・変更されていないことを先に確認する。Control Plane Repositoryの両Commitにあるlockfileと、既存`node_modules`のPrisma／engine版が一致する必要がある。実行前に対象Host・Port・DB名とschemaを表示し、DB名の入力を要求する。実行時は対象schemaを空にしてからtarget Migrationを適用し、もう一度空にしてprior→targetの順に適用する。最後もschemaを空に戻し、一時Exportを削除する。子ProcessのPrisma出力と接続情報は表示しない。

この専用確認はWorkerが実行せず、専用の使い捨てDBと別途確認済みの実行計画をCoordinatorが用意した後に行う。起動例:

```sh
npm run test:deployment:migrations -- \
  --source-repository "$CONTROL_PLANE_CHECKOUT" \
  --prior-commit "$PRIOR_COMMIT" \
  --target-commit "$TARGET_COMMIT"
```

このMigration検証はMigrationのClean／Upgrade適用を確認する。Application互換性、Staging Deploy、GitHub Actionsの証拠にはならない。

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

対象指定なしの手動Deployでも、WebとControl Planeを同一Releaseとしてまとめて切り替えることはせず、それぞれ独立したartifact、symlink切替、service restart、Health Checkとして並列処理する。同じtargetのDeploy同士はtarget単位のconcurrency groupで直列化し、WebとControl Planeだけを相互に並列実行する。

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
4. Web artifactだけをVPSへ転送し、`/opt/awop/releases/web-<sha>`へ展開する。
5. `/opt/awop/web`だけ切り替える。
6. `awop-web.service`だけrestartする。
7. `127.0.0.1:3000`と`https://stg.awop.app/`を確認する。

Control Plane、Prisma Migration、`awop-control-plane.service`には触れない。

### Control Plane Deploy

1. `awop-control-plane`だけcheckoutする。
2. 依存をInstallし、対象SchemaとMigration treeを検査する。
3. 必須設定・SecretとDB上のMigration履歴／checksumを読み取り専用で検査する。
4. 事前検査に成功した後だけLinux amd64のProduction Next.js Build（`npm run build:web`）を実行する。Repository保守ScriptやTest用`dist`のcompileはDeploy artifactには不要なため、このDeploy経路では実行しない。
5. Control Plane artifactだけをVPSへ転送し、`/opt/awop/releases/control-plane-<sha>`へ展開する。
6. Migration状態を再検査してからforward Migrationを適用する。
7. `/opt/awop/control-plane`だけ切り替え、`awop-control-plane.service`だけrestartする。
8. local `/api/health`、Migration状態、public `/api/health`を確認する。

Webと`awop-web.service`には触れない。

Migration適用または適用後status確認が失敗した場合は状態を不明としてControl Plane Serviceを停止し、Reset、Migration編集、Application切替を行わない。起動またはHealth失敗時は、直前の成功Release記録が検証でき、Control Planeでは直前ReleaseのMigration statusが現Schemaとの互換を明示する場合だけApplication symlinkを戻す。復旧後にlocal／public HealthとControl Plane Schema statusを再確認し、結果をattempt Auditへ記録する。互換性または適用状態が不明ならApplication Rollbackを行わず、Serviceを停止して確認完了まで停止状態を維持する。DB Restoreおよび逆Migrationは自動実行しない。

## Rollback, Health Check, and Audit validation

既存のローカル異常注入Testで、Application起動／Health失敗時のRollbackと復旧後のHealth・Schema・Audit、およびMigration途中失敗時の停止継続を確認する。これは実Stagingでの失敗経路確認の代替ではない。

C1のDeploy ScriptをStagingへ配置した後、通常のControl Plane Deploy成功経路で配置とHealth・Schema確認を行う。Coordinatorが対象操作の別途許可を得るまでStagingへ接続・Deployしない。過去Releaseの手動切替やsource commitの往復は、新しいRollback処理を通らないためC1の検証Evidenceにしない。

実Stagingで失敗経路を確認する場合は、事前に故障注入方法、想定停止時間、復旧条件と手順を別途確定する。新しいFault Hookを追加せず、共有Staging DBへMigration失敗を注入しない。各Deployのattempt recordからRelease識別子、stage、Rollback結果、Health／Schema結果、所要時間をAuditとして確認する。

## Release payload

各Deployは次の5ファイルをVPSへ転送する。

- `application.tar.gz`
- `service.unit`
- `release-manifest.json`
- `SHA256SUMS`
- `awop-node`（事前検査とDeploy処理を実行するLinux amd64のNode.js）

中央Repositoryの`.nvmrc`で指定したVersionのLinux amd64 Node.jsとnpmを、Buildに使うDocker imageから取り出す。`application.tar.gz`にはApplicationと`.awop-runtime`を含める。事前検査は`awop-node`のchecksumとVersionを確認して実行し、Deployでは展開したReleaseのNode.jsが同じ実行ファイルであることも確認してから切り替える。事前検査時にはVPSの`/tmp`で一時実行ファイルをDeploy userと`awop-control-plane` userが実行できる必要がある。

Webと旧Control Planeはそれぞれ自身のReleaseに含まれるNode.jsで起動し、旧Control PlaneのPrismaとMigrationも同じRuntimeを使う。Runtime同梱前のReleaseへ戻す場合はVPS共通のNode.jsを使う。

BuildとDeployは同じself-hosted Runner job内で連続して実行し、5ファイルをVPSへ転送する。`application.tar.gz`、`service.unit`、`release-manifest.json`は`SHA256SUMS`で検証する。`awop-node`は別途checksumを照合し、Release内のNode.jsとも一致させる。大きい`application.tar.gz`をGitHub Actions ArtifactへUploadして同じDeployのために再Downloadする経路は使わない。

Release manifestには対象component、Repository、branch、full commit SHA、Workflow Run IDとattemptに加え、Build前に確定する`sourceReleaseId`と、`application.tar.gz`・`service.unit`から算出した`artifactDigest`を記録する。最終`releaseId`は`<target>-<commit先頭12桁>-<artifactDigest先頭16桁>`とし、同じcommitを再Buildして成果物が変わった場合は別Releaseとして保存する。

事前検査の失敗は既存symlinkを切り替えず、後続Build／Deployへ進まない。Build前はArtifact digestが未確定なので、事前検査は`sourceReleaseId=<target>-<commit先頭12桁>`で識別し、`/var/lib/awop/deployments/<sourceReleaseId>.attempt-<runId>-<attempt>.json`へ記録する。Build後のDeployは同じWorkflow attemptの事前検査記録を照合し、最終`releaseId`とArtifact digestを持つ別のattempt記録へ進行状態を保存する。`/var/lib/awop/deployments/<releaseId>.json`はそのArtifactの最後に成功したDeployを保持し、過去の成功がない場合は失敗状態も記録する。Control Plane記録は互換宣言と検証状態を別に持ち、このattemptで証拠がない互換性は`unverified`とする。Migration適用後のstatus再確認が成功した場合は、検証済みpreflightの保留Migration名を`appliedMigrations`へ記録する。検証前の失敗では適用Migration名を確定せず、部分状態と事前／事後Migration statusを記録する。直前Release ID、旧Schemaを削除できる条件も記録する。Secret、接続URL、Credential、Raw Logは記録しない。

### Rust Control Plane

Rust Runner の先行導入（G1-A）では、先に Lease 照会と受付停止を実装した TypeScript Control Plane を配布し、稼働コミットを確認する。Runner を PAUSED で照合し、限定 Task と旧 Runner への切戻しを検証する。Rust Control Plane の切替（G1-B）はこの受入後、C10 と O2 の成果物を用いて行う。[各段階の開始条件と受入項目](../../docs/migrations/rust/compatibility-matrix.md)

G1-A の先行配布は `npm run deploy:staging -- g1-a` で実行する。GitHub Actions の対象は Control Plane のみで、コミット `c19e46df24b8c4e3fd3fe1fe3c016cc68a52ed99` の TypeScript 版を使用する。配布後のヘルスチェックを確認してから Runner の検証に進む。すでに Rust 版が稼働中なら、この先行配布は停止する。`LoadCredential` を使う Staging では、サービスが systemd の資格情報ディレクトリを使い、配布時の DB 検査はホストの資格情報を使う。

初回の Rust 切替では、G1-B の受付停止・排出を済ませてから対象の PR を `develop` にマージする。そのマージコミットを Linux amd64 向けに固定 Cargo 依存でビルドし、`awop-package-release` が作ったアーカイブを転送する。実行時は systemd が `bin/awop-control-plane` を起動する。手動起動でも `target=control-plane` は同じ Rust ビルドを使う。

Release manifestはschema version 3を使い、Rust版には `runtime: "rust"` とMigration名・SHA-256を記録する。既存のWebと旧Control PlaneのReleaseは従来の形式で読み取れる。Rust Control Planeは従来のCredential fileを参照する。`AWOP_DATABASE_URL_CREDENTIAL=database-url` と、ポートを明示したループバックPostgreSQLの接続先が必要になる。

配布は `expand-compatible` を維持する。配布前に `awop-db plan-local` の結果を事前検査の名前とSHA-256で照合する。保留分は `apply-planned-local` がロック取得後に再照合して適用し、起動後に `check-local` とHealthを確認する。本番に同じ成果物を昇格させる場合は、Stagingの手動配布で `retain_for_promotion` を選ぶ。Rust版の配布に成功すると、アーカイブ、unit、manifest、成功記録をGitHub Actionsに保存する。通常の配布ではこの入力は無効。Rustの実切替の前にはG1の手順で新規受付を止め、実行中の処理を排出する。

配布用の self-hosted Runner には rustup と Rust 1.99.1 を用意する。最初の旧版→Rust 切替の前に、受付停止に対応した旧版と、このリポジトリの service unit を先に導入する。運用者が対象 Runner を PAUSED にし、Control Plane ホストで次の空ファイルを作ると、旧版・Rust 版とも新しい実行を受け付けなくなる。実行中の指示の取得、安全処理、結果の返送は続く。

```sh
sudo install -o root -g root -m 0644 /dev/null /etc/awop/hold-new-executions
```

旧サービスの `/api/health` が `X-AWOP-Admission: held` を返すのは、ファイルを認識し、開始済みの受付処理が終わった時点。配布スクリプトはこの応答と `awop-db check-drain-local` の成功を確認してからサービス停止・SQL 適用・リンク切替に進む。移行前の旧版がこの応答に未対応なら、切替は保留される。切替後も同じファイルを保持し、新サービスの応答を確認する。切戻しでも受付と DB の残件を再検査する。対象版、DB、ヘルスチェックの確認が済んだら、運用者が `sudo unlink /etc/awop/hold-new-executions` で受付を再開し、対象 Runner の稼働状態を戻す。

Rust 版から Rust 版への通常更新では、配布処理が `/etc/awop/hold-new-executions.deploy` に自身の run と attempt を記録して新規受付を停止する。排出を確認して更新し、DB とヘルスチェックの成功後に自身のファイルだけを解除する。運用者の受付停止は独立して維持する。前回の `.deploy` が残っている場合は次の配布を停止する。記録された試行の結果、稼働版、DB、受付状態を照合してから運用者が解除する。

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

Rust 版の稼働後に旧 Control Plane へ戻す場合も、運用者は新規受付を停止し、受付停止に対応した保存済みの旧版を選ぶ。配布スクリプトは現在の Rust 版の `awop-db` で旧版の移行履歴と残件を照合する。未適用の移行、履歴の不一致、処理残件があれば旧版への切替を保留する。切戻しはアプリケーションだけを切り替え、Prisma の migration 適用は実行しない。
