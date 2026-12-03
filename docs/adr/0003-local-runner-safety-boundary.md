# ADR 0003: Local Runner安全境界の採用条件

- 状態: 条件付き採用。AWOP-05-01のSpikeは未証明境界を条件付き不成立として`DONE`にしたが、Production Runnerは安全停止条件を満たすまで`DISABLED`とする
- 日付: 2026-08-22
- 対象: AWOP-05-01-P1〜P5、AWOP-05-08、AWOP-05-10
- 対応要件: `requirements/05-local-runner.md` 8.7、`requirements/13-decisions.md` B-06、B-08
- 関連Evidence: `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P1`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P2`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P2-E2-supported-runtime-sandbox-recheck`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P2-E3-temporary-sandbox-host-feasibility`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P3`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P4`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P4-memory-enforcement-evidence`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P4-supported-runtime-rerun`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-R1-supported-runtime-evidence`、`implementation-tasks/summaries/tickets/13-decisions/AWOP-13-04`

## 背景

Local Runnerは、AI CLIとRepository由来Commandを開発者のmacOS上で実行する。
実行対象にはProjectで登録したRepository、Runner Ownerが許可したローカルRepository、Task専用Worktree、許可済み環境変数、許可済み外部宛先だけを渡す。

Process停止、File隔離、egress制御、Resource制限の一つが未確認のまま残ると、親Processだけが終了して子Processが残る、Worktree外へ到達する、許可外宛先へ接続する、Memory上限を越えるといった状態を成功と誤認する。
要件8.7は、必要な制限を適用できないRunnerのImplementation TaskとRepository由来Commandの受領を無効にすることを求めている。

P1〜P4のSpikeは、合成Fixtureと短時間の実macOS probeで成立範囲を切り分けた。
P1のProcess Group停止、P2のWorktree／Repository identity／環境変数allowlist、P3の接続前egress判定、P4のCPU／File Descriptor／実行時間／環境変数allowlistは確認できた。
P2のOS Credential store境界とP3の許可先実接続は確認できていない。P1／P3の対応runtimeはR1でRepository engineに適合するNode.js 24.18.0／npm 11.16.0、現行macOS、現User権限による再実行を確認した。P4のMemory enforcementも同runtimeで確認できたが、別macOS版、別権限行列、Production Capacityは未確認である。

## 決定

### 1. Runner受領は4領域の共通Gateで判定する

Runnerは、列挙した条件を満たした場合だけImplementation TaskとRepository由来Commandを受領できる。

1. Process Groupを作成し、leader、同一Groupのdescendant、detachして別Groupへ移った既知descendantを追跡できる。
2. 専用Worktreeのrealpath、Git common directory、Repository identity、基準Branchを検査できる。
3. AI ProviderとRepository由来Commandのegress policyを分離し、Repository policyをdefault denyで評価できる。
4. CPU、Memory、File Descriptor、実行時間の制限結果を`APPLIED`または`MEASURED`として取得できる。
5. Task processへ渡す環境変数をallowlistから再構成し、Credentialキーを含めない。
6. 必要なOS境界を対象macOS版と対応Node.js版で再現できる。

必須Checkに`UNAVAILABLE`、`RELEASE_BLOCKER`、未実施、形式不正が一つでもあればRunner判定は`DISABLED`とする。
Probeの結果が`PASS_WITH_BLOCKERS`でも、Production Runnerの受領を`ENABLED`へ変更しない。

`DISABLED`は実行開始を止める運用状態であり、未確認の境界を修正済みと扱わない。
Production Releaseは、該当Blockerの解除EvidenceとReviewがそろうまで停止する。

### 2. 採用候補はOS強制境界を前提にした構成とする

後続のProduction Runnerは、次の境界を一つの受領Gateへ接続する。

