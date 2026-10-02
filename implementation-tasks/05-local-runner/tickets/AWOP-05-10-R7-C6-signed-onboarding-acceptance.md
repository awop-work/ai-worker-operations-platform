# AWOP-05-10-R7-C6: 署名済みAppの登録・Session統合受入

- 状態：DONE
- Group Branch：coordination/awop-runner-download-20261001
- 優先度：P1
- 親：AWOP-05-10-R7
- 所有Repository：awop-control-plane
- 依存：AWOP-05-10-R7-C0、AWOP-05-10-R7-C1、AWOP-05-10-R7-C2、AWOP-05-10-R7-C3、AWOP-05-10-R7-C4、AWOP-05-10-R7-C5（全DONE）
- 見積もり：0.5人日

## 目的

親の最後の統合Gateを、署名/公証済み0.1.6 Appと専用awop_test隔離Schema・ローカルTLSで確認する最小の実行用Integrationを用意する。既存C6-live-transportの安全なTLS/隔離Schema/実署名App実行手順を参考にし、巨大なTask/VM負荷試験をコピーしない。新規製品機能を追加しない。CoordinatorがAWOP_R7_RUNNER_APP_PATHで署名済みAppを指定して実行する。Workerは署名・Apple送信・実Keychain・HOME install・外部接続を行わない。

C1のPOST Pairing Code Routeと既存register/Session接続をPrisma-backed本物のproduction Repository/transportへつなぎ、固定合成Ownerだけで登録後のownerRunner readが更新することを確認する。認証は既存Application Session fixture/CSRFを利用し、TLS検証を無効化しない。loopback TLS証明書は試験生成し専用子ProcessのNODE_EXTRA_CA_CERTSだけで利用する。秘密値はstdout/argv/記録に出さず合否とstageだけ。App内registerは--app-onboarding-registerのstdin経路を使い、新しい利用者向けTerminal手順を追加しない。常駐startを実HOMEへ勝手に行わず、隔離home/既存service入口を使えるならその境界で確認し、必須HOME操作があればCoordinatorへ具体的な対象・cleanupを引き渡す。

常駐プロセスが0.1.6の既存Runtimeを使い、SessionがDBで接続済みになることを確認。Task/Codex Runtimeは今回変更されていないため成功済み既存証拠を保持し新しい実Codex外部呼出しやVM環境の再構築を要求しない。製品/開発DBをResetしない。終了時に今回Schema・TLS一時File・子Process・合成Keychain資格情報だけcleanupし残存を確認する。

## Write Scope

- `tests/integration/awop-05-10-r7-signed-onboarding.test.ts`
- `tsconfig.control-plane-tests.json`

## 受け入れ条件

- [x] Code API→App内部登録→既存Session接続→本人Runner readの合否を確認できる最小実行手順を用意
- [x] 専用DB/loopback/TLS/署名済みAppの入力Gateを維持し秘密値を出力しない
- [x] cleanup手順と型検査を確認しCoordinatorの実機実行へ引渡し

## 制約

既存Sourceを修正せず受入ハーネスだけ。仮定で成功扱いせず未成立stageをReportする。型検査対象への1行追加以外、既存の他者設定差分を保持。成功済み全体Testは再実行しない。長い実機試験やStaging/API配置は範囲外。

## attempt 02 の継続指示

attempt 01は入力Gateだけで未完了。既存Gateを繰り返さず、既存pairing-code integrationのPrisma fixtureとlive-transportのTLS/Session adapterを利用して実行部分を完成する。テストを書いた時点で停止せず、型検査を通した実行可能なフローを引き渡す。専用Schemaと隔離HOMEのみ。signed Appの登録コマンドがサービス開始まで必要としない場合は、登録後の既存Runtime Session入口を直接使って接続状態の読取まで検証する。巨大なVM/Taskフローは不要。実機操作はCoordinatorが行うので未実行でもハーネス完成ならcompletedとして具体的な起動Commandとcleanup境界をReportする。

