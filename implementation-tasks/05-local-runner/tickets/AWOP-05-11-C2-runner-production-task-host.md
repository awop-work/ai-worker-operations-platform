# AWOP-05-11-C2: Runner Production Task Host

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.2、8.3、8.4、8.6、8.7、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.1
- 対応AC：AC-07、AC-08、AC-18、AC-21
- 依存：AWOP-05-11-C0、AWOP-05-03、AWOP-05-04、AWOP-05-05、AWOP-05-06、AWOP-05-07、AWOP-05-08-I1-R3、AWOP-05-08-I1-R5、AWOP-05-09、AWOP-07-12-R6
- Environment Profile：`none`

## 目的

一般Task用HTTPS pullを実装する本番`RunnerTransportConnector`／`RunnerTransportChannel`を既存Task ingressへ接続し、native Host／LaunchAgentの`service`起動でTask lifecycleとRemote Cancel loopを同じRunner lifetimeに構成する。

## Write Scope

- `task-transport-http.ts`（新規）
- `main.ts`
- `remote-cancel-production-host.ts`（installed service compositionの統合だけ）
- `runtime-configuration.ts`（一般Task transportの安全な設定読込だけ）
- `tests/unit/awop-05-11-c2-production-host.test.ts`（新規）
- `tests/unit/awop-05-11-c2-runtime-configuration.test.ts`（新規）
- `tests/unit/awop-05-11-c2-task-transport.test.ts`（新規）
- `tests/integration/awop-05-11-c2-task-transport.test.ts`（新規）
- `package.json`（受入済みC0の固定`@awop/protocol`参照更新だけ）
- `package-lock.json`（同上）

既存Task実行、Process／OS isolation、Keychain、Credential lifecycle、Operation Journal、Checkpoint、Reconnect、Repository Binding、Remote Cancel Finalizer、配布Script、Native launcherを再実装しない。追加Pathが必要な場合は既存責務との接続理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [x] Protocol C0の固定Endpoint／validator／serializerを使うHTTPS `RunnerTransportConnector`／`RunnerTransportChannel`を実装する
- [x] Keychainから取得したDevice Credentialをtransient Authorization headerだけへ置き、Session確立後にCommandを1件ずつclaimする
- [x] claimした`command`を既存`RunnerTransportSession`と単一`RunnerTaskIngress`へ渡す
- [x] Result／Event／Artifact／Git operation report／Heartbeatを同じSession／GenerationのChannelから送信する
- [x] Heartbeat 10秒とLease更新をTask executionのblockから独立して継続する
- [x] Network timeout、poll、再送でOperation IDとpayload digestを維持し、旧SessionのChannelを閉じる
- [x] installed `service`起動でTask lifecycleと既存Remote Cancel loopを同じAbort／cleanup境界へ構成する
- [x] Registration、Credential、Repository Binding、OS capabilityのどれかが不足する場合はTaskを開始せず`DISABLED`／`RELEASE_BLOCKER`にする

## 対象外

- WSS、custom socket、Browser接続、Control Plane DBアクセス
- 新しいTask実行経路、別のspawn経路、Operation Journal／Checkpoint／Reconnectの再設計
- Credentialのargv／環境変数／file／Log保存
- Signing、notarization、DMG／PKG、公開Upload、実GitHub／AI Provider操作

## 受け入れ条件

- [x] 本番Connector／Channelの実装がTest Fixture外に存在し、`RunnerTransportSession`へ注入できる
- [x] 有効なinstalled stateではnative Hostの`service`起動が一般Task claimを開始し、`production-wire-unavailable`で終了しない
- [x] Command、Cancel、Lease失効、Reconnectが同じ`RunnerTaskIngress`とOperation Journalを利用する
- [x] 通信断後は旧Channelを閉じ、新SessionでReconnect照合を完了するまでTaskを再開しない
- [x] Remote Cancel loopが一般Taskの重いExecution枠に依存せず継続する
- [x] Credential、Token、Raw Log、Command出力、Local absolute Pathを送信・永続化・表示しない

## 検証

- [x] Unit：Connector／Channel、timeout、retry、stale Session、redaction、未構成fail-closed
- [x] Integration：loopback HTTPSでSession→claim→Task ingress→Heartbeat／Result→切断／再接続
- [x] installed serviceでTask lifecycleとRemote Cancel loopの同時起動・cleanup
- [x] `npm run typecheck`、対象Test、`npm run test:integration`、`npm run build`
- [x] `git diff --check`
