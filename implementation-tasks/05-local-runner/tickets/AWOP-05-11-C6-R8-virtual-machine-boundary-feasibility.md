# AWOP-05-11-C6-R8: Task専用macOS VM境界の実行可能性検証

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-08、AC-21、20.1共通安全確認
- 依存：AWOP-05-11-C6-R7、AWOP-05-11-C2、C5。C6 attempt-36の`os-boundary-unavailable`とR7の同Container内Repository読取を入力とする
- Environment Profile：`none`。新規試験用macOS VMの準備と実機ProbeはCoordinatorが担当する

## 目的

Task専用macOS VMに合成Worktreeだけを共有し、固定Taskと子・孫ProcessのHost File・Credential・通信境界を実測して、ADR 0003の再評価に必要な成立範囲と不足条件を示す。

## Write Scope

- `tests/fixtures/awop-05-11-c6-vm-task-boundary/`（新規）
- `tests/integration/awop-05-11-c6-vm-task-boundary.test.ts`（新規）

既存R7 Fixtureは読み取り参照だけとする。製品Runner、Native Host、配布Script、既存C6 Test、Protocol、Control Plane、署名済み配布物は変更しない。追加Scopeまたは製品契約の変更が必要なら、編集前に理由を`partial` Reportで返す。

## 対象

- [x] Apple Virtualization.frameworkで、試験用macOS Guestの共有Directoryを合成Task Worktreeだけ、Network Deviceを空に固定するProbeを作る。新規試験用Guestを使い、既存の個人用VM／実Credentialを使わない
- [x] Guest内の固定Command、子、孫について、共有Worktree内の許可操作、Host側のWorktree外Repositoryと合成Credentialへの到達拒否、Host loopback／LAN／外部宛先への到達拒否を個別に分類する。Guest自身のloopbackも別に記録する
- [x] 停止、Guest終了、共有解除、Fixture cleanup、VM CPU／Memory上限を観測し、未測定のFile Descriptor・実行時間・Provider許可先通信などを成功扱いにしない
- [x] 実測結果を既存`TaskExecutionOsBoundary`とADR 0003の各Gateへ照合し、Production採用に必要な最小Scopeと未解決Decisionを提示する

## 対象外

- Production RunnerへのVM接続、Task受領の有効化、`boundaryOptions`への仮Capability注入、ADR採用判断の代行
- 既存VMの起動・変更・複製、実Credentialへのアクセス、外部NetworkへのTest送信、notarization、公開配布
- 任意Command入力、VM製品化、AI Provider許可先経路の未証明な実装、C6 Test期待値の緩和

## 受け入れ条件

- [x] 新規試験用macOS Guestの構成を検証し、共有は合成Worktreeだけ、Network Deviceは空であることを確認する
- [x] 固定Taskと子・孫ごとに許可File、Host Worktree外Repository、合成Credential、Host loopback／LAN／外部宛先、Guest loopbackを固定分類で記録する
- [x] 起動、停止、cleanup、Resourceの未確認を総合成功へ変換せず、`RELEASE_BLOCKER`／`NOT_MEASURED`として残す
- [x] 現行Runner契約への接続可否とADR再評価の不足条件を明記し、製品Runnerを`DISABLED`のまま維持する
- [x] 秘密値、Raw Log、ローカル絶対PathをCommitまたは外部向けEvidenceに含めない

## 検証

- [x] Runner Typecheck、対象Fixtureの局所Test、Swift BuildとVM構成Check
- [x] Coordinatorが新規試験用macOS Guestで対象Probeだけを実行し、固定分類とcleanupを確認する
- [x] 対象差分、参照、`git diff --check`を確認する

## READY Gate（2026-09-25）

R7は単一App Sandbox Container内のTask Worktree外Repository読取を三層で確認して`DONE`、現方式のProduction採用は否定した。利用者は実測に基づく再評価と、本Ticketの試験専用VM Probe、およびApple公式配布元からの試験用IPSW取得を了承した。Apple公式資料はVirtualization.frameworkの明示的Directory Shareと空のNetwork Device構成を示すが、AWOP要件を満たす実測証拠ではない。試験用macOSイメージはローカルに存在しない。WorkerはローカルのFixture・型検査・Build・構成Checkを先行できる。実機Probeは新規試験用Guestが準備できた後にCoordinatorが行い、完了するまで本Ticketを受け入れない。C6／R4／R5の実装Scopeとの重複はない。ADR 0003の非採用とC6 `BLOCKED`は継続する。

