# AWOP-05-11-C6-R11: VM Task Resource実適用の実機Evidence

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.7、[ADR 0003](../../../decisions/0003-local-runner-safety-boundary.md)
- 対応AC：AC-08、AC-21
- 依存：AWOP-05-11-C6-R9 `DONE`
- Environment Profile：`none`。実Guestへの変更と実機GateはCoordinatorが行う

## Repository整理時の保存（2026-09-30）

旧Worker Worktreeに残っていた受入済みResource FixtureとIntegration Testの7ファイルは、通常mainへ未反映だったため削除せず、Runnerの専用ローカルBranch `coordination/awop-05-11-c6-r11-evidence`、Commit `c98dbeb`へ保存した。追加実装・実Guest試験・受入判定は行っていない。古い通信・Tracking差分と旧レイアウトの一時Sourceコピーを除去し、Worker Worktreeは最新mainへ切り替えてcleanにした。保存BranchのRemote Push、PR、mainへの統合は未実施であり、通常mainのFixtureをこの受入Snapshotと同一とは扱わない。

利用者のmain統合・Push指示により、保存Commitの7ファイルだけを最新mainへ競合なく取り込んだ。mainの統合Commitは `06a67e7`。実Guestの再実測や通常Runnerの有効化は行わない。

統合mainでTypecheck、Test Compile、対象Integration Test 38件（fail 0／skip 0）、差分検査が成功した。通常CheckoutのProtocol依存にdistがなかったため、lockfile指定の固定Commitを既存ローカルGit ObjectからBuildしてnode_modulesだけ修復した。Source／lockfileの変更や外部依存取得は行っていない。origin/mainへPush済み。IDLEのWorker Worktreeも最新mainへ更新し、保存用Branchを削除した。

## 現在の進行（2026-09-26）

CPU（setting `4`）、Memory（`268435456` bytes）、File Descriptor（`64`）、Execution Time（`2`秒）は、それぞれ別の実Guest baseline／over-limit Gateで`APPLIED`。各GateのTask Resultと後片付けを確認した。広いTask実行OS境界は`UNAVAILABLE`、Provider egressは`NOT_MEASURED`のため、全体は`RELEASE_BLOCKER`、通常Runnerは`DISABLED`のまま。R11のResource Gateは受入済み。

## 目的

4つのResource実適用Evidenceと現行Runner差分を照合し、R11の受入を確定する。attempt-26とattempt-27で追加された差分はattempt-28からattempt-30で整理した。

## attempt-28回収後の判断（履歴）

attempt-28はFD workload自己制限、Guest Agent照合追加、Host期限起点変更を戻し、局所Validationは成功した。ただし`native/vm-task-host.swift`の`waitForTaskResult`で、`host_timeout`送信条件が`if !timeoutSent && Date() >= taskDeadline`になっており、実Guest Gateを通した版の`if started && !timeoutSent && Date() >= taskDeadline`から`started`が抜けている。この一行だけを復元する。Native HostのSwift Buildと期限経路の局所Test、差分検査で確認し、他のSourceやGuest Gateには触れず、整合したら`completed`で報告する。

## attempt-29回収後の判断（履歴）

attempt-29で`started`条件は復元され、Native Host Swift Buildと差分検査は成功した。`tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts`の`native Host accepts pre-deadline completion and keeps late host_timeout results distinct`だけは、Native Hostに存在しない`--test-result-deadline`を実行してexit 64になる。`C6_R11_RESULT_DEADLINE_SELF_TEST`と同CLI FlagはこのTest以外に参照がなく、実際の期限経路を検証しない。今回のWorker作業はこの無効なTest Blockだけの削除。対象Unit Testと型検査、差分検査を行い、他のSource・Test・Guestを変更せず、成功なら`completed`で報告する。実GuestのExecution Time成功Evidenceは保持する。

## attempt-27回収後の判断（履歴）

attempt-27は差し戻し依頼に反してFD workloadへ自己制限を再追加し、Host fixtureのExecution Time結果分類も変更した。attempt-26のHost期限起点変更とGuest AgentのFD照合追加も残っている。これらattempt-26／27の追加差分をすべてattempt-25時点へ戻す。workload自身は上限を設定せず、Guest Agentのattempt-22 FD wrapperが上限を設定する構成にする。attempt-25の自己制限禁止Testは維持する。

Coordinatorが各Resourceの実Guest baseline／over-limitと後片付けを既に確認済みである。今回の対象は差し戻しと局所整合確認のみ。Guest Agentを配置しない。実Guest Gate、CPU／Memory／Execution Timeの再実行、追加の仕様改善を行わない。復元後に不整合がなければ`completed`で報告する。

## attempt-26回収後の判断（履歴）

attempt-26は依頼外の3ファイルを変更した。`native/vm-task-host.swift`の期限起点変更、Guest AgentのFD wrapperに追加したsoft／hard値照合、これらに対応するIntegration Test変更だけをattempt-25時点へ戻す。attempt-25で追加したworkloadの自己制限禁止Testと、attempt-22までのAgent FD設定は維持する。変更前の実Guest Gateは4 Resourceとも`APPLIED`で、Task Result・Guest終了・共有解除まで確認済み。attempt-26版をGuestへ配置したりGateを再実行したりしない。

差し戻した3ファイルと既存Evidenceの整合を局所的に確認し、新たな不整合がなければ`completed`で報告する。追加の機能改善、Host deadline修正、数値変更、Guest操作、全体Testは今回の作業に含めない。下記の旧節とWorker Promptの古いCoordinator feedbackにあるFD／Execution Time実Guest再測定依頼は履歴である。

## attempt-25回収後の判断（履歴）

