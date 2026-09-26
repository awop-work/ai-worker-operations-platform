# AWOP-05-11: 一般Task用Production Runner Transport

- 状態：DONE
- 受入範囲：AWOP-12-05の試験専用Transport。通常Runnerの一般Task受領はR11等のRelease Gate未完了のため`DISABLED`
- 優先度：P0
- 見積もり：26人日
- 種別：親チケット。5人日以下の子チケットへ分割済み
- Execution Repository：`spec`（親受入の照合のみ）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.3、8.4、8.6、8.7、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.1
- 対応AC：AC-07、AC-08、AC-18、AC-21
- 依存：AWOP-05-05、AWOP-05-06、AWOP-05-08-I1-R3、AWOP-05-08-I1-R5、AWOP-05-09、AWOP-07-12-R6、AWOP-09-01、AWOP-09-02

## 目的

既存のRunner Session、Command Outbox、Operation Journal、Task ingress、Heartbeat／Lease、Reconnect契約を、実際のControl Plane HTTPS Routeとインストール済みmacOS Runner Hostへ接続する。一般TaskのCommand受領、Result／Event／Artifact／Heartbeat送信をProduction entrypointから実行可能にし、AWOP-12-05の実macOS切断・再接続試験で利用できるRunner配布物を構築できる状態にする。

## 採用方式

初期実装はHTTPS pull型とする。Runnerは認証済みSession確立後にControl Planeから未配送Commandを1件ずつclaimし、Result／Event／Artifact／HeartbeatをHTTPSで送信する。WSSとHTTPS／WSS併用は採用しない。

この方式は、既存Next.js Route Handler、Device Credential、Runner Session、Command Outbox、Remote Cancel HTTPS pull経路を再利用できる。custom server、process-local接続Registry、新しいQueue基盤を追加せず、Control Planeの永続状態を配送の正本にする。

## Write Scope

- `implementation-tasks/05-local-runner/tickets/AWOP-05-11-production-task-transport.md`（親受入Evidenceと状態の照合だけ）

製品RepositoryのSourceやTestを変更しない。子Ticketの成功済み検証を同じSnapshotで繰り返さず、未確認条件があれば`partial` Reportで返す。

## 対象

- [x] `@awop/protocol/runner-api`へ一般Task用HTTPS pullのVersion付きwire契約、固定Endpoint、validator、serializerを追加する
- [x] Control PlaneへCommand claimとRunner message ingressの認証済みRouteを追加する
- [x] Command／Result／Event／Artifact／Heartbeatを既存のOutbox、認可、Artifact、Task／Execution、Runner Sessionへ接続する
- [x] Runnerへ本番用`RunnerTransportConnector`／`RunnerTransportChannel`と有限timeoutを持つHTTPS clientを実装する
- [x] インストール済みRunner Hostの`service`起動からTask lifecycleとRemote Cancel loopを同じRunner lifetimeへ構成する
- [x] 再接続時に新Sessionを発行し、旧Session／旧Restore Generation／stale ExecutionのCommandとmessageを拒否する
- [x] 正常な検証設定では`production-wire-unavailable`を返さず、必要設定・Credential・Binding・Capability不足時はTaskを開始せずfail closedにする

## 対象外

- WSS、custom Next.js server、双方向socket registry
- 新しいQueue基盤、汎用Scheduler、既存Command Outbox／Operation Journalの再設計
- Browser UI、Control PlaneからLocal Repository／GitHub Credential／AI Provider Credentialへのアクセス
- Heartbeat 10秒、OFFLINE 30秒、Lease 60秒、停止猶予30秒、B-03の値の変更
- 署名、notarization、公開Upload、DMG／PKG、VPS／Domain、本番Data／本番接続
- AWOP-12-05の障害試験本体

## 受け入れ条件

