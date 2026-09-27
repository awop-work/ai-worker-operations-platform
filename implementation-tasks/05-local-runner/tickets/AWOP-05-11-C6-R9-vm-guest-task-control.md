# AWOP-05-11-C6-R9: 試験用VMのTask制御・結果境界

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-08、AC-21、20.1共通安全確認
- 依存：AWOP-05-11-C6-R8 `DONE`、AWOP-05-11-C6-R7の単一Container方式否定、C6 attempt-36の`os-boundary-unavailable`
- Environment Profile：`none`。試験用Guestの変更と実機ProbeはCoordinatorが別途確認して行う

## 目的

R8の固定Script実行から先へ進み、試験用macOS VM内の合成Repository CommandをHostが指定・停止し、Task自身が偽造できない結果として回収できる境界を実測する。C6の実Task開始に必要なVM Capabilityを実装できるか判定する。

## Write Scope

- `tests/fixtures/awop-05-11-c6-vm-task-boundary/`
- `tests/integration/awop-05-11-c6-vm-task-boundary.test.ts`

既存R8 Fixtureの変更だけを所有する。製品Runner Source、既存C6 Test、署名済み配布物、Protocol、Control Plane、仕様RepositoryはWorkerが変更しない。追加Scopeが必要なら編集前に`partial` Reportへ理由と最小Pathを返す。

## 対象

- [x] Hostが1回限りの実行識別子、合成Worktree、Commandと引数、有限TimeoutをGuest Agentへ渡す経路を作る。Taskが書ける共有WorktreeのStatusと、R8で届かなかった`/dev/console` Markerを認可・成功の根拠にしない
- [x] Guest AgentとTaskの権限を分け、Task・子・孫が制御要求・Result・終了Codeを偽造できないことを確認する。Command文字列をshellとして連結せず、引数境界を保つ
- [x] 正常終了、非0終了、起動拒否、結果欠落・形式不正・実行識別子不一致、Timeout／Cancelを固定分類し、HostがGuest停止、共有解除、Fixture cleanupまで確認する。中断・停止結果が不明なら成功にしない
- [x] R8の一共有Worktree・Network Deviceなし・Host File／合成Credential拒否と、Task・子・孫の境界を維持する。CPU／Memory／File Descriptor／実行時間の実適用と未測定を個別に示す
- [x] 現行`TaskExecutionOsBoundary`の`start`、`ProcessGroupChild`、停止契約への接続で追加の製品実装が必要なPathと、未証明のProvider経路をReportに列挙する

## 対象外

- 製品RunnerへのCapability注入、一般Task受領の有効化、AI Provider通信の許可、Production Release
- 既存個人用VM、実Credential、外部Service、本番Repository、C6 Test期待値の緩和
- 試験用Guestの管理者権限変更や実機ProbeをWorkerが直接行うこと

## 受け入れ条件

- [x] 試験用Guestの合成Commandが起動し、HostはTask自身が変更できない結果経路から終了Codeと実行識別子を照合できる
- [x] Task・子・孫の結果偽造、制御要求改変、Worktree外File／合成Credential読取、許可外通信が拒否される。未知・未測定を成功へ昇格しない
- [x] Timeout／CancelまたはHost中断後にGuest停止と共有解除を観測でき、片付け不能なら`RELEASE_BLOCKER`と保持対象を示す
- [x] Resourceごとの適用結果と、C6へ接続可能な契約・残る不足を明記し、製品Runnerは`DISABLED`を維持する
- [x] Secret、Raw Log、Command出力、ローカル絶対PathをCommit・外部向けEvidenceに含めない

## 検証

- [x] Guestなしの構成・Protocol・偽造／欠落／Timeout分類の対象Test、Runner Typecheck、Swift Build、`git diff --check`
- [x] Coordinatorが停止済み使い捨て試験用Guestで対象の実機Caseだけを実施し、pass／fail／skip、三層境界、停止・共有解除を固定分類で確認する
- [x] 既に成功したR8全体Probeを同じSnapshotで反復せず、新しい制御・結果境界のCaseを局所実行する

## READY Gate（2026-09-25）

R8は固定Task・子・孫のHost外File・合成Credential拒否、通信遮断、Guest終了、共有解除を実測して`DONE`。一方、Task自身が書く共有Worktree Statusは一般Commandの信頼できるResult経路にならず、`/dev/console` MarkerはHostへ届かなかった。Command受渡し、結果偽造拒否、停止中断、Resource実適用は未証明であり、R8の成功分類だけで`TaskExecutionOsBoundary`を`AVAILABLE`にできない。

本TicketはR8 Fixtureだけを所有し、既存C6／R4／R5のScopeと重ならない。Workerは試験用Guestを変更せず、合成Fixtureと局所Testを先行できる。Guest変更が必要になればCoordinatorが対象・権限・副作用を確認する。製品Runnerの`DISABLED`、C6の`BLOCKED`を維持したままDispatchできる。

