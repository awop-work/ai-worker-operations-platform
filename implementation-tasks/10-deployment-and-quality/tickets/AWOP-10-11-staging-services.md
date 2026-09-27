# AWOP-10-11: Staging Application・DB・Artifact配置

- 状態：DONE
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

`https://stg.awop.app`のStaging HTTPS入口の後段へ、B-07承認済みのKAGOYA CLOUD VPS Ubuntu Server 26.04 LTS、Web、Controller、DB、Artifactを安全に配置する。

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

- [x] Next.js、Workflow Controller、PostgreSQL、Artifact VolumeをStagingへ配置する
- [x] Controllerを一台だけActiveにできる構成を確認する
- [x] DBとArtifactをInternetへ直接公開しない構成検査を追加する

## 対象外

- HTTPS入口、TLS更新、Caddy設定の変更
- B-07承認だけを根拠にした契約、外部Resource作成、Credential発行、Data送信、複数VPS、Kubernetes

## 受け入れ条件

- [x] HTTPS入口経由でWebとControllerへ接続できる
- [x] DBとArtifactへInternetから直接接続できない
- [x] Controllerが一台だけActiveになることを構成検査で確認できる
- [x] 外部Resource作成前に、B-07の構成・価格・Data配置と、対象、設定、送信Data、費用、副作用の個別承認記録を確認できる

## ローカル準備Evidence

- [x] systemd unit、PostgreSQL loopback設定、Filesystem/service user準備、非Secret env example、受入RunbookをControl Plane PR #95へ追加した。
- [x] DB/ArtifactをCaddyへ公開しないこと、3000/3001/5432のlocalhost境界、WebからSecret/Artifactへの直接アクセス拒否を静的構成Testへ追加した。
- [x] PostgreSQL advisory lockが取得済みの場合に`ACTIVE_CONTROLLER_ALREADY_ACTIVE`で拒否するUnit Testを追加した。
- ローカル準備の受入時点では、実VPSでの配置、実HTTP/HTTPS、実DB接続、実Artifact I/O、service restartは外部Resource個別承認前のため未実施だった。後続の実Staging確認は下記に分けて記録する。
- Control Plane PR #95の最終Headで通常チェックとCritical Database Gateの成功を確認し、ローカル準備を受入れた。当時は実Staging Gateを未成立とした。

## 実Staging部分確認（2026-09-27）

利用者から、Ubuntu 26.04.1 LTSのStaging VPSでCaddyが80/443を外部待受し、Webが`127.0.0.1:3000`、Control Planeが`127.0.0.1:3001`、PostgreSQLが`127.0.0.1:5432`で待ち受ける確認結果を受領した。Caddy構成検査はValid configurationで、HTTPS入口の`/`はWeb 200、`/api/health`はControl Plane 200。許可外IPは403、許可IPでBasic認証なしは401と報告された。これによりHTTPS入口経由のWeb／Control Plane到達だけを確認済みにする。実DB接続、Artifact OS I/O、Controller重複拒否の実配置確認、通常restart後の再到達、外部からのDB／Artifact否定試験は未確認のまま残す。

Coordinatorの認証情報なしHTTPS再確認では`/`と`/api/health`がともに401を返し、TLS検証は成功した。当時、VPS内部の残る試験は接続方法の確認待ちだった。Worker attempt 1で`docs/dev/staging-services.md`の受け入れ手順が既にB-07 Revision 3のUbuntu Server 26.04 LTSへ更新済みと確認し、追加変更は不要だった。

同じ外部送信元からのTCP接続確認では3000、3001、5432への直接接続がいずれも成立せず、5432はTimeoutと確認した。実機で報告されたloopback待受、Caddyの80/443公開境界、ローカル構成検査で確認済みのArtifact Volume非公開設定と併せ、DB／ArtifactへのInternetからの直接接続ができない受け入れ条件を確認済みにする。この外部Probeは全送信元からの到達不能性を単独で証明するものではない。

## Coordinator実Staging受入確認（2026-09-28）

承認済みのSSH経路から、Web・Control Plane・PostgreSQLのserviceがactive、3000／3001／5432がloopbackだけで待ち受け、公開待受がCaddyの80／443であることを確認した。VPS自身からCaddy HTTPS経由の`/`と`/api/health`はともに200。PostgreSQLで読み取りQueryが成功し、Control Plane userの配置済みPrisma Clientから実DBへの読み取りQueryも成功した。件数、接続文字列、Secret、Raw Logは記録していない。

Control Plane userでArtifact Volumeへ一時Probeを作成・読み取り・削除でき、Web userからのArtifact書込みとDB Secret読取りは拒否された。WebとControl Planeのserviceを通常のsystemd経路で順番に再起動し、それぞれのHTTPS応答が200に復帰した。再起動後はWeb・Control Plane・PostgreSQLがactive。単一Control Plane serviceの配置と、Worker attempt 1で13件成功した構成・Active Controller Unit Testを照合した。B-07のVPS／Domain等の外部Resource個別承認は先行AWOP-10-10の受入記録に対応付け、今回の試験では新たな契約・Resource作成・Credential発行・外部Data送信を行っていない。

## 検証

- [x] Staging構成検査
- [x] DBとArtifactの非公開確認
- [x] Active Controller重複の否定Test

## 実装メモ

AWOP-10-10で固定した`stg.awop.app`の入口と親チケットの一台VPS構成を再利用する。Application、PostgreSQL、Artifact VolumeのData配置国は日本とし、DBやArtifactを公開するための追加Proxy、Cluster、Object Storage Adapterは作らない。VPS外BackupはB-07 Revision 3で承認したAmazon S3 Standard東京（`ap-northeast-1`）を使う。Block Public Access、SSE-S3、TLS、最小権限IAM、既存Application側AES-256-GCM送信前暗号化を前提とするが、S3 Bucket作成、IAM Credential発行、Backup Data Uploadは本Ticketで実行しない。