- [x] インストール済みRunnerがDevice CredentialでSessionを確立し、Server-ownedな対象判定から一般Task Commandを1件claimできる
- [x] Commandを既存のRunner Task ingress、Owner policy、OS capability、Repository Binding、Operation Journalへ一度だけ渡す
- [x] Result／Event／Artifact／Heartbeat受領時にRunner、Owner、Project、Repository、Task、Execution、Session、Restore Generation、最新権限を再確認する
- [x] 同じOperation IDと同じpayloadの再送は副作用を増やさず、異なるpayload、旧Session、旧Generation、stale Execution、別Projectを拒否する
- [x] HeartbeatとLease更新が重いExecutionから独立し、通信断後のOFFLINE／WAITING／safe stop／Reconnect契約へ到達する
- [x] Credential、Token、Raw Log、Command出力、Local absolute PathをProtocol、DB、Error、Log、Evidenceへ含めない
- [x] 実PostgreSQLとloopback HTTPS Routeを通す統合Testで、Session、Claim、Task dispatch、Heartbeat、Result、切断、再接続を確認する
- [x] 有効な検証設定からRunner配布物を再生成でき、未構成時の`DISABLED`／`RELEASE_BLOCKER`も維持する

## 検証

- [x] `awop-protocol`：Typecheck、公開Contract Test、Build、package dry-run
- [x] `awop-control-plane`：実`awop_test` DB、認証／認可否定系、並行claim、stale／duplicate、Typecheck、Lint、Build
- [x] `awop-runner`：Unit、Integration、Native Build、未構成fail-closed、実loopback HTTPS、配布物Build
- [x] 3 Repositoryの固定SnapshotでSession→Claim→Task ingress→Heartbeat／Result→Reconnectを確認する
- [x] `git diff --check`

## 分割済み子チケット

| 子 | Repository | 人日 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-05-11-C0](./AWOP-05-11-C0-task-transport-protocol.md) | `awop-protocol` | 3 | 親依存の既存契約 | DONE |
| [AWOP-05-11-C1](./AWOP-05-11-C1-control-plane-task-transport.md) | `awop-control-plane` | 5 | C0 | DONE |
| [AWOP-05-11-C2](./AWOP-05-11-C2-runner-production-task-host.md) | `awop-runner` | 5 | C0。C1とは固定Protocolを使って並行可能 | DONE |
| [AWOP-05-11-C3](./AWOP-05-11-C3-control-plane-artifact-production-wiring.md) | `awop-control-plane` | 3 | C1、AWOP-09-08-C0 | DONE |
| [AWOP-05-11-C3-R1](./AWOP-05-11-C3-R1-next-production-build-resolution.md) | `awop-control-plane` | 1 | C3、C4固定Package導入済み | DONE |
| [AWOP-05-11-C4](./AWOP-05-11-C4-control-plane-protocol-pin.md) | `awop-control-plane` | 1 | C0／C1／C3、C0 Remote到達 | DONE |
| [AWOP-05-11-C5](./AWOP-05-11-C5-runner-protocol-pin.md) | `awop-runner` | 1 | C0／C2、C0 Remote到達 | DONE |
| [AWOP-05-11-C6](./AWOP-05-11-C6-live-three-repository-gate.md) | `awop-control-plane` | 5 | C0〜C5、R10／R12の試験専用実VM接続 | DONE |
| [AWOP-05-11-C6-R1](./AWOP-05-11-C6-R1-production-owner-route-bridge.md) | `awop-control-plane` | 2 | C1／C3／C3-R1／C4。C6の実Route失敗を入力とする | DONE |
| [AWOP-05-11-C6-R2](./AWOP-05-11-C6-R2-runner-keychain-distribution-identity.md) | `awop-runner` | 3 | D1-R6／D3／F5／C5。C6の実Keychain失敗を入力とする | DONE |
| [AWOP-05-11-C6-R3](./AWOP-05-11-C6-R3-runner-installed-service-bootstrap.md) | `awop-runner` | 3 | C2／C5、C6-R2固定配布物。C6の`service`起動失敗を入力とする | DONE |
| [AWOP-05-11-C6-R4](./AWOP-05-11-C6-R4-production-result-route.md) | `awop-control-plane` | 2 | C1／C3／C4、R1とR3の固定Snapshot。C6のResult HTTP 503を入力とする | DONE |
| [AWOP-05-11-C6-R5](./AWOP-05-11-C6-R5-runner-shared-session-lifecycle.md) | `awop-runner` | 3 | C2／C5／C6-R3、C6の旧Session Resultを入力とする | DONE |
| [AWOP-05-11-C6-R6](./AWOP-05-11-C6-R6-runner-task-effect-exception.md) | `awop-runner` | 3 | C6 attempt-36でFixture原因と確定、Runner修正不要 | CANCELED |
| [AWOP-05-11-C6-R7](./AWOP-05-11-C6-R7-macos-task-boundary-feasibility.md) | `awop-runner` | 5 | I1-R2／F9／C2／C5、C6 attempt-36 | DONE |
| [AWOP-05-11-C6-R8](./AWOP-05-11-C6-R8-virtual-machine-boundary-feasibility.md) | `awop-runner` | 5 | C6-R7の否定結果、試験用macOS Guest | DONE |
| [AWOP-05-11-C6-R9](./AWOP-05-11-C6-R9-vm-guest-task-control.md) | `awop-runner` | 5 | C6-R8の固定Task実測、C6のOS境界不足 | DONE |
| [AWOP-05-11-C6-R10](./AWOP-05-11-C6-R10-vm-production-boundary-bridge.md) | `awop-runner` | 5 | C6-R9の認証済みVM制御・結果 | DONE |
| [AWOP-05-11-C6-R11](./AWOP-05-11-C6-R11-vm-resource-boundary-evidence.md) | `awop-runner` | 4 | C6-R9のResource未測定。通常Task受領解除のRelease Gateであり、本Transport受入の前提外 | IN_PROGRESS |
| [AWOP-05-11-C6-R12](./AWOP-05-11-C6-R12-installed-service-test-vm-bridge.md) | `awop-runner` | 2 | C6-R10の試験専用VM境界をinstalled serviceへ渡す | DONE |
| [AWOP-05-11-C6-R13](./AWOP-05-11-C6-R13-installed-service-graceful-stop.md) | `awop-runner` | 1 | C2／C5／R5／R12の固定Runner実装、C6のService停止失敗 | DONE |