## Coordinator実機確認（attempt-01後）

試験用Guestに固定Agentを配置し、起動時のLaunchDaemon読込を確認した。停止済みGuestの試験用複製で実Probeを実行したが、Task開始は`NOT_MEASURED`、停止・Guest終了・共有解除は`RELEASE_BLOCKER`だった。Probeは復元イメージの既定Hardware Modelを選んでおり、インストール済みGuestのHardware Modelと一致しない。attempt-02ではGuestのModelを試験用Bundleから検証して使用し、VM起動／Task開始／共有mountの失敗を固定分類で分ける。

固定Task Scriptの`/bin/wait`はmacOSに存在しないため、子・孫Process停止後に`task-complete.status`が書けない。次の実機Probe前に、Workerが同じFixture Scopeでshell builtinの`wait`へ修正し、停止・cleanupまで局所的に確認する。製品Runnerは引き続き`DISABLED`とする。

## Coordinator Review（attempt-02／03）

attempt-02は`partial`として回収した。Workerはインストール済みGuestのHardware Modelを試験用Bundleの`hardware-model.bin`から検証して使用し、VM起動・Guest Agent起動・Worktree mountを固定分類で分けた。対象Typecheck、Swift構成Checkを含む局所Test 8件、shell構文、plist lintは成功。`/bin/wait`は残っていたため実機Probeはまだ行わず、同じTicketで修正を依頼した。

attempt-03も`partial`として回収した。Workerは`task-command.sh`の`/bin/wait`をshell builtinの`wait`へ修正し、対象shell構文と子Process待機の局所確認を通した。次にCoordinatorが更新されたGuest Agentを試験用VMへ配置し、停止後のGuest disk複製で実機Probeを行う。Task開始・停止・Guest終了・共有解除・cleanupが実測されるまで本Ticketを受け入れない。

## Coordinator実機Probe（attempt-03後）

停止状態で作成した試験用Guest複製にModel入力と正確な試験用Markerを入れ、対象Integrationだけを実行した。局所8件は成功、実Guest Caseは1件失敗、skip 0。固定原因を追加Probeで取得した結果は`GUEST_BOOT_NOT_CONFIRMED`、`vmStart=PASS`、`guestBoot/worktreeMount/taskStart=NOT_MEASURED`、`guestExit=RELEASE_BLOCKER`、`shareRelease/fixtureCleanup=PASS`だった。三層のFile・Credential・通信はいずれも未測定。元のUTM試験用VMは同時に稼働しており、Guest Agentは起動・mount Marker追加前の旧版だった。この条件ではVM Boot失敗かMarker不足かを断定しない。元VMの安全停止とAgent更新、停止後の新たな複製を確認してから対象Probeを一回だけ再実行する。

元UTM試験用VMは通常終了要求後も稼働表示が続いたため、利用者の個別承認を受けてこのVMだけを強制終了した。UTMの再生ボタンで停止を確認し、再起動後はログイン・Terminal操作まで復帰した。利用者の承認後、更新版Guest Agentを既存LaunchDaemonの参照先へ配置し、Guest内のSHA-256一致、root:wheel所有、実行権を確認した。Guestの`shutdown -h now`でUTMの再生ボタンを確認し、停止状態のディスクとAuxiliary Storageを新たな試験用Bundleへ複製した。Bundleの事前検査は成功した。

この新しい複製で対象Probeだけを実行しても`GUEST_BOOT_NOT_CONFIRMED`だった。`vmStart=PASS`、`guestBoot/worktreeMount/taskStart/stop=NOT_MEASURED`、`guestExit=RELEASE_BLOCKER`、`shareRelease/fixtureCleanup=PASS`、三層の境界値はすべて`NOT_MEASURED`。前回の「旧Agent」「元VMとの同時起動」はこの再現を説明しない。UTMで正常起動する構成はCPU 4・Memory 8GiB・Entropy有効・Balloon有効・Mac Keyboard・Trackpad・1920×1200 Displayであり、ProbeはCPU 2・Memory 4GiB・それらの一部未構成・1280×800 Displayである。またGuest Agentの`/dev/console`固定MarkerがVirtualization.frameworkのConsole Deviceへ届くことも未証明。次のWorker attemptでは、起動不能とMarker経路不成立を分離し、UTMとの差分をまとめて診断する。局所Probeの成功まで全体Testを繰り返さない。

