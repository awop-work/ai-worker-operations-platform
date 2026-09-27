# AWOP-05-11-C4: Control PlaneのProtocol C0固定依存

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-control-plane`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.1
- 対応AC：AC-07、AC-08、AC-18、AC-21
- 依存：AWOP-05-11-C0、AWOP-05-11-C1、AWOP-05-11-C3。C0 Commitの承認済みRemote到達
- Environment Profile：`none`

## 目的

Control Planeがローカル`node_modules`リンクに依存せず、受入済みProtocol C0 Commitから一般Task wireを再現可能にBuildできるようにする。

## Write Scope

- `package.json`（`@awop/protocol`の固定Commit参照だけ）
- `package-lock.json`（同じ依存の解決結果だけ）

C1／C3 Source、Schema、Test、他PackageのVersionは変更しない。

## 対象

- [x] `@awop/protocol`をProtocol #7の最終C0 Commit `a3ddb8d933563ba8a56e435599f0f54308eaeef3`へ固定する
- [x] lockfileが同じCommitと実際の配布Packageを参照することを確認する

## 対象外

- Protocol Sourceの変更、既存Task／Artifact実装の変更、汎用依存更新
- GitHubへの無承認Push、PR作成、Merge

## 受け入れ条件

- [x] clean installしたControl PlaneがローカルProtocolリンクなしでC0の`runner-api`公開entrypointを解決できる
- [x] C1／C3の対象Typecheck、Build、Unitと既確認のDB Gateが同じ固定依存で成立する
- [x] package／lockfile以外の差分を含めない

## 検証

- [x] clean install相当の固定Package解決、公開entrypoint import、対象Typecheck／Build／Unit
- [x] 専用`awop_test`のC1／C3 GateはCoordinatorが最終Snapshotで確認する
- [x] `git diff --check`

## Coordinator Gate（2026-09-23）

C1／C3受入時の`package.json`はC0以前のCommitを参照し、`node_modules/@awop/protocol`のローカルリンクが新wireを提供していた。親の固定Snapshot／配布物Gateでは再現不能なので本Ticketに分離する。C0 CommitのRemote到達とGitHub操作許可を確認してからREADYにする。

2026-09-23に利用者が対象GitHub BranchへのPushと後続PRを明示許可し、`awop-protocol`の`coordination/awop-12-05` RemoteがC0 Commit `29732f6cb14d19478b0466d9403f5574a91f72ff`を指すことを確認した。C1／C3はDONEで、Control Planeのpackage／lockfileに未Commit差分はない。Workerの共有Worktreeで他Scopeを保持して開始できる。

## Coordinator受入Gate（2026-09-24）

Coordinatorがlifecycle scripts有効の隔離`npm ci`と固定C0の`runner-api` importを確認し、同じ固定Packageを実行Worktreeへ導入した。Worker attempt-03はWeb／Control Plane Test Typecheck、Repository Build、通常Test 1,198 pass／0 failを確認。C3-R1受入後のattempt-04でNext.js production buildが成功した。Coordinatorは専用Docker `awop_test`のみをresetし、C1／C3 compiled Integrationをそれぞれ1/1成功・fail 0・skip 0で実行した。今回の担当差分はpackage／lockfileのみ。親の実TCP/TLS／Installed Host GateはC6へ残す。

## Coordinatorレビュー再確認（2026-09-27）

Protocol #7のレビュー修正でC0の最終Commitが `a3ddb8d933563ba8a56e435599f0f54308eaeef3` になったため、本Ticketの現在の固定先を更新した。過去のCoordinator Gate／受入Gateにある `29732f6cb14d19478b0466d9403f5574a91f72ff` は当時の確認記録である。PR #98のpackage／lockfileも新しい固定先に同期した。型追従修正を含む最終Head `8ca2ab659fd7cd5824e692815c640cb3db56732d` の通常checkとCritical database gatesはCI run `36302052252` で成功した。