attempt-25で前回追加されたFD workload自身の`ulimit`と、その単独実行Testは除去された。Coordinatorが実ファイルを確認し、workloadが上限を設定しないことを検査するTestも確認した。attempt-22時点のGuest AgentによるFD設定と、その状態で通過した実Guest FD Gateを受入根拠にする。CPU、Memory、Execution Timeの成功済み実Guest Gateも維持し、再実行しない。

attempt-25 Reportの「Host期限は`task_started`後に開始する」は現行Sourceと一致しない。`native/vm-task-host.swift`は`start`送信直後に`taskDeadline`を作り、認証済み`task_started`で`started`をtrueにする。既存のExecution Time実Guest Gateは正常baseline、超過時`TASK_TIMEOUT`、stop、Guest終了、共有解除、cleanupを確認済み。この期限起点の記録だけを実Sourceに合わせ、追加のGuest GateやHost実装修正は行わない。

次attemptはこの差分と既存Evidenceの整合を読み取り確認し、追加変更・再検証が不要なら`completed`として報告する。新たな欠陥を確認した場合だけ具体的な不整合を示す。過去の節・Coordinator feedbackにあるFD／Execution Time Gate再実行依頼は履歴であり、今回の作業ではない。

## attempt-18の依頼内容（履歴）

過去のattempt記録は履歴であり、今回の作業ではない。CPU実Guest baselineは`NOT_APPLIED / BASELINE_NOT_CONFIRMED`だった。原因は`tests/fixtures/awop-05-11-c6-vm-task-boundary/guest-task-control-agent.swift`の`spawnTask`で、`AWOP_C6_R11_POLICY_STATUS`を`sudo`の環境に入れた後、起動引数の`/usr/bin/env -i`がそれを消すこと。固定Resource TaskだけにPolicy状態を`env -i`後の環境引数として渡す最小修正を行う。対象の局所Test、Swift Build、Typecheck、`git diff --check`で確認し、変更FileとBinary SHAを報告する。新規差分なしのReportは、この原因の修正完了とは扱えない。実Guest起動・Agent配置・CPU再測定はCoordinatorが行う。他Resourceの試験、既成功8 Task、AppKit finalizationの追加試験は今回行わない。

## 当初の実装目的（履歴）

当時の実装目標は一つ。`guest-task-control-agent.swift`の`spawnTask`で、非nilのResource Policy状態を`/usr/bin/env -i`の後の環境引数へ追加する。具体的には、`LANG=C`などの固定環境引数の後、`request.command`より前に`AWOP_C6_R11_POLICY_STATUS=\(resourcePolicyStatus)`を加え、nilなら追加しない。既存の`taskEnvironment`側の値だけでは`env -i`に消されるため代用にならない。変更はGuest Agentとこの引数を確認する局所Testに限り、Swift Build、Typecheck、`git diff --check`を実行する。Resource Selectorの再実装、AppKit Test、実Guest起動はこのWorker Taskに含めない。Coordinatorが更新版Binaryを配置し、Task-wide Resource Gateを続ける。

親Ticketの最終目的は、R9で`CONFIGURED_ONLY`／`NOT_MEASURED`だったCPU、Memory、File Descriptorと実行時間について、Task専用VM内のTask全体へ制限が実際に効くか判定し、条件と不足を固定すること。子Processごとの制限継承を個別に証明することは求めない。

## Write Scope

- `tests/fixtures/awop-05-11-c6-vm-task-boundary/`のResource Probeに必要なFileだけ
- `tests/integration/awop-05-11-c6-vm-task-boundary.test.ts`の対象Caseだけ
- `native/vm-task-host.swift`のVM Resource設定、超過時停止・Result分類に必要な箇所だけ
- `tests/fixtures/awop-05-11-c6-vm-task-boundary/guest-task-control-agent.swift`のGuest Resource適用・超過通知に必要な箇所だけ
- `vm-task-os-boundary.ts`と対象Unit Test（Native HostのResult契約変更が必要な場合だけ）
- `tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts`の期限変更に対応する対象Caseだけ

上記以外の製品Runner Source、R10のSource／Test、C6 Test、Control Plane、Protocol、署名済み配布物を変更しない。Host／Guestの既存安全境界を緩めない。試験用Guestの変更が必要なら、Coordinatorが対象と権限を確認する前にWorkerは実機操作しない。

## 対象

- [x] CPU、Memory、File Descriptor、実行時間を個別に設定値・実適用・超過時終了として分類する
- [x] Task全体の資源使用が制限を迂回できないことと、超過後のGuest停止・共有解除を固定分類で確認する
- [x] 今回の試験対象macOS／Guest権限と、未適用・未測定時の`UNAVAILABLE`／`RELEASE_BLOCKER`条件を記録する。一般提供用の全OS行列は本Ticketへ含めない

## 対象外

- Provider通信、製品RunnerへのCapability注入、容量値の本番確定、外部Service／Credential
- R8／R9の成功済みFile／Credential／通信全体Probeの再実行

## 受け入れ条件

- [x] Guest Agentの`spawnTask`でResource用Policy状態が`/usr/bin/env -i`後のTask環境へ届き、通常Taskに不要な環境や秘密値を追加しない
- [x] nonnil／nilのPolicy状態で`env -i`後の環境引数が正しく分岐する局所Testが成功する
- [x] 各Resourceを`APPLIED`、`NOT_APPLIED`、`NOT_MEASURED`へ根拠付きで区別し、構成値だけで`APPLIED`としない
- [x] 合成Task全体の超過時に拒否／停止とGuest終了・共有解除を確認し、不明なら`RELEASE_BLOCKER`とする。既知の子Processだけに個別設定した結果をTask全体の成立証拠としない
- [x] Provider egressおよび未検証のOS／権限を成功へ昇格せず、Runnerの`DISABLED`を維持する
- [x] 対象のGuestなしTest、Typecheck、Swift Build、Shell構文、`git diff --check`が成功する

