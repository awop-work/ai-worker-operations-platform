# AWOP-05-11-C6-R3: 配布Runnerのservice起動失敗修正

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.6、8.7
- 対応AC：AC-08、AC-18、AC-21
- 依存：AWOP-05-11-C2、C5。C6-R2の局所署名済み固定配布物とC6 attempt-16の実Gate失敗を入力とする。C6-R2全体の受入は待たない
- Environment Profile：`none`。実`awop_test`・loopback TLS・局所署名済み配布物の最終GateはCoordinatorが行う

## 目的

登録済みの配布Runner Hostが`service`起動時にSession Routeへ到達する前に終了code 1となる原因を特定し、既存Production Task Hostの最小修正で起動を成立させる。

## Write Scope

- `main.ts`（`service`起動失敗の安全な固定理由分類が必要な場合だけ）
- `remote-cancel-production-host.ts`（配布Hostの起動構成に限る）
- `remote-cancel-http.ts`（C5 Authority応答の検証後、Credential Lifecycleへ渡すmetadataの時刻変換に限る）
- `tests/unit/awop-05-11-c2-production-host.test.ts`（対象の起動・否定系回帰に限る）
- `tests/unit/awop-07-12-r6-remote-cancel-http.test.ts`（Authority応答の変換・不正値の拒否回帰に限る）

上記外のRunner Source、配布Bundle Script、Control Plane Fixture、Protocol契約、Schemaを変更しない。追加Pathが不可欠な場合は、編集前に原因と最小Scopeを`partial` Reportで返す。

## 対象

- [x] 固定C5 ProtocolとC6-R2局所署名済み配布物を読み取り専用で照合し、登録済み`service`の起動段階を安全な固定理由で切り分ける
- [x] 特定した起動欠陥だけを直し、同じRunner lifetime内のTask SessionとRemote Cancel loopの既存構成を維持する
- [x] 登録State・Credential・必須設定がない場合のfail-closed、秘密値を含まない診断、起動回帰Testを確認する

## 対象外

- C6の実DB／TLS Test Fixture、Control Plane／Protocol Source、Task配送契約の変更
- Keychain identity・Profile・署名方式の変更、Apple notarization、公開配布
- WSS、custom server、新Queue、汎用起動診断基盤、Remote Cancel／Task lifecycleの再設計

## 受け入れ条件

- [x] 起動失敗の原因と修正箇所を固定codeと再現可能な局所Testで示し、Raw Log・Credential・ローカル絶対PathをEvidenceに含めない
- [x] C6と同じ局所署名済み配布経路で、登録済み`service`が終了code 1の早期終了を起こさず、実loopback TLSの認証済みSession Routeへ到達する
- [x] 未登録・不正State・Credential不足などではTask開始前にfail closedし、既存Remote CancelとTask Hostを二重起動しない
- [x] 対象Unit／Integration、Runner Typecheck、Native／配布Build、`git diff --check`が成功する。C6のSession→Claim→Result→Reconnect全体の合否はC6で判定する

## 検証

- [x] 対象起動・否定系Test、Runner Typecheck、Build、`git diff --check`
- [x] Coordinatorが修正Snapshotから隔離配布物を生成・局所署名し、同じ専用`awop_test`・実loopback TLS・Production Route Gateを再実行する

## 起票根拠とREADY Gate（2026-09-24）

C6 attempt-16を回収後、Coordinatorがchecksum一致のC6-R2局所署名済み配布物を使って専用`awop_test`・実loopback TLS・Production Routeの必須Gateを実行した。診断Unit 6 pass、必須統合Test 1 fail、skip 0。無効Pairing CodeはHTTP 401、有効登録POSTはHTTP 200、合成Keychain保存と登録State一致まで確認済みである。最初の`service`は終了code 1、signalなし、Session／claim／Heartbeat／Result Routeは未観測で、出力の安全な固定分類は`configuration-error`だった。未知の起動例外は現在のRunner配布物で汎用メッセージへ変換されるため、この分類だけでは内部原因は分からない。C6 Fixtureと配布物のState／Binding形式照合では不一致を確認できなかった。

