# AWOP-09-21-C10: Project単位のProvider／Adapter許可を認可経路から除く

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/05-local-runner.md`（8.7 Local Runnerの実行境界）、`requirements/09-interface-and-artifacts.md`（15.4 AI CLI、16.1 Control Serverへ保存する情報、16.4 監査対象、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C1
- 所有Repository：`awop-control-plane`

## 目的

Project単位のProvider／Adapter許可を認可経路から除く。

## Write Scope

- `src/control-server/provider-permission.ts`
- `src/control-server/persistence/provider-permission/`
- `src/control-server/runner-transport/task-transport.ts`
- `src/app/api/projects/`
- `prisma/`
- `tests/`

## 対象

- [x] Project AdminとRunner OwnerのProject単位Provider／Adapter個別許可をAI CLI起動条件から外す
- [x] Control PlaneのTask配送・実行結果受付でProject単位Provider／Adapter許可を要求せず、Task権限とRunner／Repository Bindingを検査する
- [x] 認証済みRunnerから受けた実行結果のCLI・Adapter・Providerを、本番受付経路からExecutionに紐づけて監査保存する
- [x] 旧許可設定API／保存値の扱いを移行条件に従って整理する

## 対象外

- RunnerのCLI Adapter実装、Repository由来Command通信許可の緩和

## 受け入れ条件

- [x] Project単位の旧許可がなくても認証済みCLIは正規のTaskで利用できる
- [x] Project単位の旧許可がなくてもControl Planeは正規のTaskをRunnerへ配送し、旧許可Dataを認可判断に使わない
- [x] Runnerの認証済みProject Scopeに属するExecution結果から、実際に使ったCLI・Adapter・Providerを本番経路で監査保存する。同じ値の再送は冪等で、別値との衝突は拒否する
- [x] Task権限とRunner／Repository Bindingは引き続き検査され、Provider Accountの認証情報など秘密値はControl Planeへ保存しない

## 検証

- [x] 認可・移行・監査のUnit／Integration／DB Gate

## 実装メモ

所有Repositoryは`awop-control-plane`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。

## Coordinator Review（readiness）

依存C1はDONE。C8もDONEとなり、同Repositoryに残る受入済みC8の変更PathはProvider Permission実装Pathと分離している。既存C8差分を保持し、C10固有の変更だけを行う前提でREADYとする。DB Gateは実装後、Coordinator環境の専用`awop_test`で最終受入前に確認する。

## Coordinator Review（attempt 1）

completed Reportを回収した。Unit／型検査／Migration生成等は成功しているが、Ticket必須の認可・移行・監査DB Gateは未実施。C10は`IN_PROGRESS`のまま受入保留とする。

## Coordinator Review（attempt 2）

実DB統合テストの追加を確認し、partial Reportを回収した。Coordinatorが専用loopback `awop_test` で追加テストを実行したところ、Project Bの監査記録作成時に`EXECUTION_PROVIDER_AUDIT_CONFLICT`となった。テストが全記録へ同じ主キーを指定していることが原因。テストIDを一意化し、DB Gateを再実行する。C10は`IN_PROGRESS`のまま継続する。

## Coordinator Review（attempt 3）

attempt 3 Reportはすでにcoordination stateの`REVIEW`として回収済みであり、再度の`_collect`は`cannot collect a report from REVIEW`で拒否された。Workerは監査FixtureのIDをProjectごとに分け、局所型検査・Build・Lint・Unit・Migration検証を通過させた。Coordinatorが専用loopback `awop_test`でfocused DB Integration Gateを再実行し、1件成功した。

実差分レビューでは、追加された`evaluateProviderExecutionAuthorization`と`createExecutionProviderAuditRepository`に本番呼出箇所がなく、監査テーブルが実行結果受付から書き込まれないことを確認した。また、Runnerへ渡すCommandの`providerPermissionEnvelope`は`task-transport.ts`で引き続き構築・送信される。設定APIの表示項目を除いただけでは、Project許可を認可経路から外したことも、実Provider／Adapter監査を維持したことも確認できない。そこでWrite Scopeと受入条件を本番Task配送・結果受付まで明示して更新した。C10は`IN_PROGRESS`のまま修正を継続する。

## Coordinator Review（attempt 4）

completed Reportと実差分を確認した。Project Provider／Adapter許可をTask配送条件から外し、認証済みRunnerからのAI_CLI Result ingressにExecution単位のProvider／Adapter監査を接続している。`providerPermissionEnvelope`は配送Commandから除かれ、Task・Runner／Repository Bindingの既存認可後にResultを処理し、監査値の再送冪等・不一致拒否とCredential非保存を扱う実装である。Worker報告のUnit／型検査・Build・Lint・DB Migration検証は成功したが、報告ではDB Gateを省略していた。

CoordinatorがNode 24の専用loopback `awop_test`で現SnapshotのDB Gateを実行した。監査RepositoryのDB Testは成功したが、同一Fixture Schemaで先行Testが登録したCredential Digestを、次のTest Fixtureが再利用してUnique制約違反になった。失敗は本番IngressのAssertionより前のFixture生成時であり、Result ingress経由の監査記録をDBで確認できていない。FixtureごとにCredential Digestを一意化し、専用DB Gateの2 Testを通すまでC10は`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 5）