## 検証

- [x] `spawnTask`の`env -i`後の固定引数を検査する局所Test、Swift Build、Typecheck
- [x] Resource分類と失敗境界の局所Test
- [x] Coordinatorが停止済み使い捨てGuestでResource別の実機Caseだけを実行し、pass／fail／skipと適用・片付け結果を記録する

## READY Gate（2026-09-25）

R9は認証済み制御・結果、Task・子・孫の偽造拒否、Timeout／Cancelを実測して`DONE`。CPU／Memoryは構成値のみ、File Descriptorは未測定であり、制限成立とは扱わない。本TicketはR9 Fixtureだけに書き、R10の製品Sourceと非重複で並行できる。Provider egressは別Gateとして保持する。

attempt-01はEvidence分類器とGuestなしの対象Test 3件を追加した`partial`。実GuestのResource設定・基準Task・超過結果を作るProbe経路がないため、`APPLIED`へ昇格できる実測は0件。分類器の入力文字列`REAL_GUEST`だけを実機証明とせず、次attemptではHost／Guestの実Probeと固定Evidence生成を先に実装する。Coordinatorは対象Resource Caseだけを停止済み使い捨てGuestで実行する。

attempt-02はGuest用のResource負荷Scriptと局所Testを追加した`partial`。R9の認証済みTask経路はCommandを`task-command-r9.sh`へ固定しており、新Scriptはまだ実行されない。Host側測定・固定Evidence生成・実Guest結果は0件。R10が同じR9境界を読み取り中のため、その製品接続差分を確認してから必要最小のFixture接続Scopeを決め、Guest操作はCoordinatorが行う。`IN_PROGRESS`を維持する。

attempt-03は固定Resource WorkloadをR9の認証済みTask／Result経路へ接続し、4 Resourceのbaseline／超過を個別Taskで測る明示Gateと固定Evidence生成を追加した。Guestなしの対象10 Test、Typecheck、Swift Build、Shell構文、差分検査は成功。Host ShellでCPU／Memory／FDのhard limit設定は拒否され、構成値だけでは適用済みと分類していない。実Guest測定はWorkerが実施しておらず、Coordinatorが停止済みの既存試験用Guestで対象Gateを実行している。結果が確定するまで`IN_PROGRESS`を維持し、通常Runnerは`DISABLED`のままとする。

## attempt-03回収後の実Guest結果（2026-09-26）

Coordinatorは停止済みの既存試験用GuestでR11の実Gate対象Caseだけを1回実行した。`1 pass / 0 fail / 0 skip`、約396秒。固定Evidenceは`REAL_GUEST`、CPU=`NOT_APPLIED`（setting 0）、Memory=`NOT_MEASURED`（setting 67108864）、File Descriptor=`NOT_APPLIED`（setting 0）、Execution Time=`APPLIED`（setting 2）で、Guest終了と共有解除はともに`PASS`、全体は`RELEASE_BLOCKER`、通常Runnerは`DISABLED`だった。終了後、GuestディスクのOpen Handleはない。

現Evidenceの理由コードは`RESOURCE_PROBE_NOT_RUN`だが、実際にはProbeを実行しており、この文言は不正確。CPU／FDの設定拒否とMemoryの未測定理由を同じCaseの認証済みResultから個別に分類できるよう、WorkerはFixture／対象Testに秘密値・Raw Logを含まない最小の診断を追加する。実Guestを全8 Taskで再実行する前に、局所Testで分類器と各ResourceのResult経路をまとめて確認する。適用されなかった制限を`APPLIED`へ昇格せず、Guest境界を緩めない。製品RunnerへのResource適用変更が必要なら、このTicketのScope外として具体的なFollow-upを提示する。

## attempt-04回収後の実Guest分類（2026-09-26）

Workerは認証済みR9 Task ResultからResource別の固定診断を導出し、Guestなしの対象7 Test、Typecheck、Native Build、Shell構文、差分検査を通した。Coordinatorは停止済みの同じ試験用Guestで対象Caseを1回再実行し、`1 pass / 0 fail / 0 skip`、約363秒。CPU、Memory、File Descriptorはいずれも`LIMIT_SETTING_REJECTED`で`NOT_APPLIED`、Execution Timeだけ`APPLIED`。Guest終了と共有解除は`PASS`、全体は`RELEASE_BLOCKER`、通常Runnerは`DISABLED`。終了後、GuestディスクOpen Handleはない。

Resource不足の原因群が明確になったため、同じProbeを反復しない。CPU／Memory／FDのTask・子・孫への強制制限は未成立であり、本Ticketの実適用ACとAWOP-05-11のTask受領Gateを満たさない。Fixtureの分類だけで制限成立とは扱わず、採用済みVM方式のどの権限境界で上限を適用できるかを設計・実測してから必要な製品／Guest差分を分離する。本Ticketは`IN_PROGRESS`のまま保持する。

## 次attemptの局所診断（2026-09-26）

CoordinatorがHost macOSの`/bin/sh`で制限設定だけを切り出して確認した。CPU `ulimit -t 1`とFD `ulimit -n 16`はhard先行だと各`Invalid argument`で失敗し、soft先行ならsoft／hardとも成功した。現在のFixtureはhard先行である。Memory `ulimit -v 65536`はsoft／hardのどちらも`Invalid argument`で失敗した。Hostでの結果はGuest内成立の証拠ではない。

