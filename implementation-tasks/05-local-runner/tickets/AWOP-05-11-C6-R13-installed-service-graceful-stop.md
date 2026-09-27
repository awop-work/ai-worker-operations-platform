# AWOP-05-11-C6-R13: Installed Runner Serviceの停止待ち循環修正

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6
- 対応AC：AC-08、AC-21
- 依存：AWOP-05-11-C2／C5／C6-R5／C6-R12の固定Runner実装。C6-R12は`DONE`、R5の既存Session共有差分を保持する
- Environment Profile：`none`。署名済みRunner・実`awop_test`／TLSのC6対象GateはCoordinatorが行う

## 目的

C6の実Runner Serviceが正常Result後の`SIGTERM`で終了せず、30秒後にTest Harnessから`SIGKILL`される停止欠陥を修正する。停止後に新Sessionで再接続するC6とAWOP-12-05の前提を整える。

## 固定診断

C6 attempt-41の対象ライブCaseは実Guest正常Task、Heartbeat、Result一意保存、Outbox ACK、再送・拒否系を通過した後、最初のService停止で0 pass／1 fail／skip 0。10秒から30秒へ待機を延ばしても`SIGKILL`となった。`main.ts`の`runRunnerLifecycle`は`adapter.run(handlers)`と長時間動く`taskClaimLoop`の両方を`Promise.all`で待ち、その`finally`で初めて`controller.abort()`する。一方installed `adapter.run`は`SIGTERM`で終了する。この順序ではclaim loopがabortを受けられず、停止待ちが循環する。現Sourceの読み取り診断であり、修正の正確な範囲と副作用は対象Testで確認する。

## Write Scope

- `main.ts`（Service停止通知後のTask claim／Remote Cancel loop中断と終了待ちの順序だけ）
- `tests/unit/awop-05-11-c2-production-host.test.ts`（installed lifecycleの停止回帰だけ）
- `tests/integration/awop-05-11-c2-task-transport.test.ts`（Unitで再現不能な場合の対象停止Caseだけ）

C6のControl Plane Test、Protocol、VM Host／Guest Agent、配布Script、通常Taskの安全境界を変更しない。追加Pathが不可欠なら編集前に原因と最小Scopeを`partial` Reportへ示す。

## 対象

- [x] `SIGTERM`によるinstalled Service停止がTask claim待ちに依存して循環することを局所Testで再現する
- [x] Service停止通知後にTask claimとRemote Cancel loopを中断し、有限時間でServiceが正常終了するよう既存lifecycleだけを修正する
- [x] 停止中の新規claim禁止、Task／Sessionの後片付け、loop失敗の伝播、通常起動の`DISABLED`を維持する

## 対象外

- Task process groupの30秒停止猶予やResource制限の変更
- C6のTestをskip／緩和すること、待機時間をさらに延ばすだけの変更
- AWOP-12-05のNetwork遮断試験本体、一般Taskの有効化

## 受け入れ条件

- [x] 停止通知でTask claim loopが中断し、`SIGKILL`なしでinstalled Serviceが終了する対象回帰がpassする
- [x] Task／Remote Cancelの同一Session、起動失敗／loop失敗時のfail closed、通常serviceの`DISABLED`を維持する
- [x] 対象Test、Runner Typecheck、Native／配布Build、`git diff --check`が成功する
- [x] Coordinatorの同じ局所署名済みRunner・専用`awop_test`・実TLSのC6対象Caseで最初と再接続後のServiceが`SIGKILL`なしに止まり、後続の再接続へ進める。C6全体の拒否系はC6で判定する

## 検証

- [x] まず局所の停止・起動失敗・Session共有の対象Testを実行する
- [x] Runner Typecheck、必要なNative／配布Build、差分check
- [x] Coordinatorが修正Snapshotから局所署名済みRunnerを再生成し、C6の対象ライブCaseを1回確認する

## READY Gate（2026-09-26）

C2／C5／R12は`DONE`。R5のSession共有実装は既存Runner Worktreeにあり、現在のWorkerは同Pathを編集していない。C6のControl Plane Testは別RepositoryかつTest専用Scope。R4の専用DB／実TLS Result Gateは`DONE`で再実行不要。Runner Sourceの停止待ち循環は上記の実Guest Gateと現Sourceの照合で具体化し、追加の外部環境・秘密値・設計判断は不要。Workerは局所修正を進め、署名済みRunnerと実DB／TLSの最終GateはCoordinatorが行う。

## attempt-01回収とCoordinator受入Evidence（2026-09-26）

Workerは`main.ts`の停止順序と対象Unitだけを修正し、修正前に再現する停止待ち循環を修正後に解消した。Workerの対象Unitは9 pass／2 skip（process tree観測不可）、Typecheck、Runner／Native／unsigned配布Build・Verify、差分checkは成功。Coordinator環境で同じ対象Unitを実行し、11 pass／0 fail／0 skip。既存R12署名済みAppの変更済み`dist/main.js`だけを新しい試験用Copyへ反映し、局所再署名とdeep strict verify、Build内容一致を確認した。専用`awop_test`・実TLSのC6対象ライブCaseでは、最初と再接続後のServiceが`SIGKILL`なしに停止し、新Session・旧Session拒否まで通過した。Case全体は0 pass／1 fail／skip 0で、後続C6 Fixtureが2件目の合成Repositoryへ既存の固定normalized identifierを再挿入してDB一意制約に違反した。R13固有の停止・再接続条件は成立し、Fixtureの修正はC6で扱う。同じR13 Gateは再実行しない。
