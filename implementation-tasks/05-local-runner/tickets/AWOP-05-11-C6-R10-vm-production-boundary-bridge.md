# AWOP-05-11-C6-R10: VM Task境界のRunner接続

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.3、8.4、8.7
- 対応AC：AC-07、AC-08、AC-21
- 依存：AWOP-05-11-C6-R9 `DONE`、AWOP-05-11-C2／C5／C6-R5の固定成果
- Environment Profile：`none`。実Guestへの変更と実機GateはCoordinatorが行う

## 目的

R9で実測した認証済みVM Task制御・結果経路を、Runnerの既存Task ingressと停止Lifecycleへ接続する。試験用の合成Taskで実行経路を確認し、未証明の安全条件を満たすまでは通常のinstalled serviceを`DISABLED`に保つ。

## Write Scope

- `task-execution-contract.ts`（現Session WorktreeのRoot配置。VMの開始・結果・停止契約に必要な最小変更）
- `task-execution-process.ts`（同上）
- `task-execution-lifecycle.ts`（同上）
- `task-execution-input.ts`（検証済みBinding IDをTask準備へ通す場合だけ）
- `task-execution-gate-preparation.ts`（検証済みBinding IDをOS境界Contextへ通す場合だけ）
- `task-worktree-lifecycle.ts`（既存Binding IDの安全な投影に修正が必要な場合だけ）
- `runner-task-ingress.ts`（保持対象を安全なResultへ投影する場合だけ）
- `vm-task-os-boundary.ts`（現Session WorktreeのRootへ新規。Host所有のVM境界Adapter）
- `installation-composition.ts`（現Session WorktreeのRoot配置。試験専用注入と通常のfail closed境界だけ）
- `native/vm-task-host.swift`（必要な場合のみ。R9 Fixtureの実測済み制御・結果境界を製品向けに分離する）
- `package.json`（Native Hostの対象Build登録が必要な場合だけ）
- `packaging/release.ts`（対象配布BuildへNative Hostを含める場合だけ）
- `tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts`
- `tests/integration/awop-05-11-c6-r10-vm-task-boundary.test.ts`
- `tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts`（Native Host契約の局所Testが必要な場合だけ）

R9 Fixtureは読み取り専用とし、C6 Test、Control Plane、Protocol、Schema、署名済み配布物を変更しない。既存`ProcessGroupChild`／Resource停止契約ではVM Guestの停止確認を正しく表現できない場合、偽の成功Adapterを作らず、必要な最小契約差分と影響先を`partial` Reportで示す。Scope追加はCoordinator確認後に行う。

## 対象

- [x] 既存Task ingressから渡るCommandと引数をshell結合せずHost専用経路からGuestへ渡し、R9の一回限りの実行識別子と認証済みResultを照合する
- [x] Task正常終了、非0、起動拒否、Timeout、Cancel、中断時にGuest停止・共有解除・保全を既存Lifecycleへ接続し、停止不明を成功にしない
- [x] 実Worktreeの所有・Repository Bindingと共有対象を照合し、HostのCredentialやWorktree外FileをGuestへ共有しない
- [x] 通信既定拒否の合成Repository Commandだけを試験専用VM設定で接続する。Resourceと対象macOS／権限Gateが成立するまで通常installed serviceは`DISABLED`、Provider egress未測定のAI_CLIは引き続き`DISABLED`にする

## 対象外

- Provider通信許可、一般提供へのTask受領有効化、C6の実DB／TLS Gate、AWOP-12-05のNetwork障害試験
- 外部Service、本番Repository／Credential、Guest管理者権限操作、既存VMの変更

## 受け入れ条件

- [x] 合成Taskの試験用注入経路だけで、既存Task ingressの開始・Result・CancelがR9の認証済みVM経路へ到達し、結果偽造を受理しない
- [x] Guest／Host helperの停止・共有解除が確認できない場合は`RELEASE_BLOCKER`と保持対象を返し、Task完了にしない
- [x] 通常installed serviceと未対応OS／権限ではTask開始前にfail closedとなり、`AVAILABLE`を推測で設定しない
- [x] 局所Test、Typecheck、Native Build、対象配布Build、`git diff --check`が成功し、秘密値・Raw Log・ローカル絶対PathをEvidenceへ含めない