次attemptでは、まずCPU／FDの順序だけを修正して局所Testを実施する。MemoryはmacOS GuestでTask・子・孫へ継承される強制上限を設定できる仕組みを、既存のFixture／AgentとOS APIから調べ、設定が拒否された理由と実装の最小Scopeを報告する。分類器の偽陽性を防ぎ、実Guestの8 Task Gateは各設定方法が局所的に確認できるまで再実行しない。Guestへの管理者権限による配置はCoordinatorが別途行う。

## attempt-05回収後のHost局所結果（2026-09-26）

WorkerはCPU／FDをsoft先行に直し、ADR 0003の既存P4 Evidenceに沿ってMemoryを`taskpolicy -m 64`へ変更した。Guestなしの対象7 Test、Typecheck、Native Build、Shell構文、差分検査は成功。CoordinatorがHost上の対象Fixtureだけを実行すると、Memory baselineはexit 0だったが、現行96 MiB超過Workloadも正常終了したため、Fixtureは未停止を示すexit 85を返した。これはGuestでのMemory適用証拠にはならない。

同じHost上の隔離子Processで、96 MiBを4 KiBごとに実際に書き換えるWorkloadを`taskpolicy -m 64`配下で実行するとexit 137（`SIGKILL`）になった。次attemptはMemory超過Workloadが確実にResident Pageへ触れる最小修正を行い、Host局所Baseline／Over-limitを両方確認する。CPU／FDの設定もHost局所Probeで検証し、Guestでの再測定は全Resourceの局所条件が成立してから1回だけ行う。Runnerは引き続き`DISABLED`。

## Memory子Process継承の局所否定（2026-09-26）

CoordinatorがさらにHostで最小階層を分離した。`taskpolicy -m 64`から96 MiBをページごとに書き換えるPerlを直接起動するとexit 137だが、同じPerlを`taskpolicy -m 64 /bin/sh -c ...`の子Processで起動するとexit 0になった。現在のFixtureもTask側Shellへ`taskpolicy`を適用して子・孫で負荷をかけるため、更新途中のMemory超過Caseは再びexit 85（期待した停止なし）だった。少なくともこのHost条件ではMemory上限の子への継承を証明できず、Guest全体Caseは実行しない。Workerは直接対象Processだけを止める結果をTask・子・孫の境界成立と誤認せず、VM全体のMemory上限や子ごとの強制適用など、要求されるProcess Tree境界を満たす方式を局所実測してから報告する。

## attempt-06回収後の受入判断（2026-09-26）

Workerは固定FixtureのTask・子・孫にそれぞれ`taskpolicy -m 64`を明示的に付け、Hostの固定Workloadでは4 Resourceの基準／超過が想定どおりになった。対象7 Test、Typecheck、Native Build、Shell構文、差分検査は成功した。しかし実Repository Taskは任意の子・孫を起動でき、各子に`taskpolicy`を明示的に付けるFixtureでは継承／非迂回を証明できない。上記の隔離子Processは上限を継承せずexit 0だった。現段階でGuest8 Taskを通しても本TicketのProcess Tree ACには届かないため、実Guestを再実行しない。

次attemptはコードを増やす前に、既存Agent・Native Host・Virtualization設定と現macOSの利用可能な仕組みを一括で調べる。任意のTask子Processを含むMemory上限をTask専用VM境界で強制できる方式と、CPU／FD／時間への影響、Guest停止・共有解除、必要な最小Write ScopeをEvidence付きで報告する。対象OS／権限で成立する方式がなければ`UNAVAILABLE`／`RELEASE_BLOCKER`を維持し、製品Source変更が必要なら別TicketのScopeを提案する。固定Fixtureの成功を任意子Processの成功へ昇格しない。

## attempt-07回収後の訂正（2026-09-26）

WorkerのReportは対象File変更なし、GuestなしTest 7件とHost固定Workloadの成功を記録したが、上記の任意子Processに対するMemory上限の継承／迂回を調べていない。Guest Probeを先に回すFollow-upは採用しない。`taskpolicy -m`をShellに付け、そのShellから上限なしの子Perlを起動するとHostでexit 0になる局所否定を前提に、実Taskが起動する任意の子・孫をどう強制するかを具体的に示す。固定Fixture内で各Processへ再度`taskpolicy`を付ける方法はACの証拠にならない。Guestの長時間試験とEvidence項目追加は、安全境界方式の成立後に限定する。

## attempt-08回収後の方式判定（2026-09-26）

Workerは既存Guest Agent・Native Host・VM設定を読み取り調査し、現構成では任意のTask子孫へ継承されるMemory上限と超過時のTask停止を確認できないと報告した。対象Source／Fixtureの変更はない。VMの8 GiBはGuest全体の構成値であり、Task単位のMemory超過終了の証拠ではない。CPUとFDのFixture上限はProcessごとの継承値で、Task Tree全体の共有予算の証拠ではない。Execution TimeはHost TimeoutとProcess Group停止であり、Memory上限の代替ではない。

Memoryを`APPLIED`へ昇格させず、Resource OS境界は`UNAVAILABLE`／`RELEASE_BLOCKER`、通常Runnerは`DISABLED`を維持する。この方式のままGuest8 Taskを再実行しても任意の子・孫の受入条件を証明できないため、追加の実機試験を保留する。R10の製品接続と切り離し、R11にはTask専用VMのMemory強制方式と、未成立時にfail closedする最小Scopeを設計・局所検証する作業が残る。

## 次attemptの読取専用Feasibility（2026-09-26）

