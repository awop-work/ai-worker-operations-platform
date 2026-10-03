# AWOP-05-10-R34: 起動操作の修正を含むRunner 0.1.16のローカル配布

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md 8.1、8.2、利用者の起動ボタン修正依頼
- 依存：AWOP-05-10-R33（DONE）、AWOP-05-10-R32（署名・配布Context）、AWOP-05-10-R28（既存Apple承認）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main

## 目的と担当

受入済みR33の終了確認と起動処理中の操作抑止を、ローカルAWOPから取得できるRunner 0.1.16へ反映する。WorkerはVersion変更・Build・未署名Artifactの引渡しのみ担当する。CoordinatorはR32と同じ承認済みApple署名・公証・Keychain・配布手順を再利用する。製品Source変更、実ユーザーRunnerの再インストール・登録・停止・Repository権限・Task availability変更、Staging／本番、Commit／Push／PRは対象外。

## Write Scope

- `package.json`（Versionだけ）
- `package-lock.json`（Versionだけ）
- `dist/start-transition-release/awop-runner-0.1.16`（Git対象外生成物）
- `dist/start-transition-release/awop-runner-0.1.16-unsigned.zip`（Git対象外引渡し原本）

## 入力と引渡し

Nodeは仕様Repositoryの永続`implementation-tasks/acceptance-artifacts/AWOP-05-10-R15/inputs/node/bin/node`を使う。SHA-256は`106cb651995a895b537edc57abbbd2645a095c969dd2cd746e348f7c75b2b88a`。外部Downloadや依存Installは不要。所有Runnerの`dist/start-transition-release/`へBundleと未署名ZIPを生成し、manifest・実体Path・完全checksumをReportで引き渡す。

Worker環境で未署名DMGのみ生成できない場合も、検証済みApp／manifest／ZIPを引き渡せればWorker成果はcompletedにできる。署名済みDMGのGateはCoordinatorが所有する。成功済みR33回帰をVersion変更で繰り返さない。

Coordinatorは受入前に実体を永続`implementation-tasks/acceptance-artifacts/AWOP-05-10-R34/`へ保存し、署名・Apple公証・staple・Gatekeeper・DMG検証を行う。ローカルWebの公開DMG／sidecarとControl Planeのopt metadataを0.1.16へ更新し、HTTPS取得とchecksum一致を確認する。起動中の開発Serverにmetadataがキャッシュされる場合は再起動が必要と明記し、旧配布は実際の新版metadata反映まで保持する。

署名Appは検査済み復旧ZIPとDMGで保持し、今回生成した展開済みAppコピーは検査後に整理する。旧版の復旧原本、固定Node、利用者のインストール済みAppを削除しない。

## 受け入れ条件

- [x] Version／lockfileが0.1.16で一致し、R33を含むBuild・Native Build・App／manifest生成が成功する
- [x] 固定Nodeと未署名ZIPのchecksum、manifest、App実体を確認し、永続原本を保存する
- [x] Coordinatorの署名・Apple公証・staple・Gatekeeper・署名済みDMG検証が成功する
- [x] ローカルHTTPSのDMG／sidecar／metadata Versionとchecksumが一致し、今回の展開済みAppを整理する

## Coordinator受入Evidence

- attempt-01回収、Version／Build／manifest／固定Node／未署名ZIPを確認し、原本を永続Acceptance Artifactへ保存。生成アプリ内のR33終了待機・macOS状態処理・Native処理中表示を確認。
- 既存Apple手順で署名・公証・staple・Gatekeeper・署名済みDMG検証が成功。
- ローカルHTTPSのDMGとsidecarは200、opt metadataのVersion 0.1.16とchecksum一致。SHA-256は`dc355a9fcf34ed9f29c124b0ea8d89dbc8f06403750e34978550b7ccf38a8762`。
- 署名Appを復旧ZIPとして保持しZIP検査後、今回の展開済みApp二箇所を整理。通常RunnerのVersion二ファイルを統合、diff check成功。
- 稼働中の開発Serverは再起動していないため、画面への新版配布情報反映には`make dev`再起動が必要。反映まで旧配布を保持。実ユーザーAppの更新・登録・Repository権限・Task availabilityは操作していない。Native実画面の再確認は未実施。
