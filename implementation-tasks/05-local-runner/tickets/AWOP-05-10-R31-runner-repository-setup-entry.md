# AWOP-05-10-R31: RunnerアプリにRepository実行許可の入口を追加

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- 優先度：P1
- 見積もり：3人日
- 対応要件：requirements/05-local-runner.md 8.1、8.6、8.7、利用者の入口作成依頼
- 依存：AWOP-05-10-R28（DONE）、AWOP-05-10-R30（固定Contract／Mockで先行可、統合受入はR30後）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main

## 目的・利用者操作

ユーザーが承認した「Project・Repositoryを選ぶ → Mac内のフォルダを選ぶ → 実行を許可する」を既存Runnerアプリから実行できるようにする。登録済み設定画面の「リポジトリを追加」から縦順の操作を開く。Project選択、Repository選択、NSOpenPanelによるフォルダ選択、選択内容の確認、明示的な「実行を許可」。候補なしはProject設定でRepositoryを登録する案内。取消では許可API／local storeを変更しない。許可の後に日本語の成功表示、失敗時は内容を保持して再試行する。初期選択は取消、二重送信・古い応答・操作中終了による偽成功を防ぐ。

## 接続・保存

R30の固定POST Contractを使う（同Ticketを読む）。登録済みHTTPS originとRunner IDを既存registration stateから取得し、Credentialは既存Keychain storeで取得する。GUI引数・stdout・ログ・環境へCredentialを露出しない。GUIからNodeへのlocalRootはstdinの内部App境界だけ、ネットワークpayloadへ含めない。未登録時は入口を無効にし、先に登録する案内。

フォルダ選択後にGit root・origin・基準Branchを確認し、登録Repositoryと不一致ならServer許可を呼ばず日本語で案内する。Server AUTHORIZEで得たbinding/repositoryを`registerInitialAnalysisRepositoryBinding()`へ渡し、常駐Runnerが読む同じAWOP-owned state/repository-bindingsへ保存する。返却MetadataのRunner／Owner／Project／Repository一致、ALLOWED・ACTIVEを検査する。Server成功だけ・local保存失敗は「設定未完了」として再試行でき、完了を装わない。Task受領／AVAILABLEへの変更は行わず、既存PAUSED／Release Gateを維持する。外部Git通信、clone、Git Credential変更は行わない。

## Write Scope

- `native/runner-onboarding.swift`
- `native/runner-host.swift`
- `native/runner-repository-setup.swift`（分離が必要なら）
- `src/runtime/main.ts`（内部App commandの接続だけ）
- `src/runtime/runner-repository-setup.ts`
- `src/initial-analysis/repository-binding.ts`（既存登録処理を呼ぶための小さな共通検証のみ）
- `src/repository/repository-identity.ts`（副作用前の既存Git検証の再利用だけ）
- `packaging/release.ts`（新しいNative sourceのCompile接続だけ）
- `tests/unit/runner-repository-setup.test.ts`
- `tests/unit/runner-repository-setup-ui.test.ts`
- `tests/unit/fixtures/runner-repository-setup-child.ts`（UI Test子processをTypeScriptで定義し既存test compileへ含める）
- `tests/integration/runner-repository-setup.test.ts`
- `README.md`（現在利用できる手順へ更新）
- `docs/dev/initial-analysis-repository-binding.md`（現在利用できる手順へ更新）

## 対象外

Server／Web／Protocol変更、Version bump、署名・公証・配信切替、Task実行開始、AVAILABLE切替、実ユーザー登録変更、既存Credential削除、Repository削除、Commit／Push／PR。既存登録・ペースト・日本語error・終了・uninstallを保持。

## 受け入れ条件

- [x] 登録済みAppの入口からProject／Repository／ローカルフォルダを選び、明示確認で許可・保存を完了できる。取消・候補なし・未登録を扱う
- [x] Git不一致・Branchなし・Server拒否・local保存失敗を日本語で示し、完了を装わず再試行できる。秘密値／ローカルPathをServerへ送らない
- [x] Production compositionがR30の実APIと既存registration／Keychain／local storeへ接続し、保存後に常駐Runnerの既存Resolverで解決できる
- [x] 対象Test、型検査、Native Compile、diff checkが成功し、既存App操作を保持する。署名配布前の成果は配布済みと報告しない

## 開始Gate・検証

R30の固定ContractによるMock先行を認め、実API結合はCoordinatorがR30受入後に行う。3つの固定Host以外のWorker／Sessionを起動しない。Session Worktreeの既存R28成果を保持。typescript／choose-effective-tests／ui-ux-pro-maxを必要箇所に適用し、SwiftのAX label、keyboard、focus、縦順・短い日本語を確認する。Token／生のstderr／local pathをReportへ含めない。

## attempt-01のCoordinator回収と継続

Report・実差分を確認し回収済み。Native UIとNode処理の分離、Git検証前の許可拒否、Server結果のOwner／ID／metadata照合、localRoot非送信、保存後Resolver、二重操作／終了抑止を確認。R30のAPI／DB修正と実結合が残るためIN_PROGRESS。

UI Test内でJavaScript source文字列からchild.mjsを手書き生成している。AGENTS.mdの「手書きのTooling・Test・評価用FixtureはTypeScript／TSXで実装し、型検査へ含める」に合わせ、tests/unit/fixtures/runner-repository-setup-child.tsへ子process fixtureを定義する。既存tsconfig.test.jsonのtests/**/*.ts収集を使い、test compileが生成した.jsを実行する。Swift fixture自体はNative Testとして保持。fixtureの一時Pathを渡す必要があればTest専用argvを使い、秘密値や実ユーザー登録は使わない。

機能の追加拡張はせず、同UI Testと型検査・diff checkだけ再実行すればよい。成功済みの全体Test・Native Buildを同一Sourceで再実行しない。未署名・実API未結合・実画面視覚確認未実施は維持して報告する。

## Coordinator受入検証（2026-10-03）

attempt-01／02のReportと実差分を確認し回収した。Git identityの事前検証、Owner／Project／Repository照合、localRoot非送信、既存local Storeと同じDirectoryへの保存、失敗再試行、Native操作中の終了・二重操作抑止をレビュー済み。手書きJS fixtureは型検査対象TSへ置換済み。局所Test／型検査／Native Build／diff checkの成功を確認し、通常RunnerへR31の10Pathを統合した。

R30 DONE後、型検査したCoordinator専用TS fixtureで、信頼済みのloopback HTTPS→実Control Plane Route／Device認証／専用awop_test→実RunnerのGit検証／Binding Store保存／別StoreインスタンスからResolver再読込が成功。network payloadにlocalRootがないこと、RunnerがPAUSEDを維持すること、合成登録・Git fixture・serverのcleanupも確認した。実ユーザー登録・Keychainへは触れていない。owner-only LogはGit対象外acceptance-artifacts/AWOP-05-10-R30/runner-api-e2e-local.logに保持。

Native実操作fixtureでkeyboard／AX label／確認取消／失敗再試行を確認済み。実画面のLight／Dark視覚確認は未実施で、読み上げを実測したとは報告しない。配布済み版はまだ0.1.14。本入口を含む新版の署名・公証・ローカル配信は別配布Ticketで継続する。Commit／Push／PR未実施。