R10がRunner製品Sourceを変更中のため、次attemptはコード・Fixture・Guestを変更しない。現Task専用VMの`VZVirtualMachineConfiguration.memorySize`がHost物理Memoryの上限としてどこまで保証し、Guest swap／Diskを含めた任意Task子孫の超過時停止をどう観測できるかを既存Code・ローカルSDK・OS文書から一括確認する。ADR 0003のMemory受領条件を満たすなら、Task／Guest停止・共有解除・Host State解放を含む最小の実測計画と必要Write Scopeを示す。満たさないなら、条件ごとに不足を固定し、候補を成功扱いしない。実Guestの起動や管理者操作は行わない。

## attempt-09回収後の評価（2026-09-26）

WorkerはVMの`memorySize`がGuestに提示する物理Memoryの構成値であり、Guest swap上限と任意Task子孫の超過停止は現構成から証明できないと報告した。実Guestは起動していない。`taskpolicy`を既知Processへ直接適用したResultをTask VM全体のMemory適用と誤判定しない固定分類をFixture／対象Testへ追加し、対象8件が成功した。ただし今回は読み取り専用と指定していたため、4 Fixture／Test Pathの追加変更は別途差分確認対象とし、変更自体をMemory境界成立の証拠にしない。周辺32件中1件は読取専用Guest Bundle未設定の構成Gateで失敗し、Guest実測は0件。

MemoryのTask VM単位強制、swap処理、超過時Guest停止、認証済みResult、共有解除は未実装・未測定。`NOT_APPLIED`／`UNAVAILABLE`、全体`RELEASE_BLOCKER`、通常Runner`DISABLED`を保持する。Guest8件の再実行とR11受入は、具体的方式と最小の製品VM Host／Guest Scopeを決めて局所確認するまで行わない。

## 対象の訂正（2026-09-26）

利用者の指摘に従い、子Process一つずつへの制限継承の証明を受入条件から外す。確認対象はTask専用VMで実行するTask全体の資源制限である。既存の`taskpolicy`直接起動Probe、`memorySize`の構成値、同じGuest Probeの再実行は成立証拠を増やさないため反復しない。WorkerはまずCPU・Memory・File Descriptor・実行時間について、Task全体へ強制できる最小方式と製品VM Host／Guestの変更Scopeを一括で提示する。方式が具体化するまで実Guest試験を行わず、`IN_PROGRESS`、`UNAVAILABLE`／`RELEASE_BLOCKER`、通常Runner`DISABLED`を保持する。

## attempt-10回収後の判定（2026-09-26）

Workerは製品Source・Fixture・Guestを変更せず、現VM Host／Guest構成と4 Resourceを一括調査した。`cpuCount`は並列CPU容量、`memorySize`はGuest物理Memoryの構成値であり、CPU累積時間・Guest swapを含むMemory・Task全体のFile Descriptor超過停止の成立証拠ではない。Execution TimeにはHost期限とGuest停止経路があるが、GuestがResultを返さない場合の固定Result・停止・共有解除は未確認である。Guest側のResource SupervisorとHost停止連携は候補であり、強制・監視の正確性と回避耐性は未証明。変更も実Guest試験も行っていないため、各Resourceを`APPLIED`へ昇格しない。

次の製品実装には、CPUを並列容量と累積時間のどちらで受け入れるか、MemoryのGuest swap、FDのGuest全体上限とTask予算を決め、VM Host／GuestのWrite Scopeを明示する必要がある。既存Fixtureの再実行だけでR11を受け入れない。状態は`IN_PROGRESS`、通常Runnerは`DISABLED`、一般受領は`RELEASE_BLOCKER`を維持する。

## 次attemptの実装範囲（2026-09-26）

利用者はR11の対応継続を要求しているため、読み取り調査だけを繰り返さず、上記のVM Host／GuestへWrite Scopeを広げる。現要件の「PC資源の上限」を最小限に解釈し、CPUはTask専用VMに見せる同時実行容量、実行時間はHost期限でTask全体を止める条件として扱う。CPU累積時間の別予算は追加しない。MemoryはGuest物理Memoryの設定だけで成立とせずswapを含む超過を止める実方式を要する。FDはTask専用VMのGuest全体を上限対象とする。これらは実装・実測前には`APPLIED`ではない。

Workerは最初に既存Agent／HostのPolicy、Result、停止経路の最小差分を一括で決め、CPU・FD・実行時間を局所実装し、Memoryの強制方式が成立するなら同じScopeで実装する。Memory方式が対象macOSで成立しないと判明した場合は、失敗根拠と残る最小作業をReportへ示して`partial`とする。成功済みのGuest8 Taskや全体Testを繰り返さず、変更箇所の局所TestとBuildだけを実行する。Guest配置・実測はCoordinatorが差分と安全条件を確認してから行う。通常Runnerは`DISABLED`のままとする。

## attempt-11回収後の局所修正（2026-09-26）

WorkerはGuest AgentのMemory／FD監視、Host期限通知、認証済みResource Resultの分類を実装した。対象Typecheck、Swift Build、Shell構文、Guestなし8 Testは成功。実Guest測定は未実施で、CPU／Memory／FD／実行時間を`APPLIED`とはしない。Coordinatorの差分確認では、Memory／FDの監視関数が`over-limit` Phaseでしか超過判定しないため、baselineと超過で同一Policyが実際に働くことを確認できない。また製品Native HostがTask期限以降に到着した正常Resultを破棄する変更に、対応する局所Caseがない。次attemptはこの2点だけを修正・確認する。Guest全体Gateを先に走らせず、成功済み8 TestやBuildは影響範囲に応じた局所再実行に絞る。

attempt-12は両点を修正し、対象2 Test、Typecheck、Native Buildを通した。Guest上の実適用・停止・共有解除は未測定。Coordinatorは更新版AgentをSHA-256で固定して停止済みGuest複製を用意したが、既存の実機Testは4 Resource×baseline／over-limitの8 Taskを一括実行する。1 Resourceの失敗で他の成功Caseを再実行しないよう、次attemptはFixtureのTest入力で単一Resourceを選べる最小変更だけを行う。選択外は`NOT_MEASURED`のままとし、偽の総合成功を返さない。Guest Agent、製品Native Host、署名済み配布物は変更せず、固定済みAgent hashを維持する。

