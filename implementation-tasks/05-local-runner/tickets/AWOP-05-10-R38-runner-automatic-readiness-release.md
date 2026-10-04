# AWOP-05-10-R38: 自動利用可能化の実結合とRunner 0.1.17のローカル配布

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md 8.2、初回同意と手動停止の利用者承認
- 依存：AWOP-05-10-R35、AWOP-05-10-R36、AWOP-05-10-R37（受入後に開始）、AWOP-05-10-R34（署名・配布Context）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main

## 目的

受入済みの初回自動利用可能化と手動一時停止維持を、ローカルAWOPから取得できるRunner 0.1.17へ反映する。WorkerはVersion変更・Build・未署名Artifactの引渡しを担当する。Coordinatorは三Repositoryの実結合、既存承認済みApple署名・公証・ローカル配布切替を担当する。実ユーザーRunnerの更新・停止・登録・実行許可、実ユーザーDB状態変更、Staging／本番、Commit／Push／PRは対象外。

## Write Scope

- `package.json`（Versionだけ）
- `package-lock.json`（Versionだけ）
- `dist/automatic-readiness-release/awop-runner-0.1.17`（Git対象外生成物）
- `dist/automatic-readiness-release/awop-runner-0.1.17-unsigned.zip`（Git対象外引渡し原本）

## 結合Gateと引渡し

Coordinatorは専用awop_testと合成Runner／Owner／Repository／Git rootを用い、実APIとRunnerのProduction接続経路で初回保存→現在の接続照合→AVAILABLE、WebのOwner APIによる停止→再接続後も停止→明示再開後の照合を確認する。初回完了だけの有効化、保存失敗、古いSession、権限失効、Cancel cleanup待ちを成功扱いしない。Worker局所成功済みの全体検証を同じSnapshotで繰り返さず、未確認の実結合だけを補う。開発DBをresetしない。

固定Nodeは仕様Repositoryの永続`implementation-tasks/acceptance-artifacts/AWOP-05-10-R15/inputs/node/bin/node`。SHA-256は`106cb651995a895b537edc57abbbd2645a095c969dd2cd746e348f7c75b2b88a`。外部Download／依存Installは不要。所有Runnerの指定distへBundleと未署名ZIPを生成し、manifest・実体Path・checksumをReportで引き渡す。Worker環境で未署名DMGのみ生成できなくても、検証済みApp／manifest／ZIPを引き渡せればWorker成果はcompletedにできる。

Coordinatorは実体を永続`implementation-tasks/acceptance-artifacts/AWOP-05-10-R38/`へ保存し、R34と同じ承認済み手順で署名・Apple公証・staple・Gatekeeper・DMG検証を行う。Webのローカル公開DMG／sidecarとControl Planeのopt metadataを0.1.17へ更新し、HTTPS取得とchecksum一致を確認する。稼働中ServerのmetadataキャッシュやSchema反映に再起動／Migrationが必要なら手順と未反映状態を明記し、実新版metadataの反映まで旧配布を保持する。

署名Appは検査済み復旧ZIPとDMGで保持し、今回生成した展開済みAppだけを検査後に整理する。旧版原本・固定Node・利用者のインストール済みAppを削除しない。

## 受け入れ条件

- [x] R35／R36／R37を受入済みで、実API・Production Runner経路による初回自動有効化と手動停止維持／再開の結合Evidenceがある
- [x] Version／lockfileが0.1.17で一致し、受入済みSourceを含むBuild・Native Build・App／manifest生成が成功する
- [x] 固定Node・未署名ZIPのchecksumと実体を確認し、永続原本を保存する
- [x] Coordinatorの署名・公証・staple・Gatekeeper・DMG検証とローカルHTTPS配布のchecksum照合が成功する


## 開始Gate確認

R35／R36／R37はすべてDONE。実API・Production Runner Loop・実Web API adapterのHTTPS結合と、Nativeブラウザ操作を確認済み。通常Checkoutへの対象差分統合と所有Repositoryの型検査／Build確認も成功。固定Nodeの実体・SHA-256を再確認した。Runnerのversionだけを変更する本TicketはWebの修正Scopeと重複しない。既存署名Context・Appleへの既存許可範囲を引き継ぎ、実ユーザーRunner／開発DBは操作しない。WorkerはRunnerの受入済みR36 Sourceを含む未署名BundleをBuildして引き渡す。

## 最終受入・ローカル引渡し

attempt-01 completedを実差分・Build・Native・Bundle検証・固定Node・ZIP checksumから確認して回収した。受入済みR36対象Sourceと通常統合Sourceの一致を確認。Versionだけを通常Runnerへ反映し、他のPackage情報を保持した。未署名ZIP（SHA-256: c1934381089bc0bc71099150fbe96250fe42e1b4d4b26f66663a5fab91fa0199）を永続原本として保持。署名用コピーのsymlink変換を署名前検査で検出し、verbatim symlinkで正常コピーへ修復後、unsigned検証に成功した。

既存承認済みContextでApple署名・公証を実行し、staple、署名Contract、Gatekeeper、DMG内のApp・manifest検証を含むpipelineがexit 0。署名済みDMGのSHA-256は33d8926212421f05039b9037408600d9ba6821f603bdbecea97befcb07e752bf。WebローカルpublicへDMG／sidecarを置き、Control Planeのopt metadataを0.1.17へ更新。信頼済みHTTPSの実取得でDMG・sidecar・metadata checksum一致を確認した。旧版は保持している。

永続acceptance-artifacts/AWOP-05-10-R38にunsigned原本ZIP、signed DMG・sidecar・復旧ZIP・manifest、実結合Fixture／log、HTTPS／release／構造レビューEvidenceを保持。復旧ZIPの全entry検査成功後、今回生成した展開済みApp二つだけを整理した。実ユーザーのインストール済みAppや旧版原本には触れていない。

通常CheckoutにはSource・Schema・Migration・配布metadataを反映済み。ただし利用者の開発DBと稼働中Serverは操作対象外のため未反映。利用者は仕様Repositoryでmake db-migrateを実行後、稼働中make devを終了してmake devで起動し、新Runner 0.1.17を導入する。Migrationは既存AVAILABLEを初回同意待ちPAUSEDへ移す。再起動後の稼働中metadataが新版になるまでは旧配布を残す。四ACを確認して受け入れる。Commit／Push／外部公開は実施していない。
