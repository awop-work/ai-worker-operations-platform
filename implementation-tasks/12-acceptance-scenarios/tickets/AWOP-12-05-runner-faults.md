# AWOP-12-05: Runner切断、Checkpoint、Cancel試験

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) AC-07、AC-08、AC-18、[13](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-07、AC-08、AC-18
- 依存：AWOP-05、AWOP-07、B-03 Revision 1

## 目的

Runner切断、強制停止、Checkpoint再開、Offline中Cancelを実macOSで通し、B-03 Revision 1のCancel後ローカル後処理を検証する。

## 対象

- [x] Heartbeat、Lease、停止猶予の各時間境界を再現する
- [x] TERM無視processを強制終了する
- [x] Cancel中に再接続し、旧processとWorktreeを処理する
- [x] 再接続直後1回、失敗時5秒間隔3回の合計4 attempt、PAUSED、CANCEL_CLEANUP_FAILED、Heartbeat、手動再試行を検証する
- [x] stale Result／再開拒否、Worktree破棄対象化、固定Titleと安全な表示項目を検証する
- [x] Worktree自動削除、PR／Remote操作、Revert、Task retry、新しいCheckpoint／Test／Diff作成を行わないことを検証する

## 対象外

- 別Runnerへの自動引き継ぎ

## 受け入れ条件

- [x] Offline時にTaskを別Runnerへ移さない
- [x] 新Executionだけが再開後の更新を送れる
- [x] Cancel済みTaskを再開しない
- [x] 全段階完了後だけAVAILABLEへ戻し、上限後もRunner接続とHeartbeatを維持する
- [x] 画面操作を「再試行」「手順を表示」に限定し、絶対Path、Raw Log、Command出力、Secretを表示しない

## 検証

- [x] 実macOS Network遮断Test
- [x] process group強制停止Test
- [x] Checkpoint破損と結果不明CommandのTest
- [x] B-03の4 attempt、5秒間隔、PAUSED、理由Code、手動再試行、秘密情報非表示のEnd-to-End Test

## 実装メモ

領域05のRunner Harnessと制御可能なClockを再利用する。待ち時間を実時間で再現しない。Cancel ReviewのRemote操作とB-03のローカル後処理を別シナリオとして記録する。

## Write Scope

- `tests/fixtures/awop-12-05-runner/`
- `tests/unit/awop-12-05-runner-faults.test.ts`
- `tests/integration/awop-12-05-runner-faults.test.ts`

既存のRunner Harness、制御可能なClock、AWOP-12-02のRunner Fixtureをread-onlyで再利用し、Runner側の試験FixtureとUnit／Integration Testだけを追加する。`src/`の製品挙動、Control Plane／Web／Protocol、Schema／Migration、Package／共有設定、外部Service接続、Remote操作、秘密情報、他Ticket、Ticket状態、README、`EXECUTION_ORDER.md`は変更しない。実macOSのNetwork遮断と手動手順は承認済み環境で実施し、ReportにはSecret、Raw Log、絶対Pathを含めない。

## 受入補完

| 子Ticket | 所有Repository | 確認する不足条件 |
| --- | --- | --- |
| [AWOP-12-05-C0](./AWOP-12-05-C0-offline-runner-binding.md) | `awop-control-plane` | 切断したRunner AのTaskを、利用可能なRunner Bへ自動移行しない |

Runner側の試験成果は本TicketのWrite Scopeに保持する。AC-07の依存待ちと別Taskは、受入済みAWOP-06-06の停止ACK後Lease解放・Claim／Reservation維持・別Task受領、およびAWOP-06-08の依存解消後のWAITING保持・明示再開・新ExecutionのDB Integration Evidenceと照合する。子Ticketの受入後に親の残るACを判定する。

## Coordinator開始ゲート（2026-09-22）

- AWOP-05-09、AWOP-07-11、AWOP-07-12は実差分、受け入れ条件、必要Validationを確認済みで`DONE`。B-03 Revision 1は承認済みで、4 attempt・5秒間隔・`PAUSED`・`CANCEL_CLEANUP_FAILED`・手動再試行の契約を利用できる。
- B-08はAWOP-12-05の実測結果を受けて合否判定する未承認Decisionであり、試験開始を止める依存ではない。Workerは現行要件の10秒Heartbeat、30秒OFFLINE、60秒Lease失効、30秒停止猶予を測定入口として扱い、B-08の値を決定・変更しない。
- 所有Repositoryは`awop-runner`、環境Profileは`none`。Control Plane／Web側の製品変更が必要になった場合は実装を広げずCoordinatorへ返す。

## Coordinator実機試験ゲート訂正（2026-09-26）

実機試験に必要なのは、試験専用Runnerと合成Taskによる実TCP／TLSのSession、Claim、Task ingress、Heartbeat／Result、Reconnect、および可逆的なNetwork遮断・復旧とcleanupの手順である。AWOP-05-11-C6-R11のResource実適用とAWOP-05-11親の一般Task受領有効化は、本Ticketの切断・再接続試験の受け入れ条件ではない。試験専用経路を製品Runnerの`AVAILABLE`へ読み替えず、未成立の安全Gateと通常Runnerの`DISABLED`を維持する。2026-09-26時点では実Runner接続とNetwork制御手順が未確認のため、本Ticketを`BLOCKED`とした。

既に成功したDeterministic Fixture／Unit／Integrationは、対象SourceまたはFixtureが変わらない限り再実行しない。実接続が成立した後は、未確認のNetwork遮断・再接続・cleanupだけを測定し、同じSnapshotの成功済みCaseを繰り返さない。

## Coordinator継続判断（2026-09-27）

既存のHTTPS経路TestはRequestをプロセス内で代用しており、実TCP／TLS接続のEvidenceではない。このMacでは一時的な`127.0.0.1`のTCP待受が可能と確認したため、試験専用Runnerと合成TaskでSession、Claim、Task ingress、Heartbeat／Result、Reconnectを実通信で測るFixtureとTestを、上記Write Scope内で継続する。通信の中断・復旧は試験専用経路に限定し、実macOSのNetworkサービス遮断を行ったEvidenceと区別して記録する。実Network遮断とcleanupの受入には、管理権限を持つ検証Hostまたは承認済みの可逆的な制御手順が引き続き必要である。

## Coordinator回収（2026-09-27、attempt 3）

Workerは上記Write Scopeで実TCP／TLSのLoopback FixtureとSession、Claim、Task ingress、Heartbeat／Result、ReconnectのTestを追加した。対象Integrationは3 pass、`git diff --check`は成功。共有Runner Worktreeの別Ticket由来の`src/`／Native差分に未解決Importと型エラーがあり、公式Integration Suiteと型検査は完走していない。実macOS Networkサービス遮断、復旧、Cleanupも未実施である。Loopback通信の中断は実Network遮断の代替にしない。未確認の受け入れ条件を残して`IN_PROGRESS`を維持する。

## Coordinator回収（2026-09-27、attempt 4）

WorkerはWrite Scope内に、`testOnly`、NetworkサービスとDeviceの一致、明示的な承認値、最大180秒の遮断時間、復旧確認を要求する実macOS試験用Fixtureと手動復旧手順を追加した。対象Unitは5 pass、`git diff --check`は成功。実機の読み取り専用Networkサービス一覧取得は権限エラーとなり、対象サービス・Device・Control Planeへの経路を確定できなかったため、Networkサービスの遮断・復旧は実施していない。共有Worktreeの別Ticket由来のNative差分による型検査失敗も残る。attempt結果は`partial`として回収し、実macOS遮断・再接続・Cleanupと残る対象／受け入れ条件のEvidenceが揃うまで`IN_PROGRESS`を維持する。

## Coordinator実機経路確認（2026-09-28、読み取り専用）

このMacでNetworkサービス一覧とHardware Portを取得でき、Staging宛ての現在のRouteは`AX88179A`サービスの`en5`を使用することを確認した。Wi-Fiも設定されているため、`en5`だけを停止しても代替経路へ切り替わり、Runnerの実切断にならない可能性がある。試験専用Runnerの遠隔Session・合成Task・復旧用コンソール、および遮断対象とその副作用を確認するまでNetwork設定は変更しない。この読み取り専用確認は実遮断・再接続の受入Evidenceではない。

次のWorker割当は、既存FixtureがNetwork停止後の代替経路と実Transport断をどう判定するかを確認し、必要ならWrite Scope内で試験専用の検出・否定系Testを補う。実Network設定変更、Staging接続、Credential操作は行わず、試験専用Runnerと遠隔Control Planeを結ぶ実施手順に必要な未提供入力をReportへ返す。

## Coordinator回収（2026-09-28、attempt 5）

Workerは遮断後の経路が残る場合と別Deviceへ切り替わる場合を拒否する試験専用Guardを追加した。限定したFixtureの型検査と経路Guardの単独Caseは成功したが、共有Runner Worktreeの別差分に未解決Moduleと型エラーがあり、対象Unit全体は実行できなかった。Network設定は変更していない。実TCP／TLSの切断、再接続、Cancel後Cleanupの受入には、専用の遠隔Control Planeと合成Task、対象Networkサービスの代替経路を防ぐ構成、ローカルまたは帯域外の復旧Consoleと可逆的な手順が必要である。部分成果として`IN_PROGRESS`を維持する。

## Coordinator再検証と次の割当（2026-09-28）

現行Runner Worktreeで`npm run typecheck`は成功した。一方、`tsc -p tsconfig.test.json --noEmit`は失敗し、別Ticketの未整理なRoot直下Sourceだけでなく、本TicketのFixture／Unit／Integration Testにも旧Root配置を参照するImportが残っていることを確認した。前回の「別差分による型検査失敗」という説明だけでは不十分だった。本Ticket所有の3 Path内のImportを現行`src/`構成に合わせ、他者の差分を変更せず、対象Unit／Integrationを実行可能にして検証する。全体Test CompileにScope外エラーが残る場合は、対象Testを隔離してCompile・実行したCommandと結果をReportへ残す。Network設定やStagingはこの割当で変更しない。

そのうえで、既存のループバックFixtureとmacOS Network Service Guardを接続するため、実遠隔Control Planeの接続先・合成Runner／Task・中断時のTransport失敗・復旧後の再Sessionを入力とする試験専用の有界な実行入口を、Write Scope内で準備する。秘密値は出力・保存せず、実行に必要な具体的入力と停止・Cleanup条件を明示する。実外部接続・Network遮断は、入口と復旧手順の検証後にCoordinatorが対象を確定して実施する。

## Coordinator回収と限定再割当（2026-09-28、attempt 6）

Workerは遠隔試験の前提不足を理由に`blocked`を報告したが、差分も局所検証もなかった。遠隔前提は本Ticket自身の旧Import修正を妨げないため、正式状態は`IN_PROGRESS`のままとする。次の割当は本Ticketの`tests/fixtures/awop-12-05-runner/`、`tests/unit/awop-12-05-runner-faults.test.ts`、`tests/integration/awop-12-05-runner-faults.test.ts`に**限定**する。旧Root直下の`transport-session.js`、`heartbeat-lease.js`、`checkpoint.js`等を、存在する`src/transport/`、`src/recovery/`、`src/journal/`、`src/security/`、`src/execution/`の現行Moduleへ接続する。対象Testを隔離したCompileとUnit／Integration実行を行い、Scope外の既存Test Compileエラーは変更せず列挙する。遠隔試験入口の追加、Staging、Network変更、Credential、`src/`、Package／Configの変更はこの限定割当で行わない。局所修正を完了してから実機試験準備へ進む。

## Coordinator回収（2026-09-28、attempt 7）

Workerは本Ticket所有のFixture／Unit／Integration TestのImportを現行`src/`配置へ合わせ、変化したFactory呼出しとError型判定を修正した。Coordinatorが対象2 Testを隔離してTypeScript Compileし、生成されたUnit／Integrationを実行して8件成功・失敗0・skip 0を確認した。ループバックHTTPSのSession／Claim／Task ingress／Heartbeat／Result／Reconnect Caseも成功した。全体の`tsconfig.test.json`はScope外のRoot直下SourceとAWOP-01-06 Testの旧Importで失敗するが、本Ticket対象TestにはTypeScriptエラーがない。実macOS Networkサービス遮断と遠隔の合成Runner／Taskによる再接続・Cleanupは未実施のため、`IN_PROGRESS`を維持する。

Stagingへ既存Runner task transport Routeを移すため、既存の2 Commitを指す`develop`宛て通常PR #105を作成した。これはMerge／Deployではない。現行Staging ReleaseにはClaim／Message Routeがなく、PRのCIと別途承認を経た配置後に限り遠隔試験へ使う。

## 次のWorker割当（試験入口のみ）

対象Test 8件の成功を維持する。Write Scopeの`tests/fixtures/awop-12-05-runner/`と対象Integration／Unit Test内で、既存のmacOS Network Service Guardと実Runner Transportをつなぐ**明示opt-inの遠隔試験入口**を作る。入力は承認済みのTest専用Control Plane接続先と数値IP、使い捨てRunner／Session／合成Taskの識別子、Credential参照、選択するNetwork Service／Deviceであり、未指定・不一致ならNetwork変更前に失敗させる。遮断中は実TCP／TLS失敗を確認し、復旧後は新Sessionによる通信と旧Sessionの拒否、合成TaskのCancel後のローカル整理を検証する。最大遮断時間、例外・Signal時の復旧、別経路検知、Cleanup未完了時の失敗を局所Adapter Testで確認する。現行実行環境では`sudo -n true`が失敗するため、権限がない場合は設定を変えずに停止する。

この割当では実Staging Request、Network設定変更、Credential取得、外部Data操作、`src/`、Package／Config変更を行わない。実接続先やCredentialが未提供でも、局所Fakeで入口と停止条件を実装・検証する。遠隔実行の入力と対象操作が確定した後、Coordinatorが外部実施許可と復旧手段を確認する。

## Coordinator回収と実装指示（2026-09-28、attempt 8）

Workerは設計承認待ちとして差分なしの`partial`を返した。利用者は本Ticketを実機完了まで進めるよう指示しており、上記Write Scope内の可逆的な試験Fixture実装には追加の設計承認を要求しない。Coordinatorが選ぶ最小構成は、既存Runner Transportと既存Network Guardを接続する明示opt-inのTest入口、未指定入力時の事前拒否、局所Fakeによる中断・復旧・Cleanup Testである。次のWorkerはこの範囲を実装して対象Testを実行する。外部VPS接続、SSH Tunnel、実Network変更、Credential／DB操作は引き続き別の実施Gateとし、Fixture実装の待機理由にしない。Superpowersの設計確認手順は、この利用者の既存依頼を上書きする追加承認条件にはしない。

## Coordinator遠隔試験の事前確認（2026-09-28、読み取り専用）

利用者が許可したKAGOYA試験専用VPSの読み取り専用SSH確認で、Node v24.14.0、OpenSSL 3.5.5を確認した。VPSのループバックPort 19443には待受がなく、同PortへのSSH stdio forwardingは接続先不在の`Connection refused`で終了したため、SSH転送要求は受け付けられたと判断する。`sshd -T`は現在の権限で設定を返さず、常設設定の確認は未完了。VPSへの試験コード配置、SSH Tunnelの開設、Staging Data操作、macOS Network設定変更はいずれも実施していない。この事前確認を実Network遮断の受入Evidenceには数えない。

## Coordinator回収と次の割当（2026-09-28、attempt 9）

WorkerはWrite Scope内で明示opt-inの`scenario-entry.ts`を追加し、接続先、合成Runner／Task／Session、Credential参照、Network Service／Device、遮断前Approvalを検査する入口と局所Testを実装した。Worker報告ではRunnerのTypecheck、対象Testの隔離Compile、Unit 9件、Integration 4件、`git diff --check`が成功した。Integrationは実ループバックTCP／TLSとローカルCancel整理を検証したが、`MACOS`モードはAdapter Fakeのみであり、遠隔実行の具体的なRunner通信Callbackと試験専用Control Plane起動手順は未実装である。現行Stagingに必要なRunner APIがないため、利用者がMergeを見送ったPR #105を自動配置しない。実Network遮断と復旧、遠隔TCP／TLS失敗、Cancel後の実機整理は未確認で、Ticketは`IN_PROGRESS`を維持する。

次のWorkerは上記Write Scopeだけで、既存HTTPS ListenerとRunner Transport／ReconnectのIntegrationを再利用し、使い捨ての遠隔試験専用HTTPS Control PlaneをVPSループバックだけで起動できる入口、MacからのSSH Tunnelを使う具体的な実行・停止・後処理手順、`MACOS`モードの実Runner通信Callbackを準備する。Local TunnelのURLと実VPS数値IPは別入力として保持し、MacのNetwork GuardはVPSへの実Routeを検査する。生成鍵、合成Task、PID等は有界な一時Resourceとし、SecretやRaw LogをEvidenceへ含めない。Workerは局所FakeでServer／Tunnel失敗とCleanupを検証するが、VPSへの配置・接続、SSH Tunnel開設、MacのNetwork変更は実施しない。Coordinatorが差分と復旧手順を確認し、対象と副作用を明示した外部操作の許可を得てから実機試験を行う。

## Coordinator回収と実行前修正（2026-09-28、attempt 10）

WorkerはVPSの`127.0.0.1`限定で最長15分動く合成Control Plane、SSH Tunnel手順、`MACOS`モードのRunner Transport／Reconnect CallbackをWrite Scope内に追加した。報告された局所Unit／Integration 14件、対象Compile、Runner Typecheck、単体ServerのESM化、`git diff --check`は成功した。外部接続・Network変更は行っていない。実機試験は未確認で`IN_PROGRESS`を維持する。

実行手順の残る前提を先に修正する。現在のREADMEは実機TestでMac KeychainへのCredential登録とVPSのCredential Fileを要求するが、合成Control Planeだけに使う値の生成・対応付け・Cleanupが具体化されていない。次のWorkerは実Credential／Keychainを使わない固定の**公開試験Marker**へ切り替え、Test専用とループバック限定のGuardを維持する。公開Markerは秘密値として扱わず、実Runner Credentialへ読み替えない。READMEの入力、起動、停止、Cleanupをこの構成と一致させる。VPS一時Directoryの削除手順は空値や想定外Pathを拒否する形にする。作業はTicketのWrite Scope内に限り、実VPS接続、SSH Tunnel開設、macOS Network変更は行わない。

このMacでは`AX88179A`の`en5`がVPS宛Routeで、Wi-Fiの`en0`が代替経路になる。実遮断には選択Service以外の代替経路を事前に止め、復旧の独立した手段と管理権限を確保する必要がある。Workerの局所コード修正が完了しても、これらの実機操作はCoordinatorが具体的な対象・時間・Rollbackを確認し、利用者の操作別許可を得るまで実施しない。

## Coordinator回収と局所再検証（2026-09-28、attempt 11）

Workerは合成HTTPSサーバーとMACOS試験入口を固定の公開試験Markerへ切り替え、実Credential、Keychain登録、Credential Fileの前提を取り除いた。VPS一時Directoryの作成・削除手順は`/tmp/awop-12-05.`と英数字6文字のSuffixを検査し、削除時はDirectory種別とPID形式を確認する。Coordinatorは変更ファイルとReportを照合して`_collect`し、対象Unit／Integrationを隔離Compileして実行した結果14件成功、失敗0、skip 0を確認した。Worker Sandboxで発生したループバック待受の`EPERM`はCoordinator環境では再現しなかった。実VPSへの配置・SSH Tunnel・macOS Network遮断は未実施で、`IN_PROGRESS`を維持する。

外部実施の次段階は、利用者の目的別許可を得て、試験専用VPSのループバックPort 19443に最大10分の合成Serverを一時配置し、MacのローカルSSH Tunnel越しに試験通信を事前確認すること。その後、代替Wi-Fi経路の停止、管理権限、独立Rollback、実遮断の対象と時間を確定して別途許可を得る。PR #105は利用者の判断どおりMergeしない。

## Coordinator実機試験の途中結果（2026-09-28）

利用者承認のもと、試験専用VPSのループバック限定合成HTTPSサーバーとMacからのSSH Tunnelを起動し、公開試験Markerで認証前の401応答を確認した。Wi-Fiを一時停止して`AX88179A`（`en5`）を対象に実macOS試験を開始した。初回はTerminalの`PATH`にNodeがなく、試験本体の起動前に終了した。Nodeの絶対Pathへ直した再試行では有線サービスの停止まで進んだが、停止直後のFixtureによる再検査が`SERVICE_NOT_FOUND`で失敗した。停止後に`networksetup -listnetworkserviceorder`へ当該Serviceが現れない場合も復旧を確認できるよう、Fixtureの判定を修正する。両Serviceは`Enabled`へ戻り、VPS宛Routeが`en5`に戻ったことを確認した。遠隔TCP／TLS失敗からの再接続とCancel後整理の受入は未完了で、Ticketは`IN_PROGRESS`を維持する。Workerは既存Write Scope内だけでこの実機差分を直し、実VPS接続やNetwork操作は行わない。

## Coordinator実機再試験（2026-09-28、attempt 12回収後）

Workerは停止中の有効状態を`getnetworkserviceenabled`で確認し、復旧後にService／Device対応とRouteを再確認する修正を行った。CoordinatorはReportと実ファイルを照合して`_collect`し、対象Testの隔離Compileと局所3件成功を確認した。承認済みの同一手順で実機再試験したところ、停止後の`SERVICE_NOT_FOUND`は解消したが、復旧直後にRouteが未復帰のため`NETWORK_RESTORE_FAILED`となった。試験終了時点で両Serviceは`Enabled`、数秒後のVPS宛Routeは`en5`に復帰した。Workerは既存Write Scopeで、Serviceを再有効化した後に有界の短時間だけRoute収束を待ち、最終的に正しいDeviceへ戻らなければ失敗する修正と局所Testを追加する。実通信の成功とCancel後整理は未確認で`IN_PROGRESS`を維持する。

## Coordinator実機再試験（2026-09-28、attempt 13回収後）

Workerは復旧後のRouteを250ms間隔・最大15秒で確認する修正を加え、CoordinatorはReport・差分を照合して`_collect`し、隔離Compileと対象4件成功を確認した。同じ承認済み実機手順では約1秒で`NETWORK_RESTORE_FAILED`となり、Route待機の期限には到達していない。試験終了時には有線・Wi-Fiが`Enabled`、VPS宛Routeは`en5`だった。復旧直後のService一覧／Device Mapping検査が収束前に失敗した可能性が高い。次のWorkerは再有効化後のService状態・対応・Routeを同じ有界期限内で検査し、未反映の一時状態だけを待ち、別Deviceや期限超過は失敗させる。実機の遠隔再接続とCancel整理は未確認で`IN_PROGRESS`を維持する。

## Coordinator実機再試験（2026-09-28、attempt 14回収後）

WorkerはService可視性・有効状態・Device Mapping・Routeを同じ最大15秒の期限内で確認する修正を行った。CoordinatorはReportと差分を照合して`_collect`し、対象の隔離Compileと局所5件成功を確認した。承認済みの実機再試験は約1.4秒で再び`NETWORK_RESTORE_FAILED`となった。試験終了時の有線・Wi-Fiは`Enabled`、VPS宛Routeは`en5`で、実際の復旧は確認済み。Fixtureの一括Errorでは失敗段階を特定できないため、次のWorkerは復旧失敗時に固定Enumの安全な段階Codeだけを記録できるようにする。Raw Output、Path、秘密値は含めず、既存の有界復旧・独立Watchdog・外部操作禁止を維持する。遠隔再接続とCancel後整理は未確認で`IN_PROGRESS`を維持する。

## Coordinator実機診断（2026-09-28、attempt 15回収後）

Workerは復旧失敗へ固定の`restoreFailureCode`を追加した。CoordinatorはReportと差分を照合して`_collect`し、隔離Compileと対象6件成功を確認した。承認済み実機試験では約0.7秒で`NETWORK_RESTORE_FAILED`、段階は`INSPECT_ROUTE`だった。試験終了時に有線・Wi-Fiは`Enabled`、VPS宛Routeは`en5`で復旧済み。再有効化直後の経路照会が一時的にErrorを返している。次のWorkerは復旧待機の15秒期限内に限り、`ROUTE_INSPECTION_FAILED`を一時的な未収束として再照会し、正しい`en5`が戻れば成功、別Device・期限超過・他のErrorは失敗させる。実機の遠隔再接続とCancel整理は未確認で`IN_PROGRESS`を維持する。

## Coordinator経路照会の実機診断（2026-09-28、attempt 16回収後）

Workerは復旧後の`ROUTE_INSPECTION_FAILED`だけを15秒期限内で再照会する修正を行った。CoordinatorはReport・差分を照合して`_collect`し、隔離Compileと対象9件成功を確認した。承認済み実機試験では停止後のRoute検査が`ROUTE_INSPECTION_FAILED`となり、復旧段階へ進まなかった。終了時の有線・Wi-Fiは`Enabled`、VPS宛Routeは`en5`である。別の読み取り専用`route -n get -ifscope lo0`照会で、macOSは経路が存在しない場合に`not in table`を標準Errorへ出しながらExit 0かつInterfaceなしを返すことを確認した。次のWorkerはこの特定の「経路なし」応答だけを`undefined`として扱い、他の空出力・Errorは従来どおり失敗とする。実機の遠隔再接続とCancel整理は未確認で`IN_PROGRESS`を維持する。

## Coordinator実機試験成功（2026-09-28、attempt 17回収後）

Workerは既知のmacOS `not in table`応答だけを経路なしへ正規化し、他の空出力・Errorを拒否するUnit Testを追加した。CoordinatorはReportとRunnerの対象3 Pathを照合してattempt 17を`_collect`し、対象Unit／Integrationの隔離Compile、RunnerのTypecheck、対象Test 22件成功・失敗0・skip 0を確認した。

利用者が承認した実macOS手順で、Wi-Fiと`AX88179A`を一時停止した。試験専用RunnerはKAGOYA VPSのループバック限定合成HTTPSサーバーへSSH Tunnel越しに接続し、遮断中の実TCP／TLS失敗、復旧後の新Session、旧Sessionの拒否、Cancel済み合成Taskの再開拒否とローカルWorktree破棄対象化を確認した。実機Integration Testは1件成功・失敗0・skip 0で終了し、終了時に両Network Serviceが`Enabled`、VPS宛Routeが`en5`へ復旧している。Tunnelを停止し、VPSの試験専用Serverと一時Directoryを削除した。合成Taskは通常Runner受領Gateを越えず`DISABLED`として処理した。PR #105は利用者の判断どおりMergeしていない。

attempt 17のWorker報告自体は実機実行前の`partial`である。最終Worker確認と受入条件・差分の照合後に状態を判定する。

## Coordinator最終照合（2026-09-28、attempt 18回収後）

Workerの最終照合はコード変更なしの`partial`だった。Worker Sandboxのループバック待受拒否で対象Testは19 pass・3件がAssertion前に`EPERM`となったが、Coordinator環境では同じ対象22件が非Skip成功済みであり、実macOS遮断・復旧も成功している。AC-07の依存待ちと別TaskはAWOP-06-06の停止ACK後Lease解放・Claim／Reservation維持・別Task受領、AWOP-06-08のWAITING保持・明示再開・新Executionの受入済みDB Evidenceを参照する。AC-08の別Runnerへの非移行は本Runner試験に二台目がなく、子AWOP-12-05-C0のControl Plane試験で補完する。

本Ticket内には、B-03で4 attemptの上限へ到達して`PAUSED`になった**後も**接続とHeartbeatが維持される直接のAssertionがない。Runner側Write Scopeに限定し、上限到達後のHeartbeat継続とTask受領停止を対象Testで確認する。製品Sourceと外部Networkは変更しない。

## Coordinator Runner試験受入記録（2026-09-28、attempt 19回収後）

WorkerはB-03の4 attempt上限到達後に、同じRunner SessionのHeartbeat送信と新Task受領拒否を直接Assertionへ追加した。対象Unitの隔離TypeScript Compileと該当Case 1件成功、`git diff --check`を確認して`_collect`した。Runner側の対象・受け入れ条件・検証チェックを確認済みとして更新した。親Ticketの`DONE`はAWOP-12-05-C0の二Runner非移行Evidenceを確認してから判定する。

## Coordinator最終受入（2026-09-28）

子AWOP-12-05-C0の実差分・受け入れ条件・対象Test型検査を照合し、専用`awop_test`で二RunnerのIntegration Testが1 pass／0 fail／0 skip、生成Data残数0であることを確認して子Ticketを`DONE`とした。Runner AがOFFLINEでTaskがWAITINGの間、Runner BがAVAILABLEでもClaim・Execution・Lease・Commandが移らず、Bからの受領・Result・再開が拒否される。Runner Aだけが復旧後の再開候補となる。Runner AのOFFLINE化は子Test内の直接DB更新であり、Heartbeat停止からの実時間OFFLINE／WAITINGは受入済みAWOP-05-10-F8、新Session／新Executionと旧ID拒否はAWOP-06-08のEvidenceを照合した。Production Heartbeat timeout経路の直接E2Eは子Ticketの対象外である。

本TicketのRunner試験22件成功と実macOS遮断・復旧試験1件成功、AC-07のAWOP-06-06／06-08 Evidence、および上記の非移行試験を合わせ、全受け入れ条件を確認した。実機試験後のNetwork ServiceとRouteは復旧済みで、試験専用Tunnel・VPS一時Serverは削除済み。PR #105はMergeしていない。