C2／C5はDONE。C6-R2の配布変更はWorker差分・局所署名・実Keychain CRUDまで確認済みで、Runner本TicketのWrite Scopeと非重複である。C6はControl Plane Test／Fixtureを所有し、本TicketはRunnerの起動Sourceだけを所有する。実Gateに使う署名済みArtifactは仕様Repository相対`implementation-tasks/acceptance-artifacts/AWOP-05-11/awop-runner-c6-r2-attempt-03/signed-local/`に保持する。WorkerはProfile／証明書／Credentialを読み取ったり署名を実行したりせず、製品起動境界の最小修正と局所Testを行う。Coordinatorが修正後の新配布物で実Gateを確認する。

## Coordinator Review（2026-09-24）

attempt-01はコード変更なしの`partial`として回収した。Workerは固定Protocol参照と局所署名済みBundleの実装を読み取り専用で照合し、既存Unit 328件、Typecheck、Native Build、差分checkを通した。既存の登録済み`service` UnitはCredential Lifecycleをmockするため、実Keychain／Authority／loopback TLSを含むC6の起動失敗を再現しない。Coordinatorの実Gateには`configuration-error`・終了code 1・Session未到達までの固定情報しかないため、根本原因は未確定。次attemptでは本TicketのWrite Scope内で`service`起動の失敗段階を固定codeへ分類し、未知Errorのmessage・stack・Credential・URL・Pathを出力しない対象Testを追加する。Credential Authority照会の成否も固定結果で区別できる場合だけ含める。診断のみで修正原因を推測せず、Coordinatorが新しい局所署名済み配布物の実Gateから固定codeを回収して次の最小修正を決める。全Unit Testの再実行は不要で、変更に対応する局所検証を優先する。

attempt-02は`remote-cancel-production-host.ts`に固定stage／reason診断とAuthority結果の固定分類を追加し、対象Unit 2件、Typecheck、差分checkを通して`partial`で回収した。Coordinatorは変更SnapshotをNative Buildし、固定Node runtimeから新しい未署名配布物を生成・verifyした。既存Runner対応ProfileとDeveloper ID Application identityでAppleへ送信せず局所署名し、App全体のdeep strict verifyを確認した。新しい隔離配布物は仕様Repository相対`implementation-tasks/acceptance-artifacts/AWOP-05-11/awop-runner-c6-r3-attempt-02/signed-local/`に保持し、Archive SHA-256は`187c84780f4ff27f2ed2db25d96c01ffe679ac17e704b231dfa0caef53799ef3`。C6の実Gateは6 pass／1 fail／skip 0で、依然`service`が終了code 1、Session未到達だった。現C6 Fixtureは新しい固定stage／reason行を安全な結果へ抽出しないため、[C6](./AWOP-05-11-C6-live-three-repository-gate.md)のTest専用Scopeで抽出を加えた後、同じ配布物のGateから停止段階を確定する。R3の原因修正と受入はその結果まで保留する。

C6 attempt-17後の同じ署名済み配布物・専用`awop_test`・実loopback TLS Gateは8 pass／1 fail／skip 0で、最初の`service`は終了code 1、Session Route未到達だった。R3が追加した固定診断は`session-startup:unknown-error`を示した。登録State、runtime configuration、Credential Authority setup、Remote Cancel host、Task transport／hostの外側の構成を越え、`runInstalledRunnerTaskService`から最初のSession Routeに至る内部で失敗している。次attemptは`main.ts`のProduction lifecycleでIngress options／composition／connect／reconcile等のどの境界が失敗するかを安全な固定codeで区別し、原因が確定した最小修正だけを行う。未知Errorの内容・Credential・URL・Pathを出力せず、局所回帰Testを追加する。Coordinatorが変更Snapshotを再配布・局所署名して実Gateを再確認する。

attempt-03は`main.ts`のProduction lifecycleへ`ingress-options`、`ingress-composition`、`session-connect`、`reconnect-reconciliation`の固定stage診断を追加し、`remote-cancel-production-host.ts`から同じ固定callbackを渡した`partial`として回収した。対象Unit 3件、Typecheck、Test compile、差分checkは成功した。実Gate用の新Artifactは未生成。現C6 Fixtureのallowlistはこれら4 stageを認めないため、C6のTest専用Scopeで先に追加し、未知stage／reasonとRaw LogをEvidenceへ含めない回帰Testを確認する。その後、CoordinatorがR3 attempt-03 Snapshotを新しい隔離配布物へBuild・局所署名し、専用`awop_test`・実loopback TLS Gateで停止stageを確認する。原因修正とR3受入は未完了。