| 領域 | 採用候補 | 受領条件 |
| --- | --- | --- |
| Process停止 | `detached: true`の専用Process Group、Group単位の`SIGTERM`、猶予後の`SIGKILL`、既知descendantの残存検査 | Group消滅、既知descendant停止、signal権限を確認できること。親Processだけの終了は成功条件にしない |
| File隔離 | 専用Worktree、realpath後のPath allowlist、Git common directoryとRepository identityの検査、Task単位のcwd | Worktree外、symlink escape、path traversal、Repository差し替え、基準Branch不一致を拒否できること |
| Credential境界 | 明示した非Credential環境変数だけをchild processへ渡す。Keychain、Git credential helper、Git credential store、SSH agentは別のOS強制境界として扱う | 合成環境のallowlist確認に加え、承認済み実macOS隔離方式で各Credential境界への到達拒否を確認すること |
| egress | AI Provider channelとRepository Command channelを分離し、Repositoryはdefault deny、用途ごとのorigin allowlistを接続前に検査する | 許可外宛先、localhost、LAN、link-localを拒否し、許可先の実接続と拒否接続を対象環境で確認すること |
| Resource | CPU、Memory、File Descriptor、実行時間の起動前Probeとchild process制限、allowlist環境 | 必須Resourceを`APPLIED`または`MEASURED`で取得し、Memoryを含む未確認項目が残らないこと |

この構成は、信頼済みRepositoryを初期リリースの対象とする要件を前提にする。
未知の第三者Repositoryを安全に実行する機能は、別の要件、OS境界、容量計画、Reviewが成立するまで対象に含めない。

### 3. 非採用方式を固定する

| 方式 | 非採用理由 | 代わりに必要な条件 |
| --- | --- | --- |
| 親Processだけを`child.kill()`で停止する | 子、孫、detach daemonが残るため、停止完了を確認できない | Group単位のsignal、Group存在確認、既知descendantの残存検査 |
| Path allowlistだけでFileとCredential境界を成立させる | realpath検査はWorktree境界を扱えるが、macOS Credential storeへのOS拒否を証明しない | Worktree検査とOS Credential境界を別Checkとして通過させる |
| Proxy環境変数やDNS設定をegress制御の根拠にする | child processや環境の変更後もOS-levelの宛先制御を保証できない | 接続前policyとOS強制egressの両方を検証する |
| `sandbox-exec`のfeasibility probeをProduction APIへ昇格する | 対応macOS版、profile、署名、配布方式、許可先実接続が未確定である | B-06承認済み条件のもと、対象版のOS sandboxと配布物を別Testで確認する |
| `ulimit -v`または`launchctl`のprobe結果だけをMemory enforcementの証拠にする | 現macOSでは適用方式と超過停止を証明できない | 対象環境で`taskpolicy -m`など採用方式を適用したchild processと、基準Workload・超過時の終了を測定する。方式が使えない場合は`UNAVAILABLE`／`RELEASE_BLOCKER`へ倒す |
| Spikeの短い猶予値やResource値を本番基準へ流用する | 合成Fixtureの検証値であり、B-08またはCapacity Testの承認値ではない | 実測条件、安全余裕、承認記録、複数ユーザーの実機Test |

## 4領域のEvidence Coverage

EvidenceのPathはRepository相対Pathで記載する。
各再現Commandは合成Fixtureまたは専用Testを使い、実Credential、利用者データ、外部Serviceへ接続しない。

