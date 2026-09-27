# AWOP-05-11-C6-R12: Installed Runnerの試験専用VM接続

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.3、8.6、8.7
- 対応AC：AC-07、AC-08、AC-21
- 依存：AWOP-05-11-C2／C5／C6-R9／C6-R10の固定成果。C6-R10の受入後にDispatchする。R11は依存しない
- Environment Profile：`none`。署名済みRunner・実DB／TLS・試験用Guestの最終GateはCoordinatorが行う

## 目的

C6の実DB／TLS統合Gateで使うinstalled Runnerの`service`起動に、R10で実測した試験専用VM Task境界を明示的に接続する。通常のinstalled serviceは`DISABLED`のままにし、合成Repository Command一件のTask開始・Heartbeat・認証済みResult・切断後の再接続をC6で確認できるようにする。

## 設計決定

利用者は2026-09-26、試験専用の起動引数と固定Fixture IDが揃う場合にだけR10境界を渡す小規模な接続案を承認した。通常起動、入力不備、Fixture不一致、未対応OS／権限ではTask開始前にfail closedとする。R10の既存VM境界が許可するWorktree内の固定合成Commandだけを扱い、任意Command許可、AI Provider通信、一般Task受領、R11の資源Probeは追加しない。

## Write Scope

- `main.ts`（`service`の試験専用引数を厳密に解釈し、通常起動を維持する最小差分）
- `remote-cancel-production-host.ts`（既存installed Task compositionへの試験専用境界注入だけ）
- `vm-task-os-boundary.ts`（R10既存Factoryの入力確認に不可欠な場合だけ）
- `tests/unit/awop-05-11-c2-production-host.test.ts`（通常起動・試験専用起動の否定系）
- `tests/integration/awop-05-11-c2-task-transport.test.ts`（既存installed lifecycleの接続局所Caseが必要な場合だけ）

Control Plane／Protocol／Schema、C6 Fixture、R9 Guest Agent、Native Host、署名済み配布物をWorkerは変更しない。既存R10差分と重なるFileはR10受入後に同じRunner Worktree上で順序付きで扱う。追加Pathが不可欠なら編集前に原因・最小Scopeを`partial` Reportで示す。

## 対象

- [x] 明示的な試験専用起動だけで、固定Fixture ID・停止済み使い捨てGuest・既存R10 Host・合成Worktreeを照合してVM境界をinstalled Task ingressへ渡す
- [x] 通常の`service`、入力不備、Guest／Host不在、未対応OS／権限ではTaskを`DISABLED`に保ち、Remote Cancelの独立した接続を壊さない
- [x] R10の認証済みResult、停止・共有解除・保持対象の判定を変更せず、既存Task／Remote CancelのSessionを共有する

## 対象外

- Production Runnerの一般Task有効化、Provider egress、R11資源制限、C6のDB／TLS Test本体、AWOP-12-05の障害試験
- 任意の実行CommandやRepository外Fileの共有、外部Service、Guest管理者操作

## 受け入れ条件

- [x] 試験専用`service`経路でR10境界がinstalled Task ingressへ渡り、通常起動・無効入力・未対応環境はTask開始前にfail closedとなる
- [x] 固定合成Command以外を許さず、Credential／Repository外File／通信の既存拒否境界を保つ
- [x] 局所Test、Runner Typecheck、Native／対象配布Build、`git diff --check`が成功する
- [x] CoordinatorのC6実Gateで署名済みinstalled Runnerの正常ResultとDB一意性を確認する。C6の最終受入Evidenceを本Ticketにも再利用し、同じ全体Gateを重複実行しない

## 検証範囲

Workerは試験専用起動の引数・Fixture・未対応環境の対象TestとTypecheckを先に行う。Native HostとR10 VM境界が未変更ならGuest Probeを繰り返さない。CoordinatorはC6 Fixtureが固定合成CommandをWorktreeへ用意した後に、対象ライブCaseから実行する。署名済み配布物と専用DB／TLSの最終GateはC6と共通のSnapshotで1回だけ確認する。

## READY Gate（2026-09-26）

C2／C5／R9／R10は`DONE`。R10の最終Snapshotで試験専用VM経路の実Guest正常Task、認証済みResult、停止・共有・Host State解放、Runner／Native／unsigned配布Buildを確認した。R12はinstalled `service`への注入だけを所有し、C6 FixtureとR11には書き込まない。利用者は上記の試験専用起動設計を承認済み。通常installed serviceは引き続き`DISABLED`であり、一般Task受領の安全Gateとは区別する。

