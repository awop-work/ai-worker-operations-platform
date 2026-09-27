# AWOP-05-11-C6-R4: Production Result RouteのHTTP 503切り分けと修正

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-control-plane`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.6、8.7
- 対応AC：AC-08、AC-18、AC-21
- 依存：AWOP-05-11-C1、C3、C4。C6-R1のProduction Owner共有SnapshotとC6-R3 attempt-05の局所署名済み配布物を固定入力とする。両Follow-upの全体受入は開始条件にしない
- Environment Profile：`none`。実`awop_test`・loopback TLS・局所署名済み配布物の最終GateはCoordinatorが行う

## 目的

実Production RouteでRunner Result POSTだけがHTTP 503となり、Result永続化に進めない原因を特定して修正する。既存の認証・Session・Heartbeat・拒否Contractを維持する。

## Write Scope

- `src/app/api/runner/v1/messages/route.ts`（既知ErrorのProduction bundle境界での分類が原因と確認された場合だけ）
- `src/control-server/runner-transport/task-transport.ts`（Result ingressの具体的な欠陥が確認された場合だけ）
- `src/control-server/persistence/command-outbox/command-result-repository.ts`（Result保存とOutbox状態遷移の原子性が必要な場合だけ）
- `src/control-server/persistence/command-outbox/command-outbox-repository.ts`（同じCommandの再配送停止に必要な最小遷移だけ）
- `tests/unit/awop-05-11-c1-task-transport.test.ts`（Resultの正常・否定系回帰に限る）
- `tests/integration/awop-05-11-c1-task-transport.test.ts`（実DBのResult ingress回帰が必要な場合だけ）

C6の実Gate Fixture、Runner／Protocol Source、Schema、Migration、他Routeを変更しない。追加Pathが不可欠なら編集前に原因と最小Scopeを`partial` Reportで返す。

## 対象

- [x] C6の固定診断と現Production Result Route／ingressを読み取り専用で照合し、HTTP 503が既知の拒否の誤分類か、Result処理の実失敗かを切り分ける
- [x] 原因が確定した箇所だけを修正し、正しいResultの受理とDBの一意な永続化を確認する
- [x] stale／duplicate／不正Payload／別Projectの拒否、未知Errorの503、秘密値非掲載を維持する

## 対象外

- C6のTestを迂回すること、Resultの無条件受理、公開Contract・Protocol変更
- Keychain・署名・Notarization、Task Host／Remote Cancel再設計、他Repository変更

## 受け入れ条件

- [x] 原因を再現可能な対象Testで示し、固定Error分類とResult ingressのどちらを直したか明確である
- [x] Coordinatorの同じ局所署名済みRunner・専用`awop_test`・実loopback TLS Gateで、Result Routeが正常Resultを受理し、DBに一意に保存する
- [x] 既存の認証／Session／Heartbeat／拒否系を壊さず、未知の失敗は503のままfail closedする
- [x] 対象Unit／Integration、Control Plane Test Typecheck、Lint、Production Build、`git diff --check`が成功する。C6全体の再接続・拒否系の合否はC6で判定する

## 検証

- [x] 対象Result正常・否定系Test、Test Typecheck、Lint、Production Build、`git diff --check`
- [x] Coordinatorが修正Snapshotで専用`awop_test`・実loopback TLS・署名済みRunner Gateを再実行し、pass／fail／skipとResult Routeの固定status／outcomeを記録する

## 起票根拠とREADY Gate（2026-09-24）

C6 attempt-22後、RunnerのHTTP Authority metadata日時変換をC6-R3 attempt-05で修正し、対象Unit 17件、Runner Integration 1件、Typecheck、Native／配布Buildと局所署名・deep strict verifyを確認した。同Artifactの専用`awop_test`・実loopback TLS Gateは11 pass／1 fail／skip 0。認証済みSessionはHTTP 200、Heartbeatは受理され、RunnerはResult POSTまで進むが、Result RouteがHTTP 503を返し、Resultの永続化と以降のGateは未確認。再実行も`routeStage=result`、`routeStatus=503`、`resultOutcome=rejected`だった。現Routeは既知の`TaskTransportError`を`instanceof`で分類し、未知Errorを503へ分類する。R1ではProduction bundle間の同種のError identity差が登録Routeの503を生んだが、Resultの503が同じ原因とはまだ断定できない。

C1／C3／C4はDONE。R1のProduction Owner共有Snapshotは実Session／Heartbeat Routeで動作し、R3の署名済みRunner Snapshotは実Result Routeまで到達する。C6はTest Fixtureだけ、R3はRunnerだけを所有し、本TicketのControl Plane Sourceと非重複である。専用DB・TLS最終GateはCoordinatorが行い、Workerは固定Protocolと合成Dataで局所の原因特定・最小修正を行える。外部接続・秘密値・公開操作は不要。以上を確認してREADYとした。

## Coordinator Review（2026-09-24）

attempt-01は`partial`として回収した。Workerは`messages/route.ts`で既知のTask Transport Errorをmodule instanceに依存しない固定codeで分類し、別instance模擬の回帰を追加した。対象Unit 13件、Test Build／Typecheck、Lint、Next.js Production Build、差分checkは成功。Coordinatorは同じC6-R3 attempt-05局所署名済みRunner・専用`awop_test`・実loopback TLSで必須Gateを再実行したが、11 pass／1 fail／skip 0、Result Routeは引き続きHTTP 503、`resultOutcome=rejected`だった。Session HTTP 200とHeartbeat受理は維持した。既知Errorの誤分類だけでは実失敗を解消できていないため、R4の受入を保留する。次にC6のTest専用Scopeで実Result requestを固定C5 Protocolへ照合し、Responseの固定Error codeと合わせて安全に分類する。Protocol不一致かProduction内部失敗かを確認するまで、Resultの永続化仕様を推測して変更しない。

C6 attempt-23の固定診断を加えた同Gateは12 pass／1 fail／skip 0。実Result requestは固定C5 Protocolで`valid`、payload digestは`matched`、ResponseはHTTP 503・固定`TASK_TRANSPORT_UNAVAILABLE`。C1の対象DB Integrationは専用`awop_test`で1 pass／skip 0だった。従ってwire形式と基礎ingressだけでは今回のProduction Result失敗を再現しない。次attemptでは本TicketのSource ScopeでResult Routeの認証、Production bundle境界、`acceptMessage`のResult固有の前段とingressを読み取り専用で照合し、再現可能な局所Testで原因を示した最小修正だけを行う。C6は並行してResult requestの認証・Session identity一致を固定分類する。Source追加が不可欠なら編集前に`partial` Reportで対象を提示する。R4は`IN_PROGRESS`を維持する。

attempt-02は既知の`RunnerAuthenticationError`をmodule instanceに依存しない固定codeでHTTP 401へ分類し、別instance模擬の回帰を追加した`partial`として回収した。対象Unit 14件、Lint、Production Build、差分checkは成功。並行C6編集でWorker側のTest Typecheckは失敗したが、両Worker終了後にCoordinatorが同じSnapshotで再実行して成功した。Coordinatorの局所署名済みRunner・専用`awop_test`・実loopback TLS Gateは12 pass／1 fail／skip 0。Result requestのProtocolとdigestは有効、Credential・Runner ID・Restore Generationは一致する一方、Result Session IDは観測時のDB上の`CONNECTED` Session IDと不一致で、RouteはHTTP 401・`RUNNER_AUTHENTICATION_FAILED`を返した。既知Errorの分類修正は成立したが、Resultの受理・永続化は未達。C6で接続履歴との照合を先に行い、Session切替がRunner、Fixture、Control Planeのどこで起きたか確定してから非重複Scopeへ戻す。R4は`IN_PROGRESS`を維持する。

C6 attempt-26の接続履歴診断を加えた実Gateは13 pass／1 fail／skip 0。Result前に成功したSession connectは4回だが、Result Session IDはそのどれとも一致せず、Routeは引き続きHTTP 401・`RUNNER_AUTHENTICATION_FAILED`。認証拒否は正しく分類されており、現時点でR4のSource Scopeに追加修正を行う根拠はない。C6でResultと実claim・connect要求・DB上の旧Sessionを照合してから、Result不受理の所有Repositoryを決める。R4は`IN_PROGRESS`を維持する。

C6 attempt-27の実Gateは16 pass／1 fail／skip 0。Result Sessionは`CLAIMED`を返したSessionと一致し、接続要求は受理済みだが、DBではResult時点に`CLOSED`。Result RouteのHTTP 401は既存認証Contractに沿う。RunnerのTask／Remote Cancel並行loopによるSession競合を[C6-R5](./AWOP-05-11-C6-R5-runner-shared-session-lifecycle.md)で再現・修正し、新しい配布物でResult受理・永続化を確認する。R4のSource変更を追加せず、R4は`IN_PROGRESS`を維持する。

C6-R5 attempt-01の新署名済みRunnerを使う実Gateでは、Resultは現SessionでProduction Routeへ受理され、従前のHTTP 401は再現しなかった。C6 Testはその後のHeartbeat観測Assertionで停止し、DB一意性・後続拒否系まで到達していない。R4のResult Route受入はC6 Fixtureが実Heartbeatを観測できる修正後の同Gateで判定する。R4は`IN_PROGRESS`を維持する。

## C6実Task後のResult／Outbox整合（2026-09-26）

R12試験専用installed VM経路とC6固定Worktree Markerを揃えた対象ライブCaseで、実Guest Taskの正常Result、Heartbeat、現Sessionとの一致、Result Route受理まで確認した。Caseは0 pass／1 fail／skip 0で、最初のCommand Outbox状態確認が`SENT`（期待`ACKNOWLEDGED`）だった。Result自体は1件保存されたとみられるが、現`createWithOutcome`はResultを保存するだけでCommand Outboxを遷移させず、`claimNext`は期限経過後の`SENT`を再配送候補にする。従って時間待ちで解消する状態ではない。

次attemptはC6のTest期待を削る前に、Result受理とCommand Outboxの既存契約を読み、正常Result保存と同一Transactionで当該Commandを再配送対象外へ遷移できるか確認する。既存`ACKNOWLEDGED`の意味と後続状態との関係を守り、同じResult再送は冪等、異なるpayload／Session／Generation／Projectは副作用なしで拒否する。R4の上記追加Write Scope内で必要最小のSourceと対象Unit／実DB Integrationだけを扱う。仕様上`ACKNOWLEDGED`が誤りと判明した場合は根拠をReportし、C6 Fixtureを勝手に緩めない。C6全体ライブGateと署名済みRunnerはCoordinatorが同じSnapshotで確認する。

## attempt-03の対象DB回帰（2026-09-26）

Workerは正常Resultと同じTransactionでOutboxを`ACKNOWLEDGED`にし、同一Result再送はVersionを増やさず、旧`SENT`の補修を加えた。Unit 15件、Typecheck、Lint、Repository／Production Buildは成功。Coordinatorが専用`awop_test`でC1の対象Integrationを実行すると0 pass／1 fail／skip 0。新しいACK、重複Result、拒否のAssertionは通ったが、同じCase末尾の古い「Result受領後の再起動で同Commandが再claimされる」期待は実際の`EMPTY`に対し`CLAIMED`を要求して失敗した。これは修正した再配送停止と矛盾する。次attemptは同じTestの後半を`ACKNOWLEDGED`後の再起動では再配送されない契約へ合わせ、Result未受領の`SENT`再配送Caseは前段の既存確認または独立の局所Caseで維持する。Sourceを推測変更せず、対象実DB IntegrationをCoordinatorが再実行してからC6ライブCaseへ戻る。

## attempt-04回収とCoordinator対象Gate（2026-09-26）

WorkerはResult受領後の再起動期待を`EMPTY`へ合わせ、Result未受領の`SENT`再配送確認を維持した。対象TestのTypecheck・Lint・差分checkは成功。Coordinatorが同じ専用`awop_test`でC1対象Integrationを実行し、1 pass／0 fail／skip 0。続く同じ署名済みRunner・実loopback TLSのC6対象ライブCaseでは、Resultの一意保存、Command Outboxの`ACKNOWLEDGED`、Result再送・異Payload・別Project・stale Execution拒否まで通過した。Case全体は0 pass／1 fail／skip 0で、最初のRunner Service停止時にTest Fixtureの`terminate()`が10秒後に`SIGKILL`へ進んだため、再接続以降は未到達。R4固有のResult RouteとDB条件は成立し、C6の停止・再接続失敗はC6のTest専用Scopeで切り分ける。同じSnapshotのR4 Gateは再実行しない。