## 検証

- [x] 開始／正常・非0結果／偽造／Timeout／Cancel／停止不明の対象Test
- [x] Coordinatorが停止済み使い捨てGuestで新しい接続経路だけを実測し、R8／R9の成功済み全体Probeを反復しない
- [x] 通常installed serviceの`DISABLED`否定Test、Typecheck、Native／対象配布Build、`git diff --check`

## READY Gate（2026-09-25）

R9の試験用GuestではTask・子・孫による制御／結果偽造拒否、認証済みResult、正常・非0・Timeout・Cancel・起動拒否と停止・共有解除を対象実測した。R9自体は製品Sourceを変更していない。製品接続はこのTicketのScopeで開始できるが、Resource、Provider egress、対応OS／権限の未測定をProductionの`AVAILABLE`へ昇格しない。Runner専用SourceとR9 Fixtureの読取に限り、C6／R4のControl Plane ScopeやR11のFixture Scopeと重ならない。

## Coordinator Scope訂正（attempt-01回収後）

Workerの`blocked` Reportは、TicketのSource Pathを通常Checkoutの`src/`配置で書いた一方、割当済みSession Worktreeは旧Root配置であることを示した。製品欠陥や外部前提ではなくCoordinatorのScope指定ミスで、変更Pathは0件。割当Worktreeで既存4 FileがRootにあることを確認し、上記Write ScopeをRoot配置へ訂正した。Ticketは`IN_PROGRESS`のまま同じWorkerへretryし、実装前に現Branch・既存差分の所有を再確認させる。将来の`main`統合時は`src/`配置へ対応づけるが、このattemptでMainや通常Checkoutを書き換えない。

C6の必須実Taskは通信既定拒否の合成Repository Commandである。AI Provider許可通信や全対応OS行列をR10完了の前提にせず、対象試験ホストとTask種別のGateを扱う。通常installed serviceとAI_CLIの未証明能力は有効化しない。

## attempt-02回収後の継続（2026-09-25）

WorkerはRunner Lifecycleと試験専用の模擬VM Host seamを追加し、対象Typecheck、4 Test、既存Native Build、差分検査を通した。模擬ChildはR9の実Guestを起動せず、実測Evidenceではない。製品向けNative Host、検証済みRepositoryRunnerBinding IDと共有Worktreeの照合、停止不明時の保持対象をIngress Resultへ返す経路は未完了で、Ticketは`IN_PROGRESS`のままとする。上記の必要最小Scopeを追加した。次attemptは実HostとBinding／Resultの接続に必要なPathを先に一括調査し、既存の未Commit差分を保持して対象Testと配布Buildを局所検証する。実Guestの操作と最終実機GateはCoordinatorが担当し、測定前に通常installed serviceを有効化しない。

## attempt-03回収後の実Guest Gate結果（2026-09-26）

WorkerのGuestなし局所Test、Typecheck、Native／配布Buildは成功した。Coordinatorは停止済みの既存試験用Guestを選び、R10の実Guestフラグ付きIntegration Caseを1回実行した。Caseは約4.4秒で`0 pass / 1 fail / 0 skip`。合成TaskのResultは期待する`COMPLETED`ではなく`RELEASE_BLOCKER`、`stop.reason=group-observation-failed`、`reason=process-group-stop-failed`、保持対象は`GUEST_VM`／`HOST_CONTROL_STATE`／`TASK_WORKTREE_SHARE`だった。試験後にGuestディスクのOpen Handleはなく、実Guestでの成功・停止・共有解除は未証明である。Ticketは`IN_PROGRESS`のまま。

次attemptは同じ実Guest Caseの反復前に、Native Hostの起動／終了、認証済みResultの読取・照合、Host StateのRelease、LifecycleのProcess Group観測を一括で追い、どの境界で失敗したかを分類する。必要なら対象Testに秘密値やRaw Logを出さない固定診断を追加する。成功条件を緩めたり、未確認の保持対象を消したりしない。Guestの再操作はCoordinatorが、原因修正後の局所検証に限って行う。

