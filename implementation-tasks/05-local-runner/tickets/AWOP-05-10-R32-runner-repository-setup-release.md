# AWOP-05-10-R32: Repository設定入口を含むRunner 0.1.15のローカル配布

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md 8.1、利用者の入口作成依頼
- 依存：AWOP-05-10-R30（DONE）、AWOP-05-10-R31（DONE）、AWOP-05-10-R28（署名・公証Context／入力）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main

## 目的

受入済みR31の「リポジトリを追加」入口を、利用者がローカルAWOPから取得できる0.1.15へ反映する。古い0.1.14は復旧原本として保持し、配布済みとソース実装済みを区別する。

## Write Scope

- `package.json`（Versionだけ）
- `package-lock.json`（Versionだけ）
- `dist/repository-setup-release/awop-runner-0.1.15`（Git対象外の未署名配布生成物）
- `dist/repository-setup-release/awop-runner-0.1.15-unsigned.zip`（Git対象外の引渡しZIP）

## 担当と引渡し

Workerは0.1.15へVersionを合わせ、既存Buildとrelease:bundleで未署名Bundleを生成する。署名・公証・Keychain・配信切替はCoordinator担当。既存R31/R28 Sourceを保持して新しい機能やTask受領状態を変更しない。

固定Node入力は仕様Repositoryの`implementation-tasks/acceptance-artifacts/AWOP-05-10-R15/inputs/node/bin/node`。SHA-256 `106cb651995a895b537edc57abbbd2645a095c969dd2cd746e348f7c75b2b88a`の検証済み入力を使用し、実際の完全checksumをReportで記録する。外部download・package installはしない。Build生成物の出力は所有RunnerのGit対象外`dist/repository-setup-release/`とし、実体Path・manifest・checksumをReportで引き渡す。ConsumerのCoordinatorは受入前に仕様Repositoryの永続`implementation-tasks/acceptance-artifacts/AWOP-05-10-R32/`へ原本を移す。

CoordinatorはR28と同じ既存Apple署名・公証承認、Signing Identity・Notary Keychain Profile・Provisioning・固定Node手順を再利用する。秘密値やKeychain materialはWorkerへ渡さない。署名／公証／staple／Gatekeeper／DMG検証後に通常Webのローカル配布とControl Planeのopt release metadataを0.1.15へ更新し、HTTPSのDMG・sidecar checksum一致を確認する。Staging／本番公開、実Runner再インストール／登録・Repository許可は含めない。

署名Artifactは永続DirectoryへDMG／復旧ZIPで保持。今回の未署名／署名用展開済みAppはZIP検証後に整理し、PC上へAppコピーを増やしたまま残さない。旧配布は新版の取得成功・metadata反映を確認してから整理する。

## 対象外

製品Source変更、実ユーザー登録・Git・Keychain変更、Agent Session再起動、Commit／Push／PR、Staging／本番配置。配信設定・署名はWorker実装Scope外のCoordinator運用としてのみ行う。

## 受け入れ条件

- [x] Version／lockfileが0.1.15で一致し、受入済みR31を含むBuild・Native Build・Bundle生成が成功する
- [x] 固定Node／manifest／入口を含むApp実体の引渡しを確認し、永続原本を保持する
- [x] Coordinatorの署名・Apple公証・staple・Gatekeeper・DMG検証が成功する
- [x] ローカルHTTPS配布DMG／sidecar／metadataのVersionとSHA-256が一致し、展開済みAppの後片付けを確認する

## 検証

WorkerはBuildとVersion整合・diff checkを確認し、未署名と明記してcompletedで返せる。Coordinator Gateが残るだけでpartialにしない。成功済みR31の局所TestをVersionだけの変更で繰り返さない。Native視覚確認は可能な範囲でCoordinatorが行い、実測できない表示は未確認と報告する。

## Coordinator受入Evidence

- attempt-01のBuild／Native Build／Bundle検証、attempt-02のVersionと未署名ZIP一致を確認。HostのDMG生成エラーは既存署名手順で解消。
- Apple署名・公証・staple・Gatekeeper・署名済みDMG検証が成功。原本は`implementation-tasks/acceptance-artifacts/AWOP-05-10-R32/`に保持。
- HTTPSでDMG／sidecarを取得して200とchecksum一致を確認。配布metadataファイルは0.1.15。SHA-256は`00b3a41e88d10080db5060be9313774b012c31d837bd326062b3adf263ac71e1`。
- 署名App復旧ZIPの検査後、今回生成した展開済みApp二箇所を整理。旧配布は稼働中metadataの新版反映まで保持。
- 起動中の開発Serverは再起動していないため、画面への新版反映には`make dev`再起動が必要。Native実画面確認は未実施。実Runnerの再インストール・登録・Repository許可は行っていない。