| 領域 | 確認できた範囲 | 再現条件とEvidence | 未確認範囲と判定 |
| --- | --- | --- | --- |
| P1 Process停止 | 専用Process Groupの起動、SIGTERM猶予、SIGKILL強制停止、同一Groupの子・孫Process停止、detach daemonの残存を`RELEASE_BLOCKER`として分類した | `npm run spike:awop-05-01-process-control`、`npm run test:spikes`。`scripts/spikes/awop-05-01-process-control/index.ts`、`tests/unit/awop-05-01-process-control.test.ts`、`tests/integration/awop-05-01-process-control/process-control.test.ts`、`docs/spikes/awop-05-01-process-control/README.md`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P1/20260822T122129Z-worker-2.md`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-R1-supported-runtime-evidence/20260823T001228Z-worker-3.md` | 現行macOS・現User権限でNode.js 24.18.0／npm 11.16.0による再実行を確認済み。対応する全macOS版、別Userまたは権限外Group、double-fork／launchd daemon、実AI CLI、実Repository Command、B-08の停止時間、Checkpointとの接続は未確認。未追跡descendant、`EPERM`、Group残存を成功扱いにしない |
| P2 File／Credential | 合成Git Repositoryのrealpath、専用Worktree、Git identity、Path allowlist、symlink／traversal／Repository差し替え拒否、child環境allowlistを確認した。Node.js 24.18.0／npm 11.16.0で再実行し、4つのSynthetic OS Credential境界はcandidate sandbox下でも拒否できず、ad-hoc Hostの静的entitlement確認後もHost起動とchild継承が成立しなかったため、実Credential storeを開かない方針を維持した | `npm run spike:awop-05-01-file-isolation`、`npm run test:spikes`。`scripts/spikes/awop-05-01-file-isolation/index.ts`、`tests/unit/awop-05-01-file-isolation.test.ts`、`tests/integration/awop-05-01-file-isolation/file-isolation.test.ts`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P2/20260822T141336Z-worker-1.md`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P2-os-credential-evidence/20260822T224254Z-worker-1.md`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P2-E2-supported-runtime-sandbox-recheck/20260823T004818Z-worker-1.md`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P2-E3-temporary-sandbox-host-feasibility/20260823T103537Z-worker-2.md` | Node.js 24系でもKeychain相当File、Git credential helper／store相当Fixture、Synthetic SSH Endpointの拒否、Trusted署名済みHostの起動、child sandbox継承を証明できず、Node.js 22系に限定されない現Hostのsandbox・署名・Endpoint制約が残る。macOSでは`RELEASE_BLOCKER`、macOS以外では`UNSUPPORTED`とする。実Credential storeを開かずにProduction境界を有効化しない |
| P3 egress | Provider／Repository channel分離、Repository default deny、origin完全一致、localhost／LAN／link-local／DNS名の接続前拒否、deny時にrequesterを呼ばないことを確認した | `npm run spike:awop-05-01-egress-control`、`npm run test:spikes`。`scripts/spikes/awop-05-01-egress-control/index.ts`、`tests/unit/awop-05-01-egress-control.test.ts`、`tests/integration/awop-05-01-egress-control/egress-control.test.ts`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P3/20260822T141245Z-worker-2.md`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-R1-supported-runtime-evidence/20260823T001228Z-worker-3.md` | IPv4／IPv6 loopbackの許可先bindはホスト実行Policyにより成立せず、許可先実接続を証明していない。Node.js 24.18.0／npm 11.16.0、現行macOS・現User権限によるcore判定の再実行は確認済み。実Provider、実Repository Command、実DNS、Network Gateway、OS-level packet filter、別macOS版、別権限は未確認。`PASS_WITH_BLOCKERS`をProduction成功へ変換しない |
| P4 Resource | CPU、Memory、File Descriptor、実行時間、環境変数allowlistを、Repository engineに適合するNode.js 24.18.0／npm 11.16.0、現行macOS、現User権限で`APPLIED`として確認した。Memoryは`taskpolicy -m`配下で基準Workload完了と超過Workloadの`SIGKILL`を確認した | `npm run spike:awop-05-01-resource-and-environment-limits`、`npm run test:spikes`。`scripts/spikes/awop-05-01-resource-and-environment-limits/index.ts`、`tests/unit/awop-05-01-resource-and-environment-limits.test.ts`、`tests/integration/awop-05-01-resource-and-environment-limits/resource-and-environment-limits.test.ts`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P4/20260822T153850Z-worker-1-attempt-02.md`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P4-memory-enforcement-evidence/20260822T224256Z-worker-3.md`、`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P4-supported-runtime-rerun/20260822T230625Z-worker-3.md` | 別macOS版、別権限、実Runner、長時間挙動、Production Capacityは未確認。P4の現行対応runtime・host Evidenceは受入済みだが、Production RunnerのGlobal GateはP2／P3、配布実機Evidence、Capacity、B-06承認後の実運用、B-08の未確認により`DISABLED`／`RELEASE_BLOCKER`とする |

P1〜P4のEvidenceにはmacOS 26.0.1での実機結果が含まれる。
P1、P3、P4初回の該当記録にはNode.js 22.12.0での実行が含まれるため、それらを対応版の証拠として扱わない。P1／P3はR1で、P4は対応runtime再実行Evidenceで、Node.js 24.18.0／npm 11.16.0による現行hostの検証を確認済みである。

## 安全停止とRelease blocker

### Runnerを`DISABLED`にする条件

Runnerは次のいずれかに該当した時点でTask受領を止める。

