# AWOP-05-11-C6-R5: Installed RunnerのTask／Remote Cancel Session競合修正

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.6、8.7
- 対応AC：AC-08、AC-18、AC-21
- 依存：AWOP-05-11-C2、C5、C6-R3。C6 attempt-27の実Gate診断とR3 attempt-05の局所署名済み配布物を固定入力とする。C6／R4の全体受入は開始条件にしない
- Environment Profile：`none`。専用`awop_test`・実loopback TLS・局所署名済み新配布物の最終GateはCoordinatorが行う

## 目的

同じinstalled Runner内で並行する一般TaskとRemote Cancelが、互いのRunner Sessionを閉じずにTask Resultを届けられるようにする。

## Write Scope

- `main.ts`（Task／Remote Cancel loopのSession lifecycle接続だけ）
- `remote-cancel-production-host.ts`（installed service compositionだけ）
- `remote-cancel-http.ts`（同一Session利用に必要な場合だけ）
- `tests/unit/awop-05-11-c2-production-host.test.ts`
- `tests/unit/awop-05-11-c2-task-transport.test.ts`（Session競合の対象回帰だけ）
- `tests/integration/awop-05-11-c2-task-transport.test.ts`（実loopback HTTPS回帰だけ）

Control Plane／Protocol Source、C6 Fixture、Schema、Migration、Keychain、配布Scriptを変更しない。上記以外のRunner Pathが必要なら編集前に理由と最小Scopeを`partial` Reportで返す。

## 対象

- [x] 同時起動するTask claim／実行／Heartbeat／ResultとRemote Cancel pullのSession関係を対象Testで再現し、旧Sessionが閉じられる原因を確定する
- [x] 同じRunner lifetimeでRemote Cancelと一般Taskが整合するSessionを使い、Resultまで有効性を維持する。再接続時は旧Sessionを安全に退役させ、既存Reconcilerを通して再開する
- [x] Remote Cancelの継続性、Taskの一意なclaim／Result、Credential・Generation検証、stale拒否を維持する

## 対象外

- Control Planeの認証緩和、旧Session Resultの無条件受理、公開Protocol／DB契約変更
- Remote Cancel Finalizer、Operation Journal、Task Execution、Keychain、署名・notarizationの再設計
- C6の統合Test成功条件の緩和やMockへの置換

## 受け入れ条件

- [x] 同時稼働の回帰Testで、Remote Cancel接続がTask実行中のSessionを無意図に閉じないこと、または接続切替時に旧Taskを安全に処理することを示す
- [x] 専用`awop_test`・実loopback TLS・修正Snapshotからの局所署名済みinstalled Runnerで、Result Routeが正常Resultを受理しDBに一意に保存する
- [x] Remote Cancelのclaim／結果送信、Heartbeat、通信断／再接続、旧Session／stale Result拒否を壊さない
- [x] 対象Unit／Integration、Runner Typecheck、Native／配布Build、局所署名とdeep strict verify、`git diff --check`が成功する。C6全体の後続拒否GateはC6で判定する

## 検証

- [x] Session競合を再現する対象Unit／loopback HTTPS Integrationと、Remote Cancel／Taskの正常・拒否系
- [x] Runner Typecheck、対象Test、Native／配布Build、差分check
- [x] Coordinatorが修正Snapshotの局所署名済み配布物でC6の専用DB・実TLS Gateを再実行し、Result HTTP status、DB一意性、pass／fail／skipを記録する

## 起票根拠とREADY Gate（2026-09-24）

C6 attempt-27を回収後、CoordinatorはR3 attempt-05の局所署名済みRunner、専用`awop_test`、実loopback TLSで必須Gateを再実行した。16 pass／1 fail／skip 0。実Resultは固定Protocolで有効だがHTTP 401・`RUNNER_AUTHENTICATION_FAILED`。Result Sessionは実際に`CLAIMED`を返したclaimのSessionと一致し、同Sessionの接続要求は受理済みだが、Result時点のDB状態は`CLOSED`だった。Control Planeの`connectSession`は同じRunnerの既存`CONNECTED` Sessionを閉じて新Sessionを作る。Runnerのinstalled serviceは一般Task SessionとRemote Cancel loopを並行起動し、Remote Cancel loopも独立したSession IDで同じ`/api/runner/v1/session/connect`へ接続する。従って両loopのSession競合が原因候補として具体化した。どの接続が旧Sessionを閉じたかはWorkerが局所回帰で確定する。

C2／C5／C6-R3はDONE。Runnerの対象SourceはC6のTest専用Scope、R4のControl Plane Sourceと非重複で、Workerは合成Credential／固定Protocolによる局所再現と修正を進められる。新しい署名済み配布物と実DB／TLSの確認はCoordinatorが実施でき、外部接続・公開操作は不要。要件、依存、Gate、Scopeを確認してREADYとした。

## Coordinator Review（2026-09-24）

attempt-01は`completed` Reportとして回収した。Workerはinstalled Remote Cancel loopへTask transportの現Sessionを渡し、独立したSession connectを行わないようにした。変更は許可済みの`main.ts`、`remote-cancel-production-host.ts`、対象Unit／Integrationの4 Path。対象Test 22件、Typecheck、Native／TypeScript Build、差分checkは成功した。Coordinatorは同Snapshotから未署名配布物を生成・verifyし、既存Runner対応ProfileとDeveloper ID Application identityでAppleへ送信せず局所署名した。App／BridgeのEntitlementと埋込みProfile、App全体のdeep strict署名、配布物内の変更済みBuild出力一致を確認。新Artifactは仕様Repository相対`implementation-tasks/acceptance-artifacts/AWOP-05-11/awop-runner-c6-r5-attempt-01/signed-local/`に保持し、Archive SHA-256は`95477a576faa5d4a465f240f69cdc1f87da31910c63fc8d3ababed5257918ee9`。