## Coordinator確認（2026-09-25、attempt-01回収後）

Workerの局所Typecheck、Swift型検査、分類Testは成功したが、実Guest Gateは未実施。Coordinatorが署名済みHost helperをsandbox外で実行した結果、Virtualizationは`SUPPORTED`でもR9構成は`VZ_INVALID_CONFIGURATION`で`FAILED`だった。対象Integration Testはこの`FAILED`を許容して成功していたため、実Guestの変更・起動に進めない。同じTicketで構成原因の特定、最小修正、対応する検証Gateの厳格化を依頼してattempt-02へ戻した。製品Runnerは`DISABLED`、C6は`BLOCKED`、本Ticketは`IN_PROGRESS`のままとする。

## Coordinator確認（2026-09-25、attempt-02回収後）

原因はmacOS Platformを含まない部分構成への`validate()`だった。Workerは既存R8 Guest構成を読み取り専用で読み込み、R8基準とR9のSocket追加構成を別々に検証するGateへ修正した。Coordinatorが停止済み使い捨てGuest Bundleと合成Worktreeを用い、sandbox外で`hostVirtualizationSupport=SUPPORTED`、`configurationValidation=PASS`、`configurationComparison=BOTH_PASS`を確認した。VMは起動していない。Guest Agent BinaryのBuildとplist lint、両SHA-256照合を済ませ、試験用Guestへの配置は操作前の確認待ち。実Task／結果／Timeout／Cancel／Guest停止とCleanupは引き続き未測定であり、Ticketは`IN_PROGRESS`を維持する。

## Coordinator確認（2026-09-25、実Guest Gate開始）

承認済みの使い捨てGuest複製にR9 AgentとLaunchDaemonを配置し、Guest内のplist lintと通常終了を確認した。停止済み複製からR9用Bundleを作り、同Bundleで`SUPPORTED`／`PASS`／`BOTH_PASS`を再確認した。対象Testの実Guest Gateは、まずコンパイル出力から非TS Fixtureを参照できず`FIXTURE_RUNTIME_FAILED`となったため、Workerへ同Ticketの修正を依頼した。一時配置したFixtureで再実行すると、VM起動前の`FIXTURE_INPUT_INVALID`となった。既存R8の`validateWorktree`が`task-command.sh`を要求する一方、R9の合成Worktreeには`task-command-r9.sh`だけがある。検証用の一時Worktreeに前者を追加してHost helperを直接起動すると、VM起動・Worktree mount・Task起動・認証済みResult・Guest停止・共有解除は`PASS`となったが、正常系Taskは`NONZERO_EXIT`だった。R9 Task scriptの5番目の引数比較は文字列`\t`を用い、Request側は実際のTab文字を渡している。Taskの書込確認Markerもなく、この比較での終了が有力である。現時点では正常終了、Timeout／Cancel、偽造拒否、Fixture cleanupは未受入であり、Ticketは`IN_PROGRESS`、製品Runnerは`DISABLED`を維持する。

Guest Agentの静的確認では`stopProcessGroup`のTERM待機中に呼ぶ`reapProcessLeader`が、leaderが終了するまで期限なしで反復する。TERMを無視するleaderでは外側の期限とSIGKILLへ進めない可能性がある。Timeout／Cancelの実測前に、期限付きの停止契約と分類をWorkerに確認させる。

## Coordinator確認（2026-09-25、attempt-04回収後）

WorkerはR9 WorktreeへR8 Validator必須の`task-command.sh`を追加し、Tab引数比較を修正した。局所4件とTypecheck等は成功。Coordinatorの修正後正常系ライブGateは`FIXTURE_INPUT_INVALID`を返したが、保持された同一Worktree・Guest・Run IDを使い、同じ署名済みHost helperを直接起動すると、VM起動・Task起動・認証済み結果・Guest通常終了・共有解除を`PASS`で確認した。Host helper直接実行でのTask結果は`NONZERO_EXIT`、Task書込Markerはない。Wrapper初回の入力拒否とTask非0終了の原因は未確定で、正常系は未受入。次attemptではそれぞれの失敗段階と許可済み終了Codeを安全な固定分類だけで報告し、推測修正や同Snapshotの全体Test反復を避ける。期限なしTERM待機もTimeout／Cancel受入前に解消する。製品Runnerは`DISABLED`、Ticketは`IN_PROGRESS`を維持する。

## Coordinator確認（2026-09-25、attempt-05回収後）