- 必須Probeが未実行、`UNAVAILABLE`、`RELEASE_BLOCKER`、未知のStatus、形式不正である。
- Process Groupを作成できない、signal権限がない、強制停止後もGroupまたは追跡済みdescendantが残る、未知のdescendantを追跡できない。
- Worktreeのrealpath、Git common directory、Repository identity、基準Branchのいずれかを確認できない。
- child environmentをallowlistから再構成できない、Credentialキーを検出した、OS Credential storeの拒否を検証できない。
- Repository egressのdefault deny、用途別allowlist、許可先の実接続を対象環境で確認できない。
- CPU、Memory、File Descriptor、実行時間の必須制限に未確認項目がある。
- 対応macOS版、対応Node.js版、必要な権限を識別できない。

`DISABLED`のRunnerは、Repository由来Command、AI CLI Task、受領後の新しいExecutionを開始しない。
停止中のExecutionは、停止完了、Checkpoint、Worktree、操作履歴の照合が終わるまで再開しない。

### Production Releaseを止める条件

次の項目は、P1〜P4の合成Evidenceだけでは解除できないRelease blockerである。

| Blocker | 未確認の内容 | 解除に必要なEvidence |
| --- | --- | --- |
| OS Credential境界 | Keychain、Git credential helper、Git credential store、SSH agentへのTask processからの拒否 | 承認済みの実macOS隔離環境で、Credential値を記録せずに各拒否結果を確認するTest |
| 許可先egress | IPv4／IPv6許可先の実接続、許可外宛先のOS-level遮断 | 対象macOS版で、ProviderとRepository channelを分離した許可／拒否接続Test |
| Memory enforcement | Repository engineに適合するNode.js 24.18.0／npm 11.16.0、現行macOS、現User権限で`taskpolicy -m`の短時間Probeは確認済みだが、別macOS版・別権限行列・Production Capacityは未確認 | 必要な対応OS／権限行列とCapacity条件を定義したうえで、同じ基準Workload・超過Workloadの適用結果と超過終了を再現するEvidence |
| 対応版と権限 | Node.js 24系、対応macOS版、別User／権限境界 | Support matrix、実機Test、`EPERM`時の安全停止結果 |
| B-06配布 | 配布形式、Code Signing、notarization、install／uninstall、LaunchAgent | B-06承認済み条件の記録と、対象版のclean install／uninstall Test |
| B-08時間値 | Heartbeat、OFFLINE、Lease失効、停止猶予の維持または変更 | 実測条件、観測結果、承認記録、複数UserのEnd-to-End Test |

## B-06配布承認と未承認事項

B-06 Revision 1は`APPROVED`である。正式な配布入口は`awop.app`と同一OriginのRunner設定・CLI利用手順ページとし、初期配布物はApple Silicon上のmacOS 26.x向けのDeveloper ID Application署名・Apple notarization成功確認済みRunner Host bundleと固定VersionのNode.js 24 runtimeを含むVersion付きZIPとする。ページには現行Version、対応環境、SHA-256 checksum、署名・notarization確認方法、Download Link、User scopeのinstall・手動更新・uninstall手順を掲載する。

Private Keyは運用担当のmacOS KeychainとOffline recovery copy以外へ保存せず、Repository、Control Server、配布物、Log、Audit、Summaryへ含めない。未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗のRunnerは公開または受領可能状態にしない。Installer、DMG／PKG、Homebrew、GitHub Releases、自動Update、差分Update、System-wide daemon、root実行は初期Release外とする。

B-06の承認は、署名証明書の取得・Import、Apple notarization送信、配布物Upload、実Keychain操作、LaunchAgent永続登録、実macOS試験、外部Service接続の実行許可を含まない。各操作は後続Ticketで対象、送信Data、副作用を確認し、別途明示承認を得てから行う。P1〜P4の合成Evidenceは、B-06の承認済み配布物に対する実機Evidenceの代替にしない。

B-08は`OPEN`のまま扱う。要件8.4に記載されたHeartbeat 10秒、OFFLINE 30秒、Lease更新不能60秒、停止開始後30秒という値を現行要件の初期値として参照する。
これらを実測済みの合否基準や最終決定値へ変更しない。

Decision管理簿ではB-08の`OPEN`、`最終決定値: 未承認`、`Decision Hash: -`を維持する。B-06のDecision Hashと最新承認履歴は管理簿の現行値と一致させる。
承認済みB-06の実装・試験は、`requirements/13-decisions.md`、影響Ticket、Test、Runbookへ反映し、署名・notarization・配布・install／uninstallのEvidenceを確認してからGateを再評価する。

## 後続Ticketへの引継ぎ

### AWOP-05-02 Runner CLIとPairing