attempt-13は単一Resource選択と選択外`NOT_MEASURED`の局所Test 3件を通し、回収済み。実Guestでの測定はまだ0件なので、状態は`IN_PROGRESS`、通常Runnerは`DISABLED`を維持する。ReportのSHA不一致は比較対象が異なるため成立しない。Sourceの`guest-task-control-agent.swift`は`d660b64a…d4bee2b0f`、配置候補のコンパイル済みAgent Binaryは`4ca71f0a…adafa101`で、それぞれのファイルをCoordinatorが再照合した。次は承認済みの使い捨てGuest複製にこのBinaryを配置した後、未測定Resourceだけを1項目ずつ実機確認する。

## CPU単一Resourceの実Guest結果（2026-09-26）

停止済み使い捨てGuest複製の旧Agentを保持し、更新版Binary `4ca71f0a…adafa101`を配置後に再照合した。既存LaunchDaemon plistは変更せず、Disk ImageはUnmount／Eject済み。CPUだけのbaseline／over-limit実Guest Caseは1件成功・失敗0・Skip0で完走し、Guest終了と共有解除はともに`PASS`。ただしCPU判定は`setting=4`、`NOT_APPLIED`、`BASELINE_NOT_CONFIRMED`、理由`RESOURCE_OVER_LIMIT_COMPLETED`であり、CPU制限成立とは扱わない。他3 Resourceは`NOT_MEASURED`。通常Runnerは`DISABLED`、R11は`IN_PROGRESS`。

次attemptはCPU baseline Taskの固定分類を、秘密値やRaw Logを出さずに確認し、同じPolicyで正常完了できない原因を特定・最小修正する。CPU以外のGuest Caseや成功済み8 Taskは再実行しない。修正後にCPUだけを再測定し、成立を確認してから残りResourceを1項目ずつ測る。

attempt-14は新規差分なしで局所Testだけを繰り返したため、CPU実測の未成立は解消していない。CoordinatorがGuest Agentの起動経路を読取確認すると、`spawnTask`は`AWOP_C6_R11_POLICY_STATUS`を`sudo`の環境に追加するが、その引数の`/usr/bin/env -i`で環境を消してからTask scriptを起動している。Resource scriptの`require_applied_policy`に状態が届かずbaselineが失敗する、というコード上の原因を特定した。次attemptはGuest Agentの`env -i`後の固定環境引数へこの値を安全に渡す最小修正と、その局所Test／Swift Buildのみを行う。実Guest測定とVMへのBinary配置はCoordinatorが担当する。CPU Caseの再実行は修正済みBinary配置後に1回だけ行う。

## attempt-19回収後のCoordinator CPU Gate（2026-09-26）

Workerは`env -i`後へPolicy状態を渡す修正を実装し、局所Test、Typecheck、Swift Build、差分検査を通した。CoordinatorはSHA-256を確認した更新版Agentを承認済みの停止済みGuest複製へ配置した後、CPU単一Resource Gateを1回実行した。Gateは約64秒で終了し、`measurement=NOT_MEASURED`、CPU `TASK_RESULT_UNAUTHENTICATED`、Guest終了／共有解除`NOT_MEASURED`となった。CPUのbaseline・over-limit測定は成立しておらず、他Resourceは未実行である。通常Runnerは`DISABLED`、R11は`IN_PROGRESS`を維持する。

次attemptではこの失敗経路だけを調査する。既存の失敗Gateを再実行せず、Task Hostの許可済み固定Reason CodeとLifecycleを安全に可視化する局所診断を追加し、秘密値・Nonce・Request本文・絶対Path・Raw Logを出力しない。必要なら該当する最小実装修正と局所Testだけを行い、Typecheckと差分検査を通す。Coordinatorは失敗Reasonが判明し、修正済みであると確認できた場合だけCPU Gateを再度1回実行する。他Resource GateはCPUのbaseline／over-limitが認証済みで完了するまで実行しない。

## attempt-20回収後のCoordinator CPU Gate（2026-09-26）

Workerはbaseline／over-limitそれぞれのHost reasonとLifecycleを、allowlistを通してTest診断へ出す局所変更を追加した。対象1 Test、変更ファイルのTypeScript no-emit確認、差分検査は成功。最初のCoordinator実行はSandbox内で`VIRTUALIZATION_UNAVAILABLE`となり、Guest測定には進まなかった。Sandbox外でCPUだけのGateを実行し、`1 pass / 0 fail / 0 skip`、約172秒。baselineとover-limitはどちらも認証済みR9 Taskとして完了し、全Lifecycleが`PASS`。CPUはsetting `4`、`APPLIED`／`NONE`と確認した。Memory、File Descriptor、Execution Timeは未測定。他Resourceを未実行のため全体は`RELEASE_BLOCKER`、通常Runnerは`DISABLED`を維持する。

次はMemoryだけを同じ認証済みR9 Task経路で実測する。CPUを再実行せず、残るResourceも一度にまとめない。各Resourceの固定Evidenceと後片付けを確認してから次へ進む。

## Coordinator Memory Gate（2026-09-26）

CPU完了後にMemoryだけのGateを実行し、`1 pass / 0 fail / 0 skip`、約150秒。baseline／over-limitは認証済みR9 Taskとして完了し、全Lifecycleが`PASS`。Memoryはsetting `268435456`、`APPLIED`／`NONE`。CPU、File Descriptor、Execution TimeはこのGateでは実行せず、全体`RELEASE_BLOCKER`、通常Runner`DISABLED`を維持する。次はFile Descriptorだけを実測する。