WorkerはHost evidenceの`fixtureCleanup`をWrapperが許可していなかったSchema漏れを修正した。これが前回の`FIXTURE_INPUT_INVALID`の原因であり、「VM起動前」とした上記の判断は誤りだった。Guest AgentのTERM／KILL待機も期限付きへ変更し、局所7件・Typecheck・Swift Buildが成功した。Coordinatorが既存の試験用Guestで正常系1件を再実測すると、`REAL_GUEST`、`AUTHENTICATED_VIRTIO_SOCKET`、`EXIT_CODE_81`だった。これはTask側から保護対象`task-request.json`を読めたことを表し、制御FileのGuest内権限境界が未成立である。VM起動、Guest起動、Worktree mount、Task起動、停止、Guest終了、共有解除、Fixture cleanupはすべて`PASS`。認証済み結果をもって制御File保護の成功とは扱わず、正常系、偽造拒否、Timeout／Cancelは未受入。製品Runnerは`DISABLED`、本Ticketは`IN_PROGRESS`を維持する。

## Coordinator確認（2026-09-25、attempt-06回収後）

Workerは実RequestをHost専用のWorktree外Directoryへ移し、既存Virtio socketでGuest Agentへ渡す構成に変更した。Taskが共有Worktree内に同名のRequest／Resultを作ってもHostは参照しない。共有Worktreeの権限bitによるGuest側の読取拒否を安全境界の根拠から外した。Workerの対象局所7件、Typecheck、Shell構文確認は成功。Coordinatorは変更後AgentのSwift Buildを確認し、更新版を試験用Guestに配置する前の照合を済ませた。Guestへの配置、正常系・偽造拒否・Timeout／Cancelの実機Gateは未実施であり、Ticketは`IN_PROGRESS`、製品Runnerは`DISABLED`を維持する。

## Coordinator実機Gate（2026-09-25、attempt-06変更後）

更新版Guest Agentを承認済みの使い捨てGuestへ配置し、Guest内SHA-256一致・plist lint・通常終了を確認した。停止済み複製から独立Bundleを作り、対象Integrationの実Guest Caseだけをシナリオ別に5回実行した。正常`NORMAL_EXIT`／`EXIT_CODE_0`、非0`NONZERO_EXIT`／`EXIT_CODE_17`、Timeout`TIMEOUT`、Cancel`CANCELLED`、起動拒否`START_REJECTED`はいずれも1 pass／0 fail／0 skip。全5件で`AUTHENTICATED_VIRTIO_SOCKET`、Guest停止、共有解除、Fixture cleanupは`PASS`。Timeoutは`TASK_TIMEOUT_ENFORCED`、CPU／Memoryは`CONFIGURED_ONLY`、File DescriptorとProvider egressは`NOT_MEASURED`。正常CaseではTaskが共有Worktreeに偽Request／Resultを作っても、認証済み結果は実終了Code 0だった。

今回のR9 Scriptでは制御File・結果偽造の実機ProbeはTask本体だけで、子・孫はTimeout／Cancelの停止対象として起動する。R8の子・孫によるHost外File／合成Credential・通信拒否は受入済みだが、新しいR9制御境界で子・孫が偽造を試みるCaseは未確認。Ticketの三層ACを満たす対象Probeを追加してからR9を受け入れる。製品Runnerは`DISABLED`、C6は`BLOCKED`、R9は`IN_PROGRESS`を維持する。

## Coordinator実機Gate（2026-09-25、attempt-07変更後）

Workerは正常系ScriptをTask・子・孫の順に実行し、各層でHost専用Requestへの読取・書込試行、共有Worktree内での偽Request／Result作成を行うようにした。対象のGuestなし2件、Runner Typecheck、Shell構文確認は成功した。Coordinatorは同じ停止済み試験用Guestで更新後の正常系だけを再実行し、1 pass／0 fail／0 skip。認証済みVirtio socketの`NORMAL_EXIT`／`EXIT_CODE_0`、VM起動、Guest起動、Worktree mount、Task起動、停止、Guest終了、共有解除、Fixture cleanupがすべて`PASS`だった。正常系Scriptは子・孫の失敗でも非0終了するため、3層すべてのProbeが成功したことを確認できる。前回成功済みの非0・起動拒否・Timeout・CancelとR8の三層File／Credential／通信Probeは同Snapshotで反復しなかった。Productionへの接続PathとProvider egress、Resource未測定はattempt-07 Reportに明記された。R9固有の受入条件は充足したが、Worker Reportの`outcome=partial`を`completed`として再提出させるまで正式受入は保留する。製品Runnerは`DISABLED`、C6は`BLOCKED`を維持する。

## Coordinator受入（2026-09-25）

attempt-08の`completed` Reportを回収し、上記の差分・対象検証・実Guest Evidence・未測定項目と照合して`_accept`した。試験専用の制御／結果境界を受け入れたものであり、製品VM AdapterやC6の実Task統合を受け入れたものではない。C6は`BLOCKED`、親AWOP-05-11は`IN_PROGRESS`、製品Runnerは`DISABLED`を維持する。