### Coordinator途中レビューで確認が必要な点

署名済みAppのprivate registerはinstall済みを前提とする。隔離HOMEへprivate installを先に実行するか、既存install手順から自分のLaunchAgentへ影響しない境界を組み立てる。LaunchAgentはNODE_EXTRA_CA_CERTSを継承しないので、専用子ProcessでRuntimeを起動する方式と区別し、接続証拠を正確に報告する。SyntheticRunnerCredentialJanitorはprepare(registration)が必須であり、register応答を安全に内部観測して初期化しない限りcleanupできない。既存createLoopbackRouteServerはfresh production Buildと全Auth設定を要求する。既存BuildがR7を含まない場合はそのまま再利用しない。新しい巨大NextBuild依存を作るより、既存production Route/Repository/Sessionを直接loopback TLSへ接続できる最小fixtureを優先する。

Application SessionのFixture keyResolverとcredentials/application.jsonは同じ合成Keyを使うこと（現在の固定29とrandomBytesでは201にならない）。実行前のレビューでこの対応を確認する。SESSIONのDB状態名もPrisma enum正本を確認する。

Control Planeのfresh `npm run build:web`はCoordinatorが今回実行し成功（pairing-codes Routeを含む）。同一Snapshotの再Buildは不要。Session Gateでは、LaunchAgentの固定labelを今回作ったものだけbootoutしてから署名済みAppの既存 `service` を専用子ProcessとしてNODE_EXTRA_CA_CERTS付きで起動できる。信頼CAの継承がないLaunchAgentを待ち続けない。これはLoopback fixture限定の起動方法であり、利用者の導入手順を変更しない。子Processの終了とsynthetic credential cleanupをfinallyで保証する。

Coordinatorの実行結果：専用DB/TLS/signed Appを指定した対象2件はbefore hookの`R7 isolated integration fixture setup failed`で失敗（0 pass、0 skip、約9秒）。秘密情報を含む元エラーをそのまま表示せず、setup stage名と例外名/codeだけを付け、失敗箇所を分類できるようにする。成功扱いせず、このFixture不成立を修正してから継続。通常Control Planeの別作業Sourceは触らない。

C7で実App installのリンク不具合を修正し、Release Versionを0.1.7にする。実Gate入力は修正版signed0.1.7へ変更するためhardcoded0.1.6を更新する。C7が署名済みArtifactを用意するまで実機実行はCoordinatorが待つ。上記before failureはリンク不具合より前のsetupなので、Stage分類も必ず修正する。

### attempt 04 の修正対象

診断付き実行は `stage=next-route-server-start; exception=Error` で失敗した（0 pass/0 skip）。現行createProductionGitHubOAuthProviderはNODE_ENV=productionでclient-id/client-secret Credentialを必須とするが、Fixtureはその2ファイルを作っていない。NextがRepositoryの.env.localを読むため名前も既存設定を拾う。固定の試験専用名をenvironmentForOriginのAWOP_GITHUB_OAUTH_CLIENT_ID_CREDENTIAL／AWOP_GITHUB_OAUTH_CLIENT_SECRET_CREDENTIALへ指定し、同じcredentialsDirectoryへ明らかな合成値をmode0600で作る。OAuth Routeは呼ばず外部通信なし。ユーザーの本物Credentialを読まない。署名済み入力VersionをC7の0.1.7へ揃える。全体Build/型検査の再反復ではなく対象ハーネスの型検査・Lintのみ。Coordinatorへ実行を引き渡す完成報告とする。

### attempt 05 の確定した不足設定

