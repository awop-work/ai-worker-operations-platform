# AWOP-05-11-C6-R11: VM Task Resource実適用の実機Evidence

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：4人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.7、[ADR 0003](../../../docs/adr/0003-local-runner-safety-boundary.md)
- 対応AC：AC-08、AC-21
- 依存：AWOP-05-11-C6-R9 `DONE`
- Environment Profile：`none`。実Guestへの変更と実機GateはCoordinatorが行う

## 目的

R9で`CONFIGURED_ONLY`／`NOT_MEASURED`だったCPU、Memory、File Descriptorを、同じ合成Task・子・孫で実適用と超過時の結果まで測る。Task実行時間の期限とGuest停止を合わせて判定し、製品Runnerへ渡せる適用条件と不足を固定する。

## Write Scope

- `tests/fixtures/awop-05-11-c6-vm-task-boundary/`のResource Probeに必要なFileだけ
- `tests/integration/awop-05-11-c6-vm-task-boundary.test.ts`の対象Caseだけ

製品Runner Source、R10のSource／Test、C6 Test、Control Plane、Protocol、署名済み配布物を変更しない。Host／Guestの既存安全境界を緩めない。試験用Guestの変更が必要なら、Coordinatorが対象と権限を確認する前にWorkerは実機操作しない。

## 対象

- [ ] CPU、Memory、File Descriptor、実行時間を個別に設定値・実適用・超過時終了として分類する
- [ ] Task・子・孫が制限を迂回できないことと、超過後のGuest停止・共有解除を固定分類で確認する
- [ ] 今回の試験対象macOS／Guest権限と、未適用・未測定時の`UNAVAILABLE`／`RELEASE_BLOCKER`条件を記録する。一般提供用の全OS行列は本Ticketへ含めない

## 対象外

- Provider通信、製品RunnerへのCapability注入、容量値の本番確定、外部Service／Credential
- R8／R9の成功済みFile／Credential／通信全体Probeの再実行

## 受け入れ条件

- [ ] 各Resourceを`APPLIED`、`NOT_APPLIED`、`NOT_MEASURED`へ根拠付きで区別し、構成値だけで`APPLIED`としない
- [ ] 合成Task・子・孫の超過時に拒否／停止とGuest終了・共有解除を確認し、不明なら`RELEASE_BLOCKER`とする
- [ ] Provider egressおよび未検証のOS／権限を成功へ昇格せず、Runnerの`DISABLED`を維持する
- [ ] 対象のGuestなしTest、Typecheck、Swift Build、Shell構文、`git diff --check`が成功する

## 検証

- [ ] Resource分類と失敗境界の局所Test
- [ ] Coordinatorが停止済み使い捨てGuestでResource別の実機Caseだけを実行し、pass／fail／skipと適用・片付け結果を記録する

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