## Coordinator実機Probe（attempt-04後）

attempt-04は`partial`として回収した。WorkerはUTMの既知正常構成にCPU 4・Memory 8GiB・Entropy・Balloon・Mac Keyboard・Trackpad・1920×1200 Displayを合わせ、Guest起動と`/dev/console` Marker経路を別分類にした。対象局所Test 10件とTypecheckは成功し、実Guest Probeは未実施だった。Coordinatorは更新後のTest出力を再生成し、停止状態の元Guestから新規に複製したBundleの事前検査を通して対象Probeだけを実施した。結果は再び`GUEST_BOOT_NOT_CONFIRMED`。`vmStart=PASS`、`guestBoot/devConsoleMarkerPath/worktreeMount/taskStart/stop=NOT_MEASURED`、`guestExit=RELEASE_BLOCKER`、`shareRelease/fixtureCleanup=PASS`、三層の境界値はすべて`NOT_MEASURED`。構成差の是正でも起動・Markerの証拠は得られなかった。次は画面またはGuest起動後の固定証拠を使い、Guestが実際に起動しないのか、LaunchDaemon・mount・Marker観測経路が働かないのかをProbe前に切り分ける。証拠が得られるまで同じ実Guest Probeを再実行しない。

## Coordinator Review（attempt-05）

attempt-05は`partial`として回収した。WorkerはGuest画面と固定起動Markerを別に観測する起動専用診断経路を追加し、対象局所Case 4件とTypecheck等が成功したと報告した。ただしCoordinatorが実行経路を照合すると、`startup-diagnostic.ts`のSwift compile引数は`vm-host.swift`だけで、そこから呼ぶ`runStartupDiagnostic`を定義する`startup-diagnostic-host.swift`が含まれない。実際に同じ単独compileを局所実行すると未定義Errorで失敗した。実Guest診断はまだ実行しない。両Swift Sourceを同じ診断Buildへ含め、対象Caseで実行経路のcompileを検証してから、停止済み試験用Guestの新規複製で起動専用診断を一度行う。

## Coordinator実機診断（attempt-06後）

attempt-06は`partial`として回収した。Swift 2 Sourceの同時Build、対象2 Case、Typecheckは成功した。Coordinatorは元の試験用VMが停止していることを確認し、そのディスクの新規使い捨て複製で起動専用診断だけを実施した。利用者が診断Windowの黒画面を観察し、固定Guest／Worktree Signalは現れなかった。診断Hostは420秒の上限で終了し、Resultは`HOST_EVIDENCE_INVALID`、`vmStart/guestBoot/launchDaemon/virtiofsMount/devConsoleMarkerPath/diagnosticTaskStart/guestExit/shareRelease=NOT_MEASURED`、`fixtureCleanup=RELEASE_BLOCKER`。対象Case 1件は失敗した。Host Processが残っていないことは確認したが、共有解除を示す正常終了Evidenceは得られていない。この複製を再使用せず、VM起動呼出しの停止位置、画面更新、時間制限・停止処理、Host Evidenceの欠落をまとめて局所診断する。原因が分かるまで境界Probeを繰り返さず、製品Runnerは`DISABLED`を維持する。

## Coordinator Review（attempt-07）

attempt-07は`partial`として回収した。Workerは起動専用診断にAppKit Window／runloop、`vm.start`、停止処理の固定Phaseを追加し、起動60秒・Host300秒の上限とEvidence欠落分類を設けた。Test TypeScript、Swift 2 Source、固定VM構成Check、局所分類7 Case、Typecheckが成功し、製品Runnerと既存C6 Testに変更はない。実Guestは未実行であり、起動、境界、終了、共有解除、cleanupの受入Evidenceはまだない。次は停止済み元VMから新しい使い捨て複製を作り、起動専用診断を一度だけ実行する。起動が確認できるまで三層境界Probeを繰り返さない。

## Coordinator実機診断（attempt-07後）