固定分類の子Process診断で `AWOP_LIVENESS_CONCURRENCY` が未設定でNext startupが拒否されることを確認。現行production RuntimeはSafety Queueの7設定を必須とする。environmentForOriginに `AWOP_LIVENESS_CONCURRENCY=1`、`AWOP_LIVENESS_BATCH_SIZE=1`、`AWOP_CANCEL_CONCURRENCY=1`、`AWOP_CANCEL_BATCH_SIZE=1`、`AWOP_RESULT_CONCURRENCY=1`、`AWOP_RESULT_BATCH_SIZE=1`、`AWOP_SAFETY_POLL_INTERVAL_MS=100`を試験専用の有界値として設定する。全Queue/状態は専用Schemaに限定。Production閾値判断はしない。これら既存必須設定のFixture不足だけを修正し、過去の成功済みBuildを繰り返さない。

### macOS検証Contextの復元（製品不具合と区別）

0.1.7の再構成配布物は通常のNode/既定HOMEで署名検査を通る。App同梱Nodeを隔離HOMEで実行すると、`/usr/bin/security cms -D`だけがexit1になって同じ検査が失敗する（コマンド名のみの診断で確認）。これは実ユーザーのKeychain Contextが隔離HOMEで失われる試験環境差。署名/公証/証明書検査を弱めず、実HOMEへのinstallも不要にする。

FixtureのApp子Processだけに試験用NODE_OPTIONS preloadを注入できる。生成するpreload（SourceはこのTS fixture内）はnode:child_process.spawnSyncをwrapし、command===/usr/bin/securityかつargs[0]===cms、argsに-Dを含む場合だけ、env.HOMEをCoordinator親Processの通常HOMEへ戻して元のspawnSyncを呼ぶ。その他のコマンドとAppのHOME/導入先/登録状態は隔離HOMEのまま。syncBuiltinESMExportsを使う。親HOME値は環境変数で渡しSource/ログ/argvへ含めない。NODE_OPTIONSは専用App子Processに限定（Next/通常dev/User環境へ設定しない）。CMS検査を省略、-n指定、署名Gateのmock、TLSの無効化は禁止。今回生成preloadはFixture cleanup対象に含める。この設定復元はMac検査だけの境界で、製品導入手順を変更しない。

### attempt 07：install子Processへの注入漏れ

attempt06はregister/serviceへappChildEnvironmentを適用したが、isolated-home-installのspawnSyncだけchildEnvironmentのまま。最初に署名検証するinstallもappChildEnvironmentへ置き換え、同じfixtureのrestore-macos-security-context.mjsを指定する。この呼出しだけを修正して対象Lint/差分確認する。成功済み全体型検査は反復しない。

### attempt 08：TLS proxyと同期Fetch子Processの待合せ

実機Gateは入力検査1pass、その後Code発行前のtrustedFetchでresponse invalid（1fail/0skip）。createLoopbackRouteServerのHTTPS proxyはこのTest Processのevent loop上で動く一方、trustedFetchはspawnSyncで同じevent loopを停止している。trustedFetchをasync spawnへ変更し、stdinへ現行JSONを渡してcloseまでawait、限定Timeout/終了cleanupを保持する。2か所の呼出しもawaitする。TLS信頼CA、秘密値の非表示、responseFile所有cleanupを維持。例外分類はstage/静的codeだけでRaw stderr/bodyを出さない。製品Source変更・全体再Buildは不要。対象型検査とLintで引渡す。

## Coordinator最終受入Evidence

Coordinatorが署名・公証済み0.1.7 Appを指定し、最新developとC8修正を含むProduction Routeで実行。2 pass / 0 fail / 0 skip。本人Code発行201→App private install→登録/合成Keychain保存→既存serviceのCONNECTED Session→本人Runner読取200を確認。証明書検査/署名検査を維持。試験LaunchAgentはCA継承差のため停止し、同じ署名済みserviceへ専用CAを渡す子ProcessでSession接続を確認した。実Staging/実Codex Taskを今回実行したとは扱わない。cleanup後の専用Schema 0、試験LaunchAgentなし、一時fixture Directory 0、合成Keychain cleanup成功。通常RepositoryへTest/型検査includeを統合済み。
