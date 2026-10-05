# AWOP-05-10-R57: 会話処理修正版Runner 0.1.26の生成・ローカル反映

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop
- Base commit：557db1b51e6ab8f74e0c178a972464fa72b4502a
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md §8.1〜8.3
- 依存：AWOP-05-10-R56-CHAT（DONE）

## 目的

受入済み会話処理の修正をVersion付きRunnerへ含め、ローカルの利用者が新版を使用できる状態にする。

## Write Scope

- `package.json`（0.1.26へのVersion変更のみ）
- `package-lock.json`（0.1.26へのVersion変更のみ）
- `dist/chat-fix-release`（Git対象外のunsigned bundle・manifest・復旧ZIP・staging）

## Worker対象

Versionだけを更新し、受入済みR56-CHATを含むSourceでBuild／Native Build／unsigned bundle検証を行う。固定Nodeは仕様Repositoryの永続`implementation-tasks/acceptance-artifacts/AWOP-05-10-R15/inputs/node/`。bin/nodeのSHA-256は`106cb651995a895b537edc57abbbd2645a095c969dd2cd746e348f7c75b2b88a`。入力Download不要。

Workerは署名・Apple送信・実App更新・通常Checkout変更・Commit／Pushをしない。生成物を実体Pathとchecksumで引き渡す。Report completedはunsigned生成までのWorker成果を示し、Ticket DONEを意味しない。

## 受け入れ条件

- [x] R55-CHAT／R56-CHATの実差分と局所・専用DB検証を受入済み
- [x] Versionとlock一致、Typecheck・Build・Native Build・unsigned bundle検証成功。R56-CHATの最終Sourceを含むことを確認
- [x] unsigned原本・manifest・固定Nodeを永続`implementation-tasks/acceptance-artifacts/AWOP-05-10-R57/`へ保持し、checksumと実体を確認
- [x] Coordinatorが既存署名素材と承認範囲を確認し、必要な外部操作の許可を得て署名・公証・DMG検証・ローカル反映を実施する。実ユーザーの設定・登録・履歴を保持し、旧版の復旧原本も保持する
- [x] 通常起動元へのR55-CHAT反映と、署名新版Runnerの起動・会話claim経路を確認する。実AIへの送信が未承認の場合は安全なFixtureのEvidenceと区別し、実ユーザー確認を残す

## Gate

R56-CHATの受入後にREADYへ進める。R55-CHATは公開Protocol・Runner Sourceを変えずサーバー側だけの変更であり、unsigned生成の実装依存ではなく最終ローカル反映の受入Gateとする。現在の固定Worker Sessionは停止・再起動しない。通常Checkoutの他者差分を保持する。新配布物の外部送信・実App切替はCoordinator所有とし、既存承認範囲に含まれない操作は具体的な成果物を準備後に確認する。Staging／本番公開・旧配布削除・既存メッセージ自動再送は含めない。

## READY確認

R56-CHATの実差分と48件の局所検証を受入済み。Version／lockだけのWrite Scopeはサーバー側R55-CHATと非重複。固定Node実体・checksumを照合済み。Workerは未署名生成だけを実施し、R55-CHATと外部操作許可の受入Gateを残す。

## 通常Source保持Gate

通常Runner CheckoutのVersionは0.1.25で、Groupの0.1.23より新しいtask-watch等の利用者差分がある。受入済みR56-CHATの4 SourceはCoordinatorが通常Sourceへ局所適用し、通常typecheck成功を確認した。Groupからのunsigned成果物だけで実Appを更新して通常の新機能を消してはならない。最終Bundleは通常Sourceの既存差分を保持した統合Snapshotから生成する。通常CheckoutはWorkerが変更せず、必要ならGit対象外stagingへ通常Sourceを読取りコピーし、package／lockのVersionだけを0.1.26にして検証する。Coordinatorがstagingと通常Source（Version以外）が一致しR56-CHATを含むことを照合して受け入れる。

## Coordinator unsigned受領（2026-10-04）

attempt-03を回収。通常Source 154ファイルの一致、Version以外のpackage／lock一致、R56-CHAT会話修正と既存Task監視、固定NodeとNative・ZIPを独立照合。未署名原本とmanifestをacceptance-artifacts/AWOP-05-10-R57/unsigned-finalへ保存。ZIP SHA-256: `b47ff78d50d7812a1cff2c0c3127d35ceb69733941cfd29b9553b1e91d38c5d1`。R55-CHAT DONE、通常サーバー起動済み。Apple外部送信の許可・署名公証・実App更新とclaim確認が残るためIN_PROGRESSを維持する。

## Coordinator署名・ローカル公開受入（2026-10-04）

利用者の「公開してください」を、直前に明示したApple署名・公証とこのMac／ローカル配布の許可として受領。既存Keychainを使用し、0.1.26の署名・公証・署名必須DMG検証が成功。署名済み原本・DMGをacceptance-artifacts/AWOP-05-10-R57/signedに保持。DMG SHA-256: `f0202db91abc3346fc51f91e2fdd7fda8b8c83a4462126f379e2030d8c794dc8`。

通常package／lockをVersionのみ0.1.26へ更新。既存設定・登録・履歴と旧Appの復旧原本を保持して公式updateRunnerDistributionで常駐Runnerを更新し、Applicationsのアプリを切替。状態契約は変更がなく、Versionと状態Directoryを検査したidentity migrationを使用。更新時は停止完了を待ち、再生成されるIPC socketを除去してバックアップのERR_FS_CP_SOCKETを回避した。初回コピーの相対symlink変換も原本を保持して修正し、製品コードは変更していない。

通常Control Planeの配布metadataとWeb public DMGを0.1.26へ切替、サーバー再起動済み。ダウンロードHTTP 200・原本checksum一致、ApplicationsのVersion 0.1.26・Gatekeeper成功、常駐Version 0.1.26、AVAILABLE／setupComplete／Heartbeat／既存Project・Repository bindingを確認。会話claim HTTP 200を確認。実AIへ新規メッセージを送信した応答確認は未実施であり、R56-CHATの安全なFixture 48件・R55-CHAT DB 4件／局所27件と区別する。過去の失敗メッセージの自動再送は行わない。Staging／本番公開・Git操作なし。