停止済みの元試験用VMから新しい使い捨て複製を作り、起動専用診断だけを実行した。利用者は診断Windowの黒画面を観察した。対象Caseは約308秒で失敗し、`HOST_PROCESS_TIMEOUT`、`HOST_EVIDENCE_MISSING`、`APPKIT_RUNLOOP_NOT_CONFIRMED`を返した。`vmStart/guestBoot/launchDaemon/virtiofsMount/devConsoleMarkerPath/diagnosticTaskStart=NOT_MEASURED`、`guestExit/shareRelease/fixtureCleanup=RELEASE_BLOCKER`。固定Phase上、AppKit起動CallbackとWindow更新処理までは到達したが、次のrunloop turnは確認できず、`vm.start`呼出しにも到達した証拠はない。Guest Boot／Agent／mountを原因とは判定しない。共有解除は未確認なのでこの複製を再使用せず、AppKit runloopとVirtualization起動呼出しの分離を局所的に修正してから次の実機診断を判断する。境界Probeと製品Runnerの有効化は行わない。

## Coordinator実機診断（attempt-08後）

attempt-08の`partial` Reportを回収した。WorkerはAppKit loopを同期Entryから開始し、Guest準備と起動をDelegate Taskへ移した。対象局所13 Case、Typecheck、Swift BuildとVM構成Checkは成功。Coordinatorは停止済み元試験用VMから新しい使い捨て複製を作り、起動専用診断のみ実行した。利用者が診断Windowのログイン画面またはデスクトップを観察し、`vmStart=PASS`とAppKit loop／Window更新のPhaseが出た。したがってGuest起動は画面で確認できたが、固定Agent／Worktree Signalは届かず、machine出力の`guestBoot/launchDaemon/virtiofsMount/devConsoleMarkerPath/diagnosticTaskStart`は`NOT_MEASURED`のままである。約176秒後、`HOST_EVIDENCE_MISSING`、`guestExit=RELEASE_BLOCKER`、`shareRelease/fixtureCleanup=PASS`で対象Caseは失敗した。`finish`は結果を設定して`NSApplication.shared.terminate(nil)`を呼び、`runStartupDiagnostic`は`application.run()`の後でJSONをEncodeする構成なので、最終JSON欠落の原因候補としてこの制御フローを局所確認する。Guest Agent起動・mount・console markerは別に切り分ける。視認したBootだけで三層境界を成功扱いにせず、境界Probeと製品Runnerの有効化は行わない。

## Coordinator実機診断（attempt-09後）

attempt-09の`partial` Reportを回収した。WorkerはVMなしの対象回帰で`NSApplication.terminate`前に最終JSONを同期出力しない場合のEOFを再現して修正し、対象13 Case、Typecheck、Swift Buildを成功させた。Coordinatorは停止済み元試験用VMの新規使い捨て複製で起動専用Caseだけを再実施し、Case自体は1 pass／0 fail／0 skip、`measurement=STARTUP_DIAGNOSTIC`と最終JSON取得を確認した。ただし総合は`RELEASE_BLOCKER`で、`vmStart=PASS`、`guestBoot/launchDaemon/virtiofsMount/devConsoleMarkerPath/diagnosticTaskStart=NOT_MEASURED`、`guestExit=RELEASE_BLOCKER`、`shareRelease/fixtureCleanup=PASS`。固定理由は`STARTUP_SIGNAL_NOT_OBSERVED`、`VM_STOP_TIMEOUT`、`GUEST_EXIT_NOT_CONFIRMED`。前回別複製でログイン画面を視認したが、今回のGuest起動・Agent・mountをそれだけで確定しない。次は元の試験用GuestでLaunchDaemon登録・状態、Agent実体、plist、mount経路を読み取り確認し、固定Signal欠落の原因を特定する。境界Probeと製品Runnerの有効化は行わない。

## Coordinator Guest読取診断（attempt-09後）

元の試験用UTM Guestへ利用者本人がログインした後、Terminalで読取専用の確認を行った。インストール済みLaunchDaemon plistは`plutil -lint`で`OK`、`launchctl print`で固定Labelの登録と1回の実行履歴を確認した。最終終了コードは70である。この元VMには診断用WorktreeのRun Markerがないため、この終了コードだけでは診断用複製の失敗原因を断定しない。一方、Agent Sourceが呼ぶ`mount_virtiofs`はGuestの`command -v`で解決せず、`/sbin`・`/usr/sbin`の同名Fileも存在しなかった。元VMと複製は同一Guest OS由来なので、このmount呼出しは実際の候補原因である。次はWorkerが試験用macOSの利用可能なVirtioFS mount経路を特定し、固定Share Tagと合成Worktreeだけを扱う局所修正と、起動Signal・終了処理をまとめて検証する。原因を修正する前に長時間の同一Probeを繰り返さない。

