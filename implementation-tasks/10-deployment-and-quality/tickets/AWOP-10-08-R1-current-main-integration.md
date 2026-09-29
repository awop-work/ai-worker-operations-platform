# AWOP-10-08-R1: 現行Control Planeへの安全Queue接続統合

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（AWOP-10-08受入後のPR統合。標準工数に二重計上しない）
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18.6、[12](../../../requirements/12-acceptance-scenarios.md) AC-23
- 対応AC：AWOP-10-08の安全操作製品経路と現行Control Plane Runtimeの両立
- 親チケット：AWOP-10-08
- 依存：AWOP-10-08-C0、AWOP-10-08-C1、AWOP-06-09-R4（すべてDONE）
- 所有Repository：`awop-control-plane`

## 目的

受入済みのAWOP-10-08／AWOP-06-09-R4を現行`main`へ運ぶPRで、認証Runtimeの2ファイルに重なった変更を統合する。旧BranchのSafety Queue Process所有と設定Gateを、新しいGitHub OAuth、Invite、Baseline Analysis、Map Read、Finalizer、Runner Transportの構成を保ったまま接続する。製品ContractやB-09の数値は変更しない。

## Coordinator統合状況（2026-09-29）

専用Branch`delivery/awop-10-08-control-plane-20260929`のCommit `dd778e6`に、C0とR4の受入済み差分を他TicketのCaddy／Package変更から分離して保存した。現行`origin/main`を取り込む際、`src/auth/server-production-runtime.ts`と`src/auth/server-runtime-owner.ts`だけが競合した。Merge Commit `876ceb1`ではその2ファイルを現行main版としてIndex競合を解消し、旧版を`dd778e6`に保持した。Workerは2 Commitと現行差分を比較し、必要なSafety Queue接続のみを2ファイルへ移す。他の自動Merge済みPathを上書きしない。

## Write Scope

- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`
- `src/control-server/runner-transport/task-transport.ts`（現行ProtocolとのHeartbeat型整合だけ）
- `tests/unit/awop-02-01-auth-server-production-runtime.test.ts`（必要な局所回帰だけ）
- `tests/unit/auth-server-runtime-owner.test.ts`（必要な局所回帰だけ）
- `tests/unit/awop-05-11-c1-task-transport.test.ts`（必要な局所回帰だけ）

Scope外に実欠陥が見つかった場合は、変更前にPathと根拠をReportする。既存の`tests/load/`を増やさず、成功済みの全体Testを反復しない。

## 対象

- [x] 現行mainのOAuth、Invite、Baseline、Map、Finalizer、Runner Transport構成を維持する
- [x] R4のSafety Queue Process所有、起動・停止、失敗時Cleanupを接続する
- [x] B-09未決定の容量値を埋めず、Production設定欠落時のFail Closedを維持する

## 受け入れ条件

- [x] 2ファイルの統合差分が旧Branchの安全経路と現行mainの構成を両立する
- [x] 対象Typecheck、局所Runtime Unit Test、Lint、`git diff --check`が成功する
- [x] 現行ProtocolのIdle／Scoped Heartbeat型に合わせてTask TransportがTypecheckを通る
- [x] 必要な専用DB製品経路Testが非Skipで成功し、試験DataをCleanupする
- [x] PR対象Branchに他Ticketの未Commit差分、Secret、Raw Log、生成物を含めない

## Coordinator受入確認（2026-09-29）

現行mainとの統合差分は認証Runtimeの2ファイル、Task TransportのHeartbeat型処理、局所Unit Testの2ファイルに限定した。固定版Protocolと現行Prisma ClientでWeb、Control Plane Test、LoadのTypecheckが成功。対象Unit Testは30件成功、専用`awop_test`のSafety Queue統合Testは6件成功・Skip 0件、合成Project／User／Task残存0件。対象Lintと`git diff --check`も成功。B-09のProduction容量値は設定していない。

## 実行境界

Workerはローカル差分と既存Testだけを扱う。GitHub Push／PR、Staging、製品DB、Credentialには接続しない。専用DBの非Skip確認はCoordinatorが受入時に判断する。