## attempt-01回収後の局所修正（2026-09-26）

Workerは固定Fixture IDを伴う厳密な`service`試験専用引数と既存R10 VM境界の注入を実装し、対象15 Test、Typecheck、Runner／Native Build、unsigned配布Build、差分checkを通した。署名済みinstalled RunnerのC6実GateはCoordinator担当で未実施。

CoordinatorがC6の合成script（既存Heartbeat観測のため25秒）とR12のFactory呼出しを照合すると、`createR9TestVmTaskOsBoundary`にR10で実測した`testOnlyTaskExecutionTimeoutMs=30_000`を渡していない。未指定時は通常Resource Policyの短い期限となり、C6正常Taskが必ずTimeoutする。次attemptはR12の既存Write Scope内で試験専用起動にだけ30秒を渡し、通常起動は従来どおり`DISABLED`、R10既存の1秒Timeout Fixtureは独立したままとする。対象Unitで注入境界の期限を確認し、同じ全体Testや実Guestは再実行しない。

## attempt-02回収後の確認（2026-09-26）

WorkerはR12の試験専用installed `service`接続にR10の30秒Task期限を渡し、通常起動を変更しなかった。変更前に失敗する対象回帰を追加し、対象Unit 10件、Typecheck、差分checkを通した。Native Host、R10 VM境界、Guestは変更していないため、その全体Probeは繰り返さない。最終SnapshotのRunner／Native／unsigned配布Buildと、Coordinator所有の署名済みC6実DB／TLS Gateは未実施であり、受入条件の残りとして保持する。

## C6実Gate後の接続監査（2026-09-26）

CoordinatorはR12 attempt-02からRunner／Native／配布Buildを作り、試験用Appを局所署名して`codesign --verify --deep --strict`とBuild内容の一致を確認した。C6 attempt-39の固定VM引数・90秒待ちを使った専用`awop_test`／実TLS対象ライブCaseは0 pass／1 fail／skip 0。登録、claim、Worktree作成、Binding照合、認証済みResultまで到達したが、Taskは開始前に`process-group-stop-boundary-unavailable`で`DISABLED`となった。R12はinstalled compositionの`boundaryOptions`へ`osBoundary`だけを注入し、`task-execution-gate-preparation.ts`が要求する`stopCapability`を渡していないことが直接原因である。

次attemptは最初のreasonだけを塞がず、`prepareTaskExecution`の全前提を一度に監査する。`stopCapability`、`runnerAvailability`、`executionSlotsQueue`、`resourceGate`、`ownerPolicyResolver`、Repository Commandのegress／環境、VM境界の整合をR10の成功済み局所Ingressと比較し、試験専用installed経路に必要な実Capabilityを最小Scopeで構成する。`COMPLETE, pids: []`など未測定を成功と偽るStop観測、R11資源Probeの追加、通常serviceのTask有効化は禁止する。Guest／Host停止・共有解除の既存Evidenceを再利用し、安全なStopと期限を証明できない条件は`DISABLED`のままにする。製品Sourceの追加Pathが不可欠なら編集前に理由と最小PathをReportし、Scope更新を待つ。まず全Gateの局所失敗／成功CaseとTypecheckを確認し、Coordinatorの同一C6対象ライブCaseで実結果を確認する。全体Testや実Guest Probeの反復はしない。

## attempt-04回収と受入Evidence（2026-09-26）

R12 attempt-03の試験専用installed接続差分とattempt-04の完了Reportを照合した。Worker環境で権限制約によりskipした対象Unit 2件をCoordinator環境で実行し、対象Unit全体は11 pass／0 fail／0 skip。Runner Typecheck、Native／配布Build、局所署名とdeep strict verify、差分checkは同じattempt-03 Snapshotで成功済み。専用`awop_test`・実TLS・局所署名済みinstalled RunnerのC6対象Caseでは実Guest正常Task、Heartbeat、認証済みResult、DB一意保存を確認した。後続のService停止AssertionはC6 Test専用Scopeの残件であり、R12固有の接続ACは通過した。同じGuest GateをR12用に再実行しない。