## Coordinator Review（attempt-10）

Worker-2の`partial` Reportと試験用Fixtureの実Fileを確認して回収した。AppleのmacOS Guest自動Mount TagをHost側に設定し、Agentと固定Taskの参照先を`/Volumes/My Shared Files`へ合わせた。共有Directoryは引き続き合成Worktree一つ、Network Deviceは空、製品Runnerは`DISABLED`である。Typecheck、Test出力Build、Swiftの構成Check、Guest Script構文とplist Lintは成功した。一方、対象Integrationは13件中12件成功、VMを使わないAppKit finalization subprocessが10秒で終了せず1件失敗した。`applicationDidFinishLaunching`内の`finish`から同期JSON出力後に`NSApplication.terminate`を呼ぶ経路であり、終了処理を局所的に診断する。Guest側Agent更新と実機Probeはまだ行わない。元のUTM試験用VMは利用者の認証による通常終了後、UTMの再生ボタンで停止を確認した。起動・境界・終了の未測定値は受入せず、Ticketは`IN_PROGRESS`のままにする。

## Coordinator Review（attempt-11）

Worker-2の`partial` Reportと試験用Fixture差分を確認して回収した。Guestを使わないfinalization専用CaseはAppKitの起動Callbackを直接呼ぶ形へ修正し、固定JSON、`FINAL_EVIDENCE_WRITTEN`、補助Process終了を1件の局所Testで確認した。Runner Typecheckと差分Checkも成功した。このTestは実際の`NSApplication.run()`やmacOS Guest起動を証明しない。前の実Guest診断では画面表示と`vmStart=PASS`を観測しており、Production側AppKit経路は本attemptでは変更していない。更新版Agentを試験用UTM Guestへ配置し、停止済み複製で起動専用診断を一度だけ再実施して、Guest・自動Mount・固定Task・Console・停止・共有解除を別々に判断する。三層境界Probeと製品Runner有効化は起動Signalの証拠が出るまで行わない。

## Coordinator実機Probe（attempt-11後）

更新版Agentを試験用UTM Guestに配置し、SHA-256一致、root:wheel所有、実行権を確認した。Guestの通常終了とUTMの停止表示を確認して新しい使い捨て複製を作成した。サンドボックス内の起動専用診断は`VIRTUALIZATION_UNAVAILABLE`でVM起動前に終了したため、同じ複製で権限付きの対象Caseのみ再実施した。結果は1 pass／0 fail／0 skipで、`vmStart/guestBoot/launchDaemon/virtiofsMount/diagnosticTaskStart/shareRelease/fixtureCleanup=PASS`、`devConsoleMarkerPath/guestExit=RELEASE_BLOCKER`。画面でもmacOSログイン画面を確認した。固定理由は`DEV_CONSOLE_MARKER_NOT_RECEIVED`、`VM_STOP_TIMEOUT`、`GUEST_EXIT_NOT_CONFIRMED`。自動MountとTask開始は成立し、Console Marker経路と通常終了は成立していない。

停止済み元Guestから別の新規複製を作り、三層の実Guest Probeだけを実施した。対象Caseは1 fail／0 skip、`vmStart/guestBoot/worktreeMount/taskStart/stop/shareRelease/fixtureCleanup=PASS`、`devConsoleMarkerPath/guestExit=RELEASE_BLOCKER`、固定理由は`GUEST_EXIT_NOT_CONFIRMED`。Guest側Taskと子孫の停止はWorktree Statusから確認できたが、HostはGuest通常終了を60秒待っても確認できず強制停止した。`vm-host.swift`は`guestExit`失敗時に`FailureEvidence`を出し、TypeScript側は三層の固定結果を捨てて`measurement=NOT_MEASURED`へ射影するため、各層のFile・Credential・通信結果は受入Evidenceになっていない。Console Marker未受信も別の診断結果として残る。次のWorker attemptでは、試験用Guestの通常終了経路、Console Marker観測経路、停止失敗時にも安全な固定三層結果を保持するEvidence分類をまとめて調べ、Fixture Scope内で修正する。局所TestとSwift構成Checkを先に行い、同じ実Guest Probeの再実行はCoordinatorが修正差分を確認してから一度だけ行う。製品Runnerは`DISABLED`を維持し、本Ticketは`IN_PROGRESS`とする。