## Coordinator File Descriptor Gate（2026-09-26）

File DescriptorだけのGateを実行し、`1 pass / 0 fail / 0 skip`、約217秒。baseline／over-limitは認証済みR9 Taskとして終了し、VM開始・Guest起動・Worktree mount・Task開始・停止・Guest終了・共有解除・Fixture cleanupはすべて`PASS`。setting `64`に対してover-limit Taskが完了したため、File Descriptorは`NOT_APPLIED / LIMIT_NOT_ENFORCED`。理由は`RESOURCE_LIMIT_NOT_ENFORCED`と`RESOURCE_OVER_LIMIT_COMPLETED`。CPUとMemoryはこのGateでは再実行せず、Execution Timeも未測定のまま。全体`RELEASE_BLOCKER`、通常Runner`DISABLED`を維持する。次はExecution Timeだけを実測する。

## Coordinator Execution Time Gate（2026-09-26）

Execution TimeだけのGateを実行し、`1 pass / 0 fail / 0 skip`、約78秒。Guest起動、Worktree mount、Task開始、Guest終了、共有解除、Fixture cleanupは`PASS`だったが、baseline Host reasonは`TASK_RESULT_MISSING`と`TASK_STOP_NOT_CONFIRMED`で、Lifecycleの`stop`は`NOT_MEASURED`。Execution Timeは`NOT_APPLIED / BASELINE_NOT_CONFIRMED`、reasonは`RESOURCE_TASK_VM_LIMIT_UNAVAILABLE`。超過Caseは認証されていないため、このGate結果で時間制限を適用済みとは扱わない。CPU／Memoryは実Guest Gateで`APPLIED`、FDは`NOT_APPLIED / LIMIT_NOT_ENFORCED`。全体`RELEASE_BLOCKER`、通常Runner`DISABLED`を維持し、Guest Gateを繰り返さず、FD適用とExecution Time Result／停止経路の原因を同じ局所修正Waveで確認する。

## attempt-20回収後の修正指示（履歴、2026-09-26）

Coordinator実測から次の2点だけを対象にする。File Descriptorはsetting `64`でもover-limit Taskが完了したため、Guest Agentのlimit設定から`sudo`／`env -i`後のTaskまで適用される経路を調べ、Task全体の同一Process内で上限が有効になる最小修正を行う。Execution Timeはbaseline TaskのResultがなくTask停止も未確認だが、Guest自体は終了・共有解除できているため、Host期限・Guest停止要求・Task Result返信のどこで欠落するかを局所的に特定する。数値を根拠なく延長せず、CPU／Memoryを再実行せず、WorkerはGuestを起動・変更しない。対象局所Test、Guest Agentを変えた場合だけSwift Build、必要なTypecheck、Shell構文と差分検査を行い、実Guest再測定の要否と安全な最小CaseをCoordinatorへ返す。通常Runnerは`DISABLED`を維持する。

## attempt-21回収後（2026-09-26）

WorkerはFile Descriptor選択Taskだけ、`sudo`後かつ`env -i`より前にsoft／hard `RLIMIT_NOFILE=64`を設定する固定起動Wrapperを追加した。`AWOP_C6_R11_POLICY_STATUS`も`env -i`後へ渡し、既存の認証済み超過Result分類を維持する。Execution Timeは数値を変えず、同じ2秒期限の起点をHostがRequest送信時から認証済み`task_started`受信時へ移し、既存6秒Result graceを維持した。対象3 Case、Guest Agent／R9 HostのLocal self-test、TypeScript typecheck、Shell構文と差分検査は成功。Guest Gateは未実施。

次は更新版Guest Agentを承認済み試験Guestへ反映し、File DescriptorとExecution Timeの選択Gateだけを実行する。CPU／Memoryは再実行しない。超過時の認証済みTask Result・Task stop・Guest exit・share release・fixture cleanupを確認し、未達は`NOT_APPLIED`のまま記録する。両Gateの受入が確認されるまで`RELEASE_BLOCKER`と通常Runner`DISABLED`を維持する。

## attempt-21後のCoordinator続行（2026-09-26）

CoordinatorはR11 integration testとそのfixture依存だけを一時出力先へTypeScript compileし、成功した。更新版Guest Agentのhost共有コピーはbuild出力とSHA-256が一致し、利用者は使い捨て`AWOP-C6-R9-Test`への配置と、FD／Execution Time Gateだけの実行を承認した。UTM画面は観察できたが、Guest入力は`noWindowsAvailable`で拒否され、Terminal appへの直接操作も利用できなかった。Guest内Agentの置換・起動および実Gateは未実施である。CPU／Memoryを再実行せず、Ticketは`IN_PROGRESS`、全体`RELEASE_BLOCKER`、通常Runner`DISABLED`を維持する。次はGuest内Agentを更新・停止した後、2つの選択Gateだけを実施する。

## attempt-21後のCoordinator実Guest Gate（2026-09-26）

使い捨てGuestへattempt-21 Agentを配置し、Guest内SHA-256が承認済み値と一致した後、通常shutdownで停止した。Agent実体を使ったFD Gateはbaseline／超過TaskのVM開始、Guest起動、Worktree mount、Task開始、停止、Guest終了、共有解除、Fixture cleanupがすべて`PASS`。ただしsetting `64`でも超過Taskが完了したため、FDは`NOT_APPLIED / LIMIT_NOT_ENFORCED`（`RESOURCE_LIMIT_NOT_ENFORCED`、`RESOURCE_OVER_LIMIT_COMPLETED`）。

