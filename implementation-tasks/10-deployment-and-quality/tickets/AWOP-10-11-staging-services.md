# AWOP-10-11: Staging Application・DB・Artifact配置

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1
- 対応AC：Release Readiness
- 親チケット：AWOP-10-01
- 依存：AWOP-10-10、B-07

## Write Scope

Runtime実装は `awop-control-plane` PR #95 に集約する。配置対象のWeb Source自体は変更せず、同一VPS上のsystemd unitから既存の`awop-web` buildを起動する。

- `deployment/staging/systemd/awop-web.service`
- `deployment/staging/systemd/awop-control-plane.service`
- `deployment/staging/postgresql/awop.conf`
- `deployment/staging/env/*.env.example`
- `deployment/staging/prepare-host.sh`
- `docs/dev/staging-services.md`
- `tests/unit/awop-10-11-staging-services-config.test.ts`
- Active Controller重複拒否の既存Unit Test拡張

本実装単位ではVPS、DNS、TLS、S3、Credential、DB、Artifact Dataその他の外部Resourceを作成・変更しない。実Stagingへの配置とSmoke TestはB-07および本Ticketの個別承認Gate成立後に行う。

## 目的

`https://stg.awop.app`のStaging HTTPS入口の後段へ、B-07承認済みのKAGOYA CLOUD VPS Ubuntu Server 24.04 LTS、Web、Controller、DB、Artifactを安全に配置する。

## Staging配置構成決定（2026-09-25）

- 公開Hostは`stg.awop.app`。Caddyだけを公開し、Webは`127.0.0.1:3000`、Control Planeは`127.0.0.1:3001`、PostgreSQLは`127.0.0.1:5432`で待ち受ける。
- `awop-web.service`と`awop-control-plane.service`を別systemd serviceにする。Workflow ControllerはControl Plane Process内で動かし、別Controller service、PM2、Node cluster、Docker replica、Kubernetes replicaを追加しない。
- 現行`awop-web`はDB/Prismaへ直接依存せず`/api/*` HTTP境界だけを使うため、DB依存はControl Planeだけに持たせる。Control Planeは`After/Wants=postgresql.service`とし、`Requires=`でLifecycleを密結合しない。
- Applicationは`/opt/awop/web`と`/opt/awop/control-plane`へroot所有で配置し、service userからwrite権限を外す。非Secret設定は`/etc/awop/*.env`、Secretは`/etc/awop/secrets`、Artifactは`/var/lib/awop/artifacts`へ分離する。
- `/etc/awop/secrets`は`awop-control-plane`所有`0700`、Secret fileは同User所有`0600`。Artifactは`awop-control-plane`だけがwriteでき、`awop-web`からSecret/Artifactへ直接アクセスさせない。
- systemdは`Restart=on-failure`、`RestartSec=5s`、60秒中5回の起動失敗上限、SIGTERM通常停止と30秒上限を使う。Node.js/V8を壊しやすい`MemoryDenyWriteExecute`や未検証の`SystemCallFilter`、`PrivateNetwork`、`ProtectSystem=strict`は追加しない。
- 実行コード、設定、Secret、ArtifactのFilesystem構成と、ログの永続集約・保持・通知先を分離して扱う。AWOP-10-11では独自Log collectorやLog保存Directoryを追加しない。
- 受入は静的構成検査だけで終えず、個別承認後の実StagingでWeb/`/api/health`到達、DB接続、Artifact OS I/O、Secret/Artifact拒否、localhost bind、Active Controller重複拒否、通常restart後の再到達をSmoke Testする。AWOP全機能E2Eは本Ticketへ含めない。

## 対象

- [ ] Next.js、Workflow Controller、PostgreSQL、Artifact VolumeをStagingへ配置する
- [ ] Controllerを一台だけActiveにできる構成を確認する
- [ ] DBとArtifactをInternetへ直接公開しない構成検査を追加する

## 対象外

- HTTPS入口、TLS更新、Caddy設定の変更
- B-07承認だけを根拠にした契約、外部Resource作成、Credential発行、Data送信、複数VPS、Kubernetes

## 受け入れ条件

- [ ] HTTPS入口経由でWebとControllerへ接続できる
- [ ] DBとArtifactへInternetから直接接続できない
- [ ] Controllerが一台だけActiveになることを構成検査で確認できる
- [ ] 外部Resource作成前に、B-07の構成・価格・Data配置と、対象、設定、送信Data、費用、副作用の個別承認記録を確認できる

## ローカル準備Evidence

- [x] systemd unit、PostgreSQL loopback設定、Filesystem/service user準備、非Secret env example、受入RunbookをControl Plane PR #95へ追加した。
- [x] DB/ArtifactをCaddyへ公開しないこと、3000/3001/5432のlocalhost境界、WebからSecret/Artifactへの直接アクセス拒否を静的構成Testへ追加した。
- [x] PostgreSQL advisory lockが取得済みの場合に`ACTIVE_CONTROLLER_ALREADY_ACTIVE`で拒否するUnit Testを追加した。
- 実VPSでの配置、実HTTP/HTTPS、実DB接続、実Artifact I/O、service restartは外部Resource個別承認前のため未実施である。元の受け入れ条件と検証項目は完了扱いにしない。
- Control Plane PR #95の最終Headで通常チェックとCritical Database Gateの成功を確認し、ローカル準備を受入れた。実Staging Gateは外部Resource個別承認と実環境受入が未完了のため引き続き未成立とする。

## 検証

- [ ] Staging構成検査
- [ ] DBとArtifactの非公開確認
- [x] Active Controller重複の否定Test

## 実装メモ

AWOP-10-10で固定した`stg.awop.app`の入口と親チケットの一台VPS構成を再利用する。Application、PostgreSQL、Artifact VolumeのData配置国は日本とし、DBやArtifactを公開するための追加Proxy、Cluster、Object Storage Adapterは作らない。VPS外BackupはB-07 Revision 2で承認したAmazon S3 Standard東京（`ap-northeast-1`）を使う。Block Public Access、SSE-S3、TLS、最小権限IAM、既存Application側AES-256-GCM送信前暗号化を前提とするが、S3 Bucket作成、IAM Credential発行、Backup Data Uploadは本Ticketで実行しない。