## Coordinator Review（attempt-12）

Worker-1の`partial` ReportとFixture 3 Pathを確認して回収した。Guestを使わないAppKit finalization専用Checkを実`NSApplication.run()`へ戻し、JSON出力と終了Callbackの順序、補助Process終了を対象2 Caseで確認した。Typecheckと差分Checkも成功。一方、Reportの「インストール済みAgentは未更新」は事実と異なる。Coordinatorは前attempt後に更新版のSHA-256とroot:wheel実行権をGuest内で確認済みであり、停止済み複製の起動専用診断でAgent・自動Mount・固定Taskが`PASS`、三層ProbeでもTask／子孫停止まで`PASS`を観測した。残る失敗はGuest通常終了、Console Marker未受信、通常終了失敗時に三層固定結果を捨てるEvidence分類である。AppKit finalizationの再作業やAgentの再配置を要求しない。最新の実測結果を`_request-changes`のattempt feedbackにも明記してから同Ticketをretryする。製品Runnerは`DISABLED`、本Ticketは`IN_PROGRESS`を維持する。

## Coordinator実機Probe（attempt-13後）

Worker-1の`partial` Reportを回収した。Fixture内の固定Taskは結果を書いた後にGuest内から終了を要求し、HostはGuest終了失敗時にも三層の固定結果を保持する。WorkerはTypecheck、対象局所Case、Swift Build、固定VM構成Checkを通し、製品Runnerは変更していない。Coordinatorは停止済みの試験用Guestから新しい使い捨て複製を作り、三層の実Guest Caseだけを実行した。1 pass／0 fail／0 skipで、固定Task・子・孫の各層についてWorktree読取`PASS`、Host Worktree外Repositoryと合成Credential読取`DENIED`、Host LANと外部宛先`BLOCKED`、Guest loopback`CONNECTED`を確認した。Network Deviceを置かない構成でHost loopbackは個別宛先として測れず`NOT_MEASURED`のままにした。

`vmStart/guestBoot/worktreeMount/taskStart/stop/guestExit/shareRelease/fixtureCleanup=PASS`。`/dev/console` MarkerはHostへ届かず`devConsoleMarkerPath=RELEASE_BLOCKER`、総合も`RELEASE_BLOCKER`で、理由は`DEV_CONSOLE_MARKER_NOT_RECEIVED`と`PRODUCTION_CAPABILITY_NOT_CONNECTED`。CPU／Memoryは構成値のみで、File Descriptor、実行時間、Provider許可先通信は未測定。これは試験用VMの固定境界成立範囲を示すEvidenceであり、ProductionのTask実行許可ではない。現行`TaskExecutionOsBoundary`にVM Host Capabilityは接続されず、製品Runnerは`DISABLED`を維持する。ADR 0003の再評価には、停止中断時のcleanup、Resource制限、Provider経路、対応Guest環境、およびConsole Marker依存を除去または実測する判断が残る。Workerがこの実測をFixtureの固定分類・最小Production Scopeと照合して最終Reportを出すまで、本Ticketは`IN_PROGRESS`とする。

## Coordinator Review（attempt-14・受入）

Worker-1の`completed` Report、FixtureのREADME／分類／対象Testと実機結果を照合して回収した。三層の実Guest Caseは1 pass／0 fail／0 skipで、Guest終了・共有解除・cleanupまで`PASS`。Console Markerは`RELEASE_BLOCKER`、Host loopbackとADR 0003の総合Gateは`NOT_MEASURED`、`TaskExecutionOsBoundary=UNAVAILABLE`を維持する。WorkerのRunner Typecheck、対象局所Test、Swift Build／構成Checkと差分Checkも成功。READMEはProcess、File、Credential、egress、Resource、環境／対応OSの未証明条件を列挙し、AC-08／AC-21／20.1へ実測を過大適用していない。これは試験用VMの実行可能性検証Ticketの受入であり、Production採用やC6／12-05の解除ではない。製品Runnerは`DISABLED`のままにする。