C0で共有wireを固定し、C1とC2を非重複Repositoryで実装する。親受入はC1／C2の個別成功だけでなく、3 Repositoryの固定Snapshotと実`awop_test`を使う統合Gateを確認して行う。

C6-R8は試験用VMの固定Task境界を実測して`DONE`としたが、製品`TaskExecutionOsBoundary`への接続は未実施である。AWOP-12-05の実機試験に使うRunner接続を整えるため、まずC6-R9でTaskが偽造できないCommand／Result経路、停止、Resourceの成立範囲を一度に測る。その結果からC6の実Task開始・Heartbeat・Resultに必要な製品接続Scopeを決める。R8の受入だけで汎用VM運用を本Ticketへ追加したり、Production Runnerを`ENABLED`にしたりしない。

C6-R9は試験用VMでTask・子・孫の制御／結果偽造拒否と、正常・非0・起動拒否・Timeout・Cancel時の認証済みResult、Guest停止、共有解除、cleanupを局所実測して`DONE`とした。後続のC6／本親は、対象macOS／権限の試験設定で通信装置なしの合成Repository Commandを製品`TaskExecutionOsBoundary`へ接続し、実Task／Heartbeat／Resultと拒否系を確認するTransport Gateに絞る。C6対象ライブCaseはこれを1 pass／0 fail／0 skipで確認した。利用者の指示と[AWOP-12-05](../../12-acceptance-scenarios/tickets/AWOP-12-05-runner-faults.md)のGate訂正に従い、R11のTask全体Resource実適用は本Transport受入と12-05の試験専用切断・再接続の前提から外す。R11の未成立を一般提供の成功へ読み替えず、AI Providerの許可通信と一般提供用OS／権限行列もADR 0003のRelease Gateとして保持する。通常の製品Runnerは`DISABLED`を維持する。

## 親受入照合（2026-09-26）