Worker Reportは`blocked`だが、`local-test-db`環境ProfileがUnavailable／unsafeと判定され、Codex exec開始前に終了している。コード変更・Validationは発生しておらず、これは実行環境のretry可能な失敗でTicket前提のBlockerではない。Ticketを`IN_PROGRESS`のまま維持する。WorkerにはDB不要のFixture修正と通常の局所Validationを`none` Profileで再依頼し、専用`awop_test` GateはCoordinatorが修正Snapshotで実施する。

## Coordinator Review（attempt 6）

completed Reportを収集し、C10に属する11 Pathだけを実差分と照合して記録した。Worker報告のMigration生成・型検査・Lint・Unit・Build・差分Checkは成功したが、専用DB Gateは再びスキップされた。Coordinatorが前回Gateで確認した失敗原因は未修正で、統合Test FixtureはCredential Digestを`a`／`b`の固定64文字で毎回再利用している。同一Temporary Schemaで2本のDB Testが順にFixtureを作るため、後続TestがCredential DigestのUnique制約に違反してFixture作成時に失敗する。Credential IDなどFixtureごとに変わる値からDigestを一意に作るTest修正を再依頼し、C10は`IN_PROGRESS`のまま維持する。修正後にCoordinatorが専用`awop_test` Gateを再実行する。

## Coordinator Review（attempt 7）

completed Reportの変更はC10 DB Fixture 1 Pathであり、既存のC10／C8差分に重複変更はない。Credential DigestはFixture固有のCredential IDからSHA-256で生成され、前回のUnique制約違反を解消している。Worker報告の型検査、Lint、Build、C10 Unit 6件、Task Transport Unit 16件、Migration検証、差分Checkは成功。CoordinatorのNode 24専用loopback `awop_test` Gateでは、Token-free Provider／Adapter監査のDB永続化・同値再送・異値衝突・Project分離と、本番Task claim／Result ingress経由の監査保存・再送・衝突拒否の2 Testが両方成功した。

実差分ではTask配送から`providerPermissionEnvelope`を除き、認証済みRunner Result受信前に既存のTask・Runner／Repository Bindingを検証し、その後にCLI・Adapter・ProviderをExecutionの監査記録へ保存することを確認した。旧Permissionテーブルは既存Dataを保持しつつ、Task認可経路とRunner配送で参照せず、Project Settings APIの応答からもProvider／Adapter許可を除いている。監査DataにProvider Account認証情報はなく、旧Envelope参照も`src`／`prisma`にない。C10のACと必須Gateをすべて確認し、`_accept`可能と判断する。

## Coordinator Acceptance

attempt 7の実差分、全受け入れ条件、専用`awop_test` Gate 2件、Workerの必須局所Validationを確認し、`npm run agents -- _accept AWOP-09-21-C10`でDONEへ受け入れた。