Execution Time Gateはsetting `2`でbaselineが正常完了し、超過Taskは`TASK_TIMEOUT`で停止した。両Caseの同じLifecycleはすべて`PASS`で、Execution Timeは`APPLIED / NONE`。各Gateは個別に1回実行し、CPU／Memoryは再実行していない。R11はFD上限の不成立だけが残るため`IN_PROGRESS`、全体`RELEASE_BLOCKER`、通常Runner`DISABLED`を維持する。次のWorker ScopeはFD設定がTaskへ届かない原因の局所診断・最小修正・関連TestとBuildに限定する。Coordinatorが更新版Agentを再配置後、FD Gateだけを再測定する。

FD修正を同じTicketでWorker-1のattempt-22へDispatchした。Report回収後、実差分と局所Validationを確認してからCoordinatorが更新版Agentを使ったFD Gateを1回実施する。

## attempt-22回収後（2026-09-26）

WorkerはFD Resource Taskに限り、`/usr/bin/env -i`のallowlist生成後にsoft／hard limit `64`を設定してTaskを`exec`する起動順へ変更した。認証済みPolicy状態は引き続きResource Taskだけへ渡し、通常Taskの環境は増やしていない。関連2 Test、R9 Host no-Guest Case、Typecheck、Shell構文、差分検査は成功。Reportは`partial`で、実Guest検証は未実施。

Coordinatorの先行Execution Time Guest Gateでbaseline Result、超過時`TASK_TIMEOUT`、stop、Guest exit、share release、cleanupがすでに`PASS`となったため、Report内のbaseline-only追加診断依頼は不要として実施しない。この節の「次はFD Gate」「結果が変わらなければNOT_APPLIED」という文は、後段のCoordinator FD Gate実施前の履歴であり、現在の結果・作業指示ではない。

## attempt-22後のCoordinator FD実Guest Gate（2026-09-26）

attempt-22 Guest Agentをarm64でBuildし、使い捨てGuestに配置した後、Guest内SHA-256がBuild結果と一致することを確認した。Guestは通常shutdownし、停止済みDisk／AuxiliaryStorageから新しい使い捨てBundleを作成した。File Descriptorだけの選択Gateを1回実行し、`1 pass / 0 fail / 0 skip`、約121秒。baseline／over-limitの認証済みTaskはVM開始、Guest起動、Worktree mount、Task開始、stop、Guest終了、共有解除、Fixture cleanupがすべて`PASS`。FDはsetting `64`、`APPLIED / NONE`。このGateで選択しなかったResourceは`NOT_MEASURED`であり、CPU、Memory、Execution Timeの既存成功Evidenceは各Gateの記録を維持する。統合した分類はCPU `4 / APPLIED`、Memory `268435456 / APPLIED`、FD `64 / APPLIED`、Execution Time `2 / APPLIED`。Resource Gate受入条件は満たした。Task実行OS境界は引き続き`UNAVAILABLE`、Provider egressは未測定のため、全体は`RELEASE_BLOCKER`、通常Runnerは`DISABLED`とする。

CoordinatorはGuestなしのResource分類Testを1件だけ実行し、`1 pass / 0 fail / 0 skip`で確認した。Workerの局所Test、Typecheck、Guest Agent Build、Shell構文、差分検査、および対象TypeScriptの再Compileも成功している。CPU／Memory／Execution Time Gateは再実行していない。

## attempt-23回収後の差分レビュー（2026-09-26）

attempt-23は`resource-task-command.sh`にFD上限をTask workload自身が設定する関数を追加し、同じScriptを単独実行するno-Guest Testも追加した。これはGuest Agentの`spawnTask`が適用するFD上限を検証する経路を迂回し、超過Taskが自分で制限するため、R11の実Guest FD Evidenceに使わない。attempt-22実Guest Gateはこのattempt-23差分より前のWorkloadとGuest Agentを使い、setting `64`で`APPLIED`になった。Workerの追加差分はattempt-22時点へ戻し、Guest AgentのFD launch wrapperとattempt-22までのTestは保持する。修復後の実Guest Gateは再実行しない。

attempt-23はNative HostのExecution Time期限が`start`送信直後に開始し、認証済み`task_started`受信前のGuest起動時間を含む点も指摘した。attempt-21のReportに記録された「期限を`task_started`受信後に開始」と現在Sourceの挙動は一致しない。R11の既存実Guest Gateではbaseline正常Resultと超過Taskの`TASK_TIMEOUT`、stop、Guest終了、共有解除、cleanupが`PASS`している。今回の修正ScopeへNative Hostを追加せず、同Gateを繰り返さない。期限の起点は実Sourceに沿ってEvidenceへ記録する。

次のWorker attemptはattempt-23自身のFD workload/test差分だけを修正し、元のFD Gate経路を保つための局所確認を行う。Guest／全体Testを再実行しない。差分が戻り、既存の全ValidationとCoordinator Gate Evidenceの整合が確認できれば`completed`として報告し、不整合が残る場合だけ具体的な不足を報告する。

## attempt-30回収後の最終照合（2026-09-27）

attempt-28でFD workloadの自己制限と追加Host／Agent差分を戻し、attempt-29で`host_timeout`の`started`条件を実Guest成功時のSourceへ戻した。Native Host Swift Buildは成功。attempt-30ではHostに存在しない`--test-result-deadline`を呼ぶ無効なUnit Test Blockだけを除去し、対象Unit Fileは2件成功・失敗0、Typecheckと差分検査も成功。CoordinatorはFD上限をGuest Agentが設定しworkloadは設定しないこと、Hostの期限条件、無効なCLI参照が消えたことを実ファイルで確認した。実Guest Gateは成功済みの4 Resource Evidenceを維持し、再実行していない。