## attempt-04回収後の確認（2026-09-26）

WorkerはProcess Group終了後のVM Result未確認を`group-observation-failed`と誤表示していたLifecycle分類を修正し、Native Hostの許可リスト方式の固定フェーズ診断を試験専用経路へ追加した。Guestなしの対象5 Test、Typecheck、Native／Runner Build、配布Bundle／Verify、差分検査は成功した。通常installed serviceは引き続き`DISABLED`。実GuestはWorkerが起動していないため、前回の`RELEASE_BLOCKER`の原因はまだ未確定である。CoordinatorはR11の実Guest Case終了後、同じ停止済み試験用GuestでR10の対象Caseだけを1回実行し、固定HostフェーズとResult・Guest停止・共有解除・Host State解放を確認する。

## attempt-04回収後の実Guest診断（2026-09-26）

Coordinatorが停止済みの既存試験用Guestで対象Caseを1回実行したところ、約4秒で`0 pass / 1 fail / 0 skip`。Resultは`RELEASE_BLOCKER`、固定Hostフェーズは`REQUEST_REJECTED`→`HOST_STATE_RETAINED`のみで、Guest起動前のNative Host要求検証で拒否された。試験後のGuestディスクOpen Handleはない。前回の`group-observation-failed`表示が残るため、LifecycleのTimeout／停止経路も要求拒否時の分類と合わせて確認する。

保持された試験用Host制御状態の最新Requestを秘密値・Pathを出さずに調べた範囲では、Request JSON、制御Directory／File権限、対象Worktree／Marker／Commandの存在と所有者、固定Fixture ID、Schema Version、引数数、Timeout値は想定範囲だった。拒否Guardのどの条件かは未確定。次attemptはGuestを再起動する前に、`decodeRequest`のFile／Schema／Identity／Worktree各Guardを局所Testで切り分け、TS生成RequestとSwift受理条件を同じFixtureで照合して最小修正する。失敗を成功扱いにしたり、保持対象を消したりしない。

## attempt-05向けCoordinator局所再現（2026-09-26）

Coordinatorが保持済みの合成Requestを現在のNative Hostに渡し、存在しないGuest Bundleを指定してGuest起動前だけを局所実行した。Native Hostは`REQUEST_REJECTED`で終了した。Swiftの`URL(fileURLWithPath: ..., isDirectory: true).standardizedFileURL`はmacOS上で`/private/var/...`を`/var/...`へ、`/private/tmp`を`/tmp`へ正規化する。一方、TS側の`realpathSync(tmpdir())`は`/private/var/...`を返す。現在のSwift `isCanonicalPath`は正規化後の文字列を元Pathと直接比較するため、実在し権限が正しい制御Directoryを拒否する。WorkerはOSの同一File実体を保つ検査へ局所的に修正し、Symlink迂回を受理しない否定Caseも確認する。Guest全体Caseはこの局所受理後にだけCoordinatorが再実行する。

## attempt-05回収後の実Guest結果（2026-09-26）

WorkerはPOSIX `realpath`でSwiftとRunnerのPath表記を合わせ、Runner生成Requestが`REQUEST_VALIDATED`へ進むGuestなしNative Testと拒否Guard別の否定Testを追加した。対象6 Test、Typecheck、Runner／Native／配布Build・Verify、差分検査は成功。Coordinatorの対象Caseは通常Sandboxでは`VIRTUALIZATION_UNSUPPORTED`でGuest起動前に停止したため、その結果を製品失敗として扱わず、許可済み試験用Guestで権限付き実行を1回行った。

権限付きCaseは約21秒、`0 pass / 1 fail / 0 skip`。固定Phaseは`REQUEST_VALIDATED`→`GUEST_BUNDLE_VALIDATED`→`WORKTREE_VALIDATED`→`RESTORE_IMAGE_LOADED`→`VM_CONFIGURATION_VALIDATED`→`VM_STARTED`→`GUEST_AGENT_UNAVAILABLE`→`GUEST_STOP_UNCONFIRMED`→`WORKTREE_SHARE_RELEASE_CONFIRMED`→`HOST_RESULT_UNAVAILABLE`→`HOST_STATE_RETAINED`。Resultは`RELEASE_BLOCKER`で、認証済みGuest ResultとGuest停止確認は未取得。終了後、Guest DiskにOpen Handleはない。通常Runnerは`DISABLED`のまま。