Runner登録の成功は、Safety Gateの`ENABLED`を意味しない。
Pairing結果はRunner ID、Owner、Control ServerへBindingし、Task受領可否は安全境界Probeの結果で別に判定する。
CLIの登録要求へローカルRepository Path、AI CLI認証情報、Project内データを含めない。

Pairing失敗時のMessageはCredential値、Project存在、外部Resource情報を開示しない。
B-06承認済みの対応環境と配布入口を参照するが、Pairing処理へPrivate Key、配布物本文、Local Pathを渡さない。

### AWOP-05-07 Repository BindingとWorktree

Project AdminのRepository登録とRunner Ownerの実行許可を別々に確認する。
Task開始前にRepository identity、基準Branch、専用Worktree、realpath、Path allowlistを検査する。
Serverへ渡すPathはRepository相対Pathへ変換し、絶対PathをError、Artifact、通信Payloadへ含めない。
P2の実装は合成境界のEvidenceであり、OS Credential storeの受領条件を満たす証拠にはしない。

### AWOP-05-08 process group、egress、Resource制限

P1〜P4の採用候補をProduction Runnerへ接続する。
起動前ProbeのStatusを共通Gateへ渡し、未確認を`DISABLED`へ倒す。
Process Groupはleader、descendant、detach Groupを追跡し、Group残存、signal権限Error、追跡不能なdescendantを安全停止またはRelease blockerとして扱う。
Provider／Repository egressを分離し、Repository default deny、用途別allowlist、OS-level許可先接続を確認する。
CPU、Memory、File Descriptor、実行時間を個別に測定し、対応版・権限行列でMemoryが未確認のRunnerを開始しない。現行hostのP4 `taskpolicy -m`結果だけで全OS／権限のProduction方式や容量値を確定しない。

### AWOP-05-10 配布、署名、実macOS試験

B-06承認済みの配布形式、Code Signing、notarization、対応版、install／uninstall、LaunchAgentを実装・Runbookへ反映する。正式入口はRunner設定・CLI利用手順ページ、配布物はApple Silicon／macOS 26.x向けVersion付きZIP、固定VersionのNode.js 24 runtime同梱とする。実署名、notarization、Upload、実Keychain／LaunchAgent操作は別途明示承認が必要である。
B-08承認前に時間値を変更せず、実測結果と複数Userの切断、停止、再接続Testを記録する。
配布Testでは、Safety Gateが`DISABLED`になる環境を成功扱いにせず、利用者へ受領不可理由と解除条件を表示する。

### 再見積もり条件

次の条件が見つかった場合、Coordinatorは後続TicketのScopeと工数を見直す。

- 対応macOS版またはNode.js版ごとにProcess Group、OS sandbox、egress、Resourceの挙動が分かれる。
- OS sandboxのprofile、entitlement、Code Signing、notarizationを実装するためにHostまたは配布方式が増える。
- Memory enforcement、許可先egress、Credential拒否にprivileged helper、Network extension、専用実機環境が必要になる。また、対応Node.js版・macOS版・権限行列でProbe結果が変わる場合は再見積もりする。
- detach daemonや権限外Processを追跡するため、Runner Supervisor、監視、cleanup、失敗時のWorktree保全を追加する。
- B-08の実測値が要件8.4の初期値から変わり、Checkpoint、Cancel、Lease、再接続の状態機械へ影響する。
- B-06の承認によりinstall／uninstall、LaunchAgent、Credential lifecycleの実装・運用手順が変わる。

再見積もり中は既存の採用候補をProduction方式へ昇格させず、該当Runnerを`DISABLED`に保つ。

## Coordinator承認済み決定（2026-09-01）

人間承認により、現在のMacではOS隔離方式を採用しない。OS境界を適用できないRunnerは、Implementation TaskとRepository由来Commandの受領を無効化し、`DISABLED`のままにする。

Developer ID署名とnotarizationはRelease／配布時のGateであり、通常の開発やAWOP-05-08-C1の実装着手条件にはしない。実証可能なmacOS隔離方式またはHostが別途用意され、Worktree外のFile、合成したCredential、子・孫Processの継承を含む拒否Evidenceを確認できた時点で、採用可否を再評価する。

## Coordinator承認済み再評価（2026-09-25）：Task専用macOS VMの検証