Coordinatorはattempt-03 SnapshotからRunner Native／TypeScript Buildと未署名Bundle生成・verifyを行い、既存Runner対応ProfileとDeveloper ID Application identityでAppleへ送信せず局所署名した。Appのdeep strict verifyは成功した。新Artifactは仕様Repository相対`implementation-tasks/acceptance-artifacts/AWOP-05-11/awop-runner-c6-r3-attempt-03/signed-local/`に保持し、Archive SHA-256は`e737fb26df38d40414adcb7c65dad7ea6fff25e32a34cb43ce2a7a7dec094f2c`。C6 attempt-18のallowlist修正と実Gateは未確認であり、R3は`IN_PROGRESS`を維持する。

C6 attempt-18後の同じArtifact・専用`awop_test`・実loopback TLS Gateは8 pass／1 fail／skip 0、Session Route未到達、終了code 1だった。C6の結果には外側の`session-startup:unknown-error`が表示されたが、現Fixtureは複数の固定診断行の最後を採用するため、内側4 stageの失敗が先に報告されたか未確認である。C6の固定分類を最初の失敗stage優先に直して同じArtifactを再実行するまで、R3の実原因は未確定とする。

C6 attempt-19後の同じ実Gateは8 pass／1 fail／skip 0で、最初の固定失敗stageを`session-connect:unknown-error`と確認した。Session RouteへのRequestは未観測。`RunnerTransportSession.connect()`はCredential inspect後にConnectorを呼ぶため、現EvidenceではCredential Authorityの拒否とConnector開始失敗を分けられない。R3の修正箇所を決める前に、C6のTest専用Scopeで既存Runner固定`credential-authority`結果とAuthority Routeの数値HTTP statusを抽出し、同じ署名済みArtifactの実Gateで確認する。R3は`IN_PROGRESS`を維持する。

C6 attempt-20後の同じ実Gateは10 pass／1 fail／skip 0。credentials RouteはHTTP 200に到達したが、Runnerの固定Credential Authority結果は`authority-paused`、Session Routeは未観測で終了code 1だった。HTTP statusだけではResponse判定やKeychain読取りの失敗を区別できない。次attemptはR3のWrite Scope内で、既存`CredentialLifecycleDecision.reasonCode`の固定enumだけを安全な起動診断へ含め、Keychain read／Authority Response解釈のどの境界がPAUSEDを生んだか局所Testと実Gateで確認する。原因が確定するまで仕様を推測して修正せず、Runner外のSourceが必要なら`partial` Reportで対象を明示する。

attempt-04は`CredentialLifecycleDecision.reasonCode`を既存`CredentialReasonCode` enumで検証してから`credential-authority`の固定診断へ渡す変更を`partial`で回収した。未知値は`authority-paused`へ退避し、対象Unit 7件、Typecheck、差分checkは成功した。実配布物は未生成で、PAUSEDの実理由は未確認。C6 Fixtureは現在、大文字とunderscoreを含む固定理由を許可しないため、Test専用Scopeで既存enumの6値だけを追加し、未知値・Raw Log・Credentialを除外する局所Testを行う。その後、CoordinatorがR3 attempt-04 Snapshotを新しい隔離配布物へBuild・局所署名し、専用`awop_test`・実loopback TLS Gateから固定理由を確認する。R3の根本修正と受入は保留する。

Coordinatorはattempt-04 SnapshotからNative／TypeScript Buildと未署名Bundle生成・verifyを行い、既存Runner対応ProfileとDeveloper ID Application identityでAppleへ送信せず局所署名した。Appのdeep strict verifyは成功した。新Artifactは仕様Repository相対`implementation-tasks/acceptance-artifacts/AWOP-05-11/awop-runner-c6-r3-attempt-04/signed-local/`に保持し、Archive SHA-256は`77933f25289288d6d7eafbea91767d962e2a1fdab9f163917146aaee6a571d9d`。C6 attempt-21の固定理由allowlistと実Gate結果はまだ未確認で、R3は`IN_PROGRESS`を維持する。