同Artifact・専用`awop_test`・実loopback TLSのC6 Gateは16 pass／1 fail／skip 0。Resultは実Routeで受理され、Result要求のSessionが現`CONNECTED` Sessionに一致し、Route Error codeは`not-applicable`となった。ただしC6 Testは、短時間で完了する`git status` TaskのResult後にHeartbeat受理済みを要求して失敗し、その後のDB一意性Assertionへ進めなかった。現GateではR5の全受入条件をまだ確認できない。C6のTest専用Scopeで、必須の実Heartbeatを保ちながら観測可能なTask Fixtureへ修正し、同じArtifactで再実行する。R5は`IN_PROGRESS`を維持し、現時点で`_accept`しない。

C6 attempt-28の25秒`sleep` Fixtureを使う同Gateも16 pass／1 fail／skip 0で、Result受理後のHeartbeat観測Assertionに短時間で失敗した。指定したTaskが25秒間正常に実行されたかは未確認で、Result statusのAssertionとDB保存確認に到達していない。C6のTest専用診断で実Taskの固定結果と所要時間を確定してから、R5の必須Gateを再判定する。R5は`IN_PROGRESS`を維持する。

C6 attempt-29の固定診断で、同じ局所署名済みArtifact・専用`awop_test`・実loopback TLS Gateは17 pass／1 fail／skip 0。Resultは現Sessionで受理されたが、Taskは`started=no`、status分類`other`でHeartbeat間隔未満にResultを返した。従前の「Taskが速く正常完了した」という推測を撤回し、C6のTest専用Scopeで固定Result reasonを確認する。現時点ではRunnerのR5変更がTask開始前拒否を起こしたとは断定できず、DB一意性・Heartbeat等の受入条件は未確認。R5は`IN_PROGRESS`を維持する。

C6 attempt-30の実Gateは18 pass／1 fail／skip 0。Task Resultは`DISABLED`、固定reasonは`worktree-boundary-unavailable`であり、Result Route自体は現Sessionで受理された。C6のGit Fixtureにinstalled Runnerが要求するremote HEADがないことが原因候補なので、C6のTest専用Scopeで修正して再実行する。R5のSession競合修正に起因する失敗とはまだ判断できず、Heartbeat・DB一意性等のAC未確認のためR5は`IN_PROGRESS`を維持する。

C6 attempt-31のGit Fixture修正後、同じ局所署名済みArtifactの実Gateは18 pass／1 fail／skip 0。Task停止理由は`worktree-boundary-unavailable`から`process-start-rejected`へ変わり、Result Routeは現Sessionで受理された。C6がTask Operation Journalと実行境界をTest専用診断で切り分けるまで、R5のSession修正を原因とも完了とも判定しない。Heartbeat・DB一意性等のAC未確認のためR5は`IN_PROGRESS`を維持する。

C6 attempt-34のJournal診断付き実Gateは19 pass／1 fail／skip 0。現SessionでResultは受理され、Taskは`process-start-rejected`・`started=no`。Journalは対象Operationが`UNKNOWN`でResult fieldがあることまで確認できたが、その値が`null`かObjectかは未判定。C6のTest専用診断でeffect例外と実行境界Resultを分けてからR5の受入条件を再判定する。R5は`IN_PROGRESS`を維持する。

C6 attempt-35の対象ライブCaseで、Journalは`UNKNOWN`・`resultValue=null`、Worktreeは作成済み、Repository Bindingは一致と確認した。Result Routeは現Sessionで受理される。Task effect例外の原因修正は非重複の[C6-R6](./AWOP-05-11-C6-R6-runner-task-effect-exception.md)に分離し、新配布物で実Task開始・Heartbeat・Result永続化を確認してからR5を受け入れる。R5は`IN_PROGRESS`を維持する。

C6 attempt-36のFixture修正後、同じR5署名済みArtifactの対象ライブGateは`os-boundary-unavailable`でTask開始前に安全停止した。旧Journal例外は消え、Result Routeは現Sessionで受理されたが、R5の受入に必要な正常Result・実Heartbeat・DB一意性は未確認である。OS境界を迂回せず、C6のADR前提Gateが解消するまでR5は`IN_PROGRESS`を維持する。

## R13後のR5受入再評価（2026-09-26）

局所署名済みR13 Runnerと専用`awop_test`・実TLSのC6対象ライブCaseは、実Guest正常Task、Heartbeat、現Sessionの認証済みResult一意保存、Outbox ACK、2回のService正常停止、新Sessionへの再接続と旧Session拒否まで通過した。Case全体は後続C6 Test Fixtureの2件目Repository識別子重複で0 pass／1 fail／skip 0。R5のTask／Remote Cancel同一Sessionと正常Result条件は通過したため、既存の対象Unit／Integrationと製品差分、Remote Cancel継続性・失敗時条件を読み取りで照合して受入可否を決める。同じ実Guest GateをR5用に再実行しない。

attempt-02のcompleted Reportを回収した。製品差分はattempt-01のSession共有実装で、今回の追加変更はない。対象Unit／Integration・Remote Cancel HTTP／Loopの35件はpass 35／skip 0、Typecheck・Test Typecheck・Nativeを含むBuild・差分checkは成功。Coordinatorが保持する署名済みRunnerのdeep strict verifyと上記実DB／TLS Gate記録を照合し、R5固有の受け入れ条件を満たす。C6 Case全体の後続Fixture失敗はC6で処理する。