保持済みの合成Requestは`timeoutSeconds=1`で、現Runner LifecycleはVM Host子Processの開始直後から`executionTimeoutMs`を計時する。R9 Agent接続にはVM起動が必要で、今回の`GUEST_AGENT_UNAVAILABLE`はTask TimeoutがGuest起動／認証前に発火したことが強い原因候補。次attemptはR9の成功経路とR10の計時開始・取消・Guest停止を一括で比較し、試験専用CaseにGuest起動を許す設定値とTask実行時間の区別を局所Testで確認する。任意の長時間Timeoutを製品既定値へ入れず、短Timeoutのfail closed、Guest停止不明の保持を維持する。局所原因確認前に同じGuest Caseを再実行しない。

補足：`resource-limit-policy.ts`の現Probe値は`executionTimeoutMs`既定150 ms・許容最大1,000 msであり、VM Bootを含む期限へ大きな試験値を渡すだけでは成立しない。Task実行時間とGuest起動／認証の期限を別境界として扱う必要があるかを確認し、現在の`ProcessGroupChild`契約に無理な成功Signalを挿入しない。契約追加が必要なら既存Write Scope内で影響先を先に一括提示する。

## attempt-06回収後の実Guest結果（2026-09-26）

Workerは認証済みGuestの`task_started`からTask実行Timeoutを開始し、VM起動期限を分離した。Guestなしの対象7 Test、Typecheck、Native／配布Build・Verify、差分検査は成功。Coordinatorは停止済みの試験用GuestでR10対象Caseを実行した。最初の実行は誤ってUTMの`.utm`をGuest Bundleに指定し、`REQUEST_VALIDATED`→`GUEST_BUNDLE_REJECTED`で終了した。これはCoordinatorの入力ミスであり製品失敗のEvidenceに含めない。

固定形式の正しいGuest Bundleを指定した対象Caseは約37秒、`0 pass / 1 fail / 0 skip`。固定Phaseは`REQUEST_VALIDATED`→`GUEST_BUNDLE_VALIDATED`→`WORKTREE_VALIDATED`→`RESTORE_IMAGE_LOADED`→`VM_CONFIGURATION_VALIDATED`→`VM_STARTED`→`GUEST_AGENT_AUTHENTICATED`→`GUEST_TASK_STARTED`→`GUEST_TASK_RESULT_AUTHENTICATED`→`GUEST_STOP_CONFIRMED`→`WORKTREE_SHARE_RELEASE_CONFIRMED`→`HOST_RESULT_WRITTEN`→`HOST_STATE_RETAINED`。Runner Resultは`RELEASE_BLOCKER`、`timedOut=true`、`stop.reason=group-observation-failed`、保持対象は`GUEST_VM`／`HOST_CONTROL_STATE`／`TASK_WORKTREE_SHARE`だった。終了後、Guest DiskのOpen Handleはない。認証済みResultを受け取った後の停止・共有解除Phaseは確認できたが、Runnerが正常Resultを受け入れたとは判定しない。

現Lifecycleは`GUEST_TASK_STARTED`後、Native HostのProcess終了までの間を1秒のTask Timeoutとして計時する。Guest Task Resultが認証された後のGuest停止、共有解除、Host Result書込みも同じ時間枠に入っている可能性が高い。次attemptはGuest Task Result認証の時刻とTimeout発火順、Host Result永続化、停止要求の競合を局所的に一括確認し、Task実行期限とVM片付け期限を分ける。Guestの実Task自体が1秒を超えた可能性も除外せず、期限値を根拠なく引き上げない。Result認証前のTask Timeout、Cancel、Guest停止不明のfail-closedと通常Runnerの`DISABLED`を維持する。原因修正・対象局所Test後にだけCoordinatorが同じ実Guest Caseを再実行する。

## CoordinatorのTest前提訂正（2026-09-26）

