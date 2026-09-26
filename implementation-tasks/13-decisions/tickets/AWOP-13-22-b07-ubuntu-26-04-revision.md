# AWOP-13-22: B-07 Ubuntu 26.04 LTS Revision 3

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（Decision改訂）
- 対応要件：`requirements/10-deployment-and-quality.md` 17.1、`requirements/13-decisions.md` B-07
- 対応AC：Release Readiness
- 依存：B-07 Revision 2、AWOP-10-10、AWOP-10-11

## 目的

KAGOYA CLOUD VPSの新規Staging構築で、VPS OSをUbuntu Server 24.04 LTSからUbuntu Server 26.04 LTSへ更新する。VPS事業者、CPU／memory／NVMe構成、料金、国内Data配置、Domain、外部Backup、暗号化・保持境界は変更しない。

## 承認済みRevision 3

2026-09-26T07:44:00Zに次を承認した。

- 初期VPS OSを**Ubuntu Server 26.04 LTS**へ変更する
- 初期VPSは引き続きKAGOYA CLOUD VPS、2 vCPU、2 GB memory、NVMe SSD 200 GB、初期費用無料、日額28円、月額上限770円の日額・月額契約とする
- AWOP-10-08で2 GBが不合格の場合の4 vCPU／4 GB／NVMe 600 GB再検証条件は変更しない
- Application、PostgreSQL、Artifact VolumeのData配置国は日本のままとする
- Porkbun `awop.app`およびAmazon S3 Standard東京（`ap-northeast-1`）の条件はRevision 2から変更しない
- 実Resource作成、Credential発行、Data Upload、DNS／TLS変更は従来どおり個別明示承認を必要とする

## 技術確認

変更前に現行Runtimeとの互換性を確認した。

- AWOPはNode.js `24.14.0`を固定しており、Ubuntu 26.04 LTS上で公式Linux Runtimeを使用できる
- 現行Next.js、Prisma、sharpのLinux／Node.js要件に26.04 LTS固有の阻害条件は確認されなかった
- DatabaseはUbuntu 26.04のDistribution既定Majorへ追随させず、現行CIと同じ**PostgreSQL 16**を使用する。StagingではPostgreSQL公式PGDG packageから16を導入する
- Caddyは公式Debian／Ubuntu repositoryを使用する
- KAGOYA CLOUD VPSのInstance作成画面でUbuntu Server 26.04 LTSを選択できることを確認した

実StagingのPreflightでNode.js install、`npm ci`、Web／Control Plane build、Prisma generate／migration、PostgreSQL 16、Caddy起動のいずれかが成立しない場合は、24.04へ暗黙FallbackせずB-07を`OPEN`へ戻して再決定する。

## Decision Hash

- B-07 Revision 3: `sha256:9c233cafc54b40a6e794a8ecca6451fe690b16b769ca1e19cba2b52b17264860`

## 実装影響

- `requirements/10-deployment-and-quality.md`と`requirements/13-decisions.md`の現行VPS OSを26.04 LTSへ更新する
- Decision管理簿のB-07 current Revisionを3へ更新し、Revision 1／2履歴は保持する
- AWOP-10-01、AWOP-10-08、AWOP-10-10、AWOP-10-11の現在のStaging条件を26.04 LTSへ更新する
- Control PlaneのStaging Runbookも26.04 LTSへ同期し、PostgreSQL 16を明示する

## 対象外

- VPSの契約・Instance作成
- DNS、TLS、S3 Resource作成
- Credential発行・Secret配置
- Application Deploy
- PostgreSQL Major Versionの変更
- Node.js、Next.js、Prisma、CaddyのVersion変更

## 受け入れ条件

- [x] B-07 current Revisionが3になり、Ubuntu Server 26.04 LTSが現在値として一意に読める
- [x] Revision 1／2の履歴Evidenceを改変していない
- [x] 2 GB／4 GB、料金、国内Data配置、Domain、Backup条件を変更していない
- [x] AWOP-10-01／10-08／10-10／10-11が26.04 LTSへ同期されている
- [x] 26.04 LTS実StagingでPostgreSQL 16を使う境界を記録している
- [x] 外部Resource操作の個別承認Gateを維持している