利用者は[AWOP-05-11-C6-R8](../../implementation-tasks/05-local-runner/tickets/AWOP-05-11-C6-R8-virtual-machine-boundary-feasibility.md)の実機結果を確認し、Task専用macOS VM方式で[AWOP-05-11](../../implementation-tasks/05-local-runner/tickets/AWOP-05-11-production-task-transport.md)の残るGateを検証する方針を了承した。AWOP-05-11は[AWOP-12-05](../../implementation-tasks/12-acceptance-scenarios/tickets/AWOP-12-05-runner-faults.md)の実機試験に必要なRunner接続を整える前提である。VMの一般提供方式としての最終採用、RunnerのTask受領有効化、Releaseはこの段階で確定しない。

試験用Guestに合成Worktree一つを共有しNetwork Deviceを置かない固定Taskでは、Task・子・孫のWorktree外Host Repositoryと合成Credential読取拒否、Host LAN／外部宛先遮断、停止、Guest終了、共有解除、cleanupを実測した。Host loopbackは個別宛先として`NOT_MEASURED`、`/dev/console` Marker経路は`RELEASE_BLOCKER`。CPU／Memoryは構成値のみで、File Descriptor、実行時間、許可先AI Provider通信、Host中断後のcleanup、System Credential store、対応OS／権限行列は未証明である。

AWOP-05-11の受入には、試験用Runnerで実Task開始、Heartbeat、正常Resultと拒否系を安全に確認する方法が必要である。必要なVM Host Capabilityの接続範囲はこのGateから決め、AWOP-12-05の障害試験本体や汎用VM運用を前提として追加しない。未証明Gateを`AVAILABLE`や`ENABLED`へ昇格しない。一般提供のProduction採用を判断する場合は、Process／File／Credential／egress／Resourceの各GateとProviderの独立経路を対象環境で別途確認する。Production Runnerは`DISABLED`、Releaseは`RELEASE_BLOCKER`を維持する。

## 受入判定

P1〜P4の結果は、合成Fixtureによる安全境界の成立範囲を示す。
P1のProcess Group停止、P2のWorktree／Repository identity、P3の接続前default deny、P4の一部Resource制限は後続実装の入力として採用する。

OS Credential境界、許可先egress実接続、別OS／権限行列、Production Capacity、B-06の配布実機Evidence、B-08は未確認である。P1／P3の対応runtimeはNode.js 24.18.0／npm 11.16.0、現行macOS、現User権限で成立範囲を確認した。P4 Memory enforcementも同runtimeで成立範囲を確認し、正式P4を受入済みとした。
P2のOS Credential境界とP3の許可先egress実接続は、現環境で証明できない不成立判定、安全停止、`RELEASE_BLOCKER`として記録した。この条件付き不成立を含むP1〜P5のSpike結果を受入し、AWOP-05-01とP2のSpike状態は`DONE`とする。ただし、これはCredential隔離または許可先egressの証明済みを意味しない。
Production Runnerの受領・Releaseは、未確認境界、配布実機Evidence、Capacity、B-08が残るため`DISABLED`／`RELEASE_BLOCKER`とする。P2の対象実機でのOS Credential拒否EvidenceはB-06承認済みのAWOP-05-10へ、P3の許可先egress実接続EvidenceはAWOP-05-08へ引き継ぐ。
P5のADRはこの判断を固定し、後続Ticketが解除Evidenceを受け取るまで安全側の判定を維持する。

このADRは、未確認のOS境界や未承認の配布・時間値を採用済みの仕様へ変換しない。

## 2026-09-02 設計追補：Data Protection Keychain

開発中のため既存Login Keychain itemのMigration、Dual-read／write、後方互換は不要という明示承認を受けた。AWOP-05-03-D1-R6で、Runner Device Credentialの保存方式をData Protection Keychainへ切り替える方向を採用する。App Sandbox、同一macOSユーザー、User scope、iCloud同期なし、Exportなし、他ユーザー・System-wide daemon・root禁止、Credential非開示の境界は維持する。

これは方式の方向とD1-R6のadapter設計を承認した記録であり、署名済みTarget、Entitlement、Provisioning Profile、Access identity、実macOS CRUD／Cleanupの成立Evidenceではない。Concreteな署名境界と実機EvidenceはAWOP-05-10およびD3で確定し、未確認または`UNAVAILABLE`の間はProduction Runnerを`DISABLED`／`RELEASE_BLOCKER`のまま維持する。