R10 Integrationの実Guest Caseは`normal`を`COMPLETED`と期待し、共有する合成`task-command-r9.sh`は`exit 0`だけである。R9の別Fixtureの`normal`は子・孫Probeを含むため、これをR10の実Commandと混同しない。R10の1,000 msはP4由来のProbe Policyを使ったTest内の値であり、利用者要件でも本Ticketの正常完了条件でもない。現在の作業は、合成Taskの開始、認証済み`exit 0` ResultのRunner受理、Guest停止・共有解除・Host State解放が一連の経路で成立することに限定する。この経路を妨げるTest設定やLifecycleの不整合だけを最小修正し、新しいTimeout CaseやResource Probeを追加しない。製品一般Taskの既定値を推測で変えない。

## Coordinator検証範囲監査（2026-09-26）

retryごとにR10全Case、Native／配布Build、実Guestを一式再実行しない。変更した条件のGuestなし局所Testと必要なTypecheckを先に実施し、その差分がNative Hostまたは配布物へ及ぶ場合だけ該当Build／Verifyを行う。実Guestは正常Taskの開始→認証済みResult→Guest・共有・Host State解放という対象Caseを、局所原因修正後にCoordinatorが1回実行する。R8／R9の受入済み境界ProbeとR11のResource Probeは繰り返さない。最終Snapshotで既存の偽造拒否・安全停止の対象Testを確認し、未変更で成功済みの全体検証は同Snapshotで重ねない。

## attempt-07回収後の受入判断（2026-09-26）

WorkerはGuestの認証済みTask ResultでTask実行Timerを止め、Host片付け待ちを別の有界期間へ分けた。Guestなしの対象Integration 1件、Unit 7件、Typecheck、Native／配布Build・Verify、差分検査は成功。実Guestは実行していない。新しいCleanup期限と局所否定Caseは、Result認証後の停止不明を成功扱いしないための変更として確認する。

しかし実Guestの正常Caseは、同じIntegration Test内の局所Timeout Fixtureから`executionTimeoutMs=1,000`を共有し、Guest Requestも1秒のままである。これは本Ticketの正常Task／Result経路の合否条件ではない。今回の局所成功だけでは実Guestの正常Resultを受け入れられない。次attemptは製品一般Taskの既定値を推測で変えず、試験専用の正常Caseが局所Timeout Fixtureの1秒設定を共有しない最小の入力・契約修正を先に提示する。新しいResource ProbeやTimeout Caseは追加しない。Coordinatorはこの入力が局所確認されるまで、長い実Guest Caseを再実行しない。

## attempt-08回収後の実Guest受入（2026-09-26）

Workerは試験専用VM経路に最大30秒のTask期限入力を設け、正常Caseを1秒のTimeout Fixtureから分離した。製品一般Taskの既定値と通常installed serviceの`DISABLED`は変更していない。Workerの局所Integration 1件、Unit 6件、Typecheck、差分検査は成功した。

Coordinatorは変更後のTestをCompileし、停止済み使い捨てGuestでR10対象Integration 1件を1回実行した。結果は`1 pass / 0 fail / 0 skip`、約45秒。認証済みResultをRunnerが`COMPLETED`、exit code 0として受理した。`COMPLETED`へ到達する経路ではGuest停止・Worktree共有解除・Host制御状態解放の確認が必須であり、実行後のGuestディスクにOpen Handleはなかった。最終SnapshotのRunner／Native Build、unsigned配布Build／Verify、差分検査も成功した。既存の偽造拒否・停止不明の局所CaseはWorkerが同Snapshotで確認済みのため反復しない。

R10の試験専用VM接続は受入可能。これは通常installed serviceの一般Task受領有効化、Provider通信、R11のResource境界、C6の実DB／TLS Gateを証明しない。それぞれのTicket状態は別に判断する。

attempt-08のWorker Reportは実Guest未実行の時点で`partial`だったため、Toolingは`_accept`を許可しなかった。次のWorker attemptはこのCoordinator実測と最終Buildの記録、対象差分、ACを読み取り確認し、未達がなければ`completed`でReportする。製品Codeの再編集、実Guest・全体Test・Buildの再実行は不要。未達を発見した場合だけ、具体的な条件と根拠を`partial`で報告する。