C0〜C6、R1〜R5、R7〜R10、R12〜R13の各正式Ticketは受入済み。C0固定Commitは両Consumerのpackage／lockfileと局所署名済みRunner配布物に一致する。C6の最終Snapshotは、Guestなし局所23件成功と専用`awop_test`・実TCP／TLS・実Next.js Route・署名済みinstalled Runnerの必須ライブCase 1 pass／0 fail／0 skipで、Session→Claim→Task ingress→Heartbeat／Result→停止→新Session再接続と各拒否系を確認した。子TicketでProtocol契約、実DB認証・認可・並行Claim、Event／Artifactの永続化、Runner Native／配布Build、未構成時fail closedを確認済みで、同Snapshotの成功済み検証は繰り返していない。Workerの親attempt-01は要件・子Ticket・C6 Evidenceを読取照合し、製品差分なしの`completed` Reportだった。仕様・Runtime Repositoryの`git diff --check`は成功。R11のTask全体Resource上限と一般提供は未成立のため通常Runner `DISABLED`／Release `RELEASE_BLOCKER`を維持し、12-05の試験専用故障Caseを次に扱う。

## Coordinator追補Gate（2026-09-23）

- C1の専用TestではArtifact Volumeと鍵を注入できるが、通常のControl Plane起動構成には渡されておらず、実RouteのArtifact受入れを証明できない。親の既存Artifact条件を満たすため、非重複の後続C3を起票した。
- C3はC1完了後に開始し、実起動経路でArtifactの永続化、再起動後の読出しと再送を確認する。親の受入れはC3とcross-repository Gateまで保留する。
- C3を受け入れ、通常Production ownerから認証済みArtifact Route Handler、専用`awop_test`、暗号化Volume、再起動、冪等再送まで1/1成功・skip0を確認した。symlink aliasによるCredential／Volume分離違反は否定Unitで修正・確認済み。C0〜C3はすべてDONEだが、親の実TCP/TLS・インストール済みRunner Host・3 Repository固定Snapshotは未確認である。
- Control Plane／Runnerの`package.json`はなおC0以前のProtocol Commitを参照し、ローカル`node_modules`シンボリックリンクでC0実装を解決している。固定依存の再現性を確認するまで、親のProtocol Consumer Buildと配布物Gateを合格にしない。
- 固定依存の更新をC4／C5へRepository別に分離した。C0 Commitの承認済みRemote到達後に両Ticketを並行可能とする。親の実TCP/TLS・インストール済みRunner Host Gateは引き続き未確認。
- C1／C3の実DB Testは配送層またはRoute Handlerを直接呼び、C2のHTTPS Testはlistenerの`request` eventをin-processで呼ぶため、親の実TCP/TLS・インストール済みHost条件を満たすEvidenceではない。固定C4／C5の後に実`awop_test`・Control Plane Route・配布Runner Hostを通すC6を追加した。C6受入まで親はIN_PROGRESSとする。
- C4の固定依存検証で、既存C3 Artifact配線がNext.js production buildのTurbopack module解決に失敗することを確認した。C3-R1で`next.config.ts`だけを修正・検証し、C4とC6のBuild Gateを再開する。
- C6の実Routeは無効Pairing CodeにもHTTP 503を返す。本番bundleでinstrumentationとRunner Routeに別々のmodule-local Ownerがあるため、非重複のC6-R1をControl Plane内部のOwner共有修正として起票した。C6と親の受入はC6-R1の実Route回帰確認まで保留する。

## Coordinator設計Gate（2026-09-22）

- 既存のRemote CancelはHTTPS pullでProduction接続済みだが、一般Task transport、WSS、Heartbeatは明示的に対象外である。
- ProtocolにはMessage種別とConnect DTO、Control Planeには登録／Credential／Session／Remote Cancel Route、RunnerにはSession／Task ingress／Reconnectの注入境界がある。各子Ticketはこれらを再実装せず、欠けている一般Task wireだけを所有する。
- 2026-09-22に利用者が本Ticket群とHTTPS pull方式を承認した。C0を受入済みとし、C1／C2をControl Plane／Runnerへ並行Dispatchした。