C6 attempt-21後の上記Artifact・専用`awop_test`・実loopback TLS Gateは11 pass／1 fail／skip 0。credentials RouteはHTTP 200、Runnerは`credential-authority:CREDENTIAL_UNAVAILABLE`の後に`session-connect:unknown-error`で終了code 1、Session Route未到達だった。`CREDENTIAL_UNAVAILABLE`には複数の発生箇所があり、この結果だけでRunner Sourceの修正箇所は確定しない。C6 Fixtureが実Authority ResponseのProtocol検証結果と固定decision分類を安全に抽出し、同じArtifactの実Gateで境界を特定するまで、R3は`IN_PROGRESS`を維持する。

C6 attempt-22を回収後、同じArtifact・専用`awop_test`・実loopback TLS Gateは11 pass／1 fail／skip 0。実credentials Route応答は固定C5 Protocolで`valid`、`operation=inspect`、`decision.status=CURRENT`、metadataは存在し形式も`valid`だった。Runnerはなお`CREDENTIAL_UNAVAILABLE`でSession Route前に終了した。読み取り専用のSource照合では、C5 wire ProtocolとControl Planeがmetadata時刻をISO文字列で返し、`remote-cancel-http.ts`がそのまま`CredentialLifecycle`へ渡す一方、Runner内部の`parseDeviceCredentialMetadata`は`Date`を要求する。30日期間の定数は両側で一致する。この変換境界が実Gate失敗の具体的な原因候補である。次attemptでは上記2 PathだけをWrite Scopeへ追加し、Protocol検証後の日時変換と不正値のfail-closedを局所回帰Testで示す。Credential、Response body、Raw Log、URL、ローカル絶対PathをEvidenceへ含めない。Coordinatorは修正Snapshotを新たに配布・局所署名し、必須Gateを再実行する。受入は保留する。

attempt-05は既存のProtocol検証後にAuthority metadataのISO時刻を内部`Date`へ変換し、正常・不正・非正規時刻とTTL不一致の回帰を追加した`partial`として回収した。Workerの対象Unit 17件、Typecheck、Native／TypeScript Build、差分checkは成功。Coordinatorが対象Runner Integration 1件を追加確認し、Session→claim→Heartbeat／Result→disconnect→reconnectがpass、skip 0だった。修正Snapshotから未署名配布物を生成・verifyし、既存Runner対応ProfileとDeveloper ID Application identityでAppleへ送信せず局所署名した。App全体のdeep strict verify、Entitlements／埋込みProfileの一致、配布物内`remote-cancel-http.js`とBuild出力の一致を確認。Artifactは仕様Repository相対`implementation-tasks/acceptance-artifacts/AWOP-05-11/awop-runner-c6-r3-attempt-05/signed-local/`に保持し、Archive SHA-256は`c400b15be4a390add679259ea8f3e55bf9817d390ab84669366c9cf4e9a7b861`。

同Artifact・専用`awop_test`・実loopback TLSのC6 Gateは11 pass／1 fail／skip 0。Runner Credential Authorityは`authority-available`、認証済みSession RouteはHTTP 200、Heartbeat Routeも受理され、RunnerはResult Routeまで到達した。従前の`service`早期終了は再現しない。残る失敗はControl PlaneのResult RouteがHTTP 503を返し、Result受理とC6全体Gateは未完了である。R3の起動修正Scopeに関する受入条件と検証は満たしたため、Control Plane Result Routeの問題を非重複Follow-upへ渡す。

attempt-06は追加製品変更なしで上記Coordinator Gateと対象検証を照合した`completed` Reportとして回収した。CoordinatorはR3差分、受入条件、対象Unit 17件・Integration 1件、Typecheck、Native／配布Build、局所署名、deep strict verify、Archive checksum、差分checkを確認し、`_accept`した。C6全体のResult以降は[C6-R4](./AWOP-05-11-C6-R4-production-result-route.md)とC6に残す。
