# AWOP-05-11-C5: RunnerのProtocol C0固定依存

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、8.7、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.1
- 対応AC：AC-07、AC-08、AC-18、AC-21
- 依存：AWOP-05-11-C0、AWOP-05-11-C2。C0 Commitの承認済みRemote到達
- Environment Profile：`none`

## 目的

Runner配布物とServiceがローカル`node_modules`リンクに依存せず、受入済みProtocol C0 Commitのwireで再現可能にBuildできるようにする。

## Write Scope

- `package.json`（`@awop/protocol`の固定Commit参照だけ）
- `package-lock.json`（同じ依存の解決結果だけ）

C2 Source、Host／Installer、Test、他PackageのVersionは変更しない。

## 対象

- [x] `@awop/protocol`をProtocol #7の最終C0 Commit `a3ddb8d933563ba8a56e435599f0f54308eaeef3`へ固定する
- [x] lockfileとRunner配布物内のProtocol Packageが同じ固定成果を持つことを確認する

## 対象外

- Protocol Source、RunnerのTask／Host実装、署名／notarization、汎用依存更新
- GitHubへの無承認Push、PR作成、Merge

## 受け入れ条件

- [x] clean installしたRunnerがローカルProtocolリンクなしでC0の`runner-api`公開entrypointを解決できる
- [x] 対象Typecheck、Unit／Integration、Native Buildと未構成fail-closedが固定依存で成立する
- [x] 配布物Buildが同じProtocolを取り込み、package／lockfile以外のSource差分を含めない

## 検証

- [x] clean install相当の固定Package解決、公開entrypoint import、対象Typecheck／Test／Build
- [x] Runner配布物Build／verify。署名・notarizationは親Ticket対象外
- [x] `git diff --check`

## Coordinator Gate（2026-09-23）

C2受入時の`package.json`はC0以前のCommitを参照し、`node_modules/@awop/protocol`のローカルリンクが新wireを提供していた。親の固定Snapshot／配布物Gateでは再現不能なので本Ticketに分離する。C0 CommitのRemote到達とGitHub操作許可を確認してからREADYにする。

2026-09-23に利用者が対象GitHub BranchへのPushと後続PRを明示許可し、`awop-protocol`の`coordination/awop-12-05` RemoteがC0 Commit `29732f6cb14d19478b0466d9403f5574a91f72ff`を指すことを確認した。C2はDONEで、Runnerのpackage／lockfileに未Commit差分はない。Control Planeとは別Repository／非重複Scopeで並行開始できる。

## Coordinator受入（2026-09-24）

Coordinatorがlifecycle scripts有効の隔離`npm ci`と固定C0の`runner-api` importを確認し、同じ固定Packageを実行Worktreeへ導入した。Worker attempt-03はTypecheck、Unit 322/322、Integration 40/40、Native Build、未署名配布物Build／verify、同梱Protocolのmanifest／dist一致、`git diff --check`を成功として返した。今回の担当差分はpackage／lockfileのみ。固定Protocolの既存Linkは使用していない。

C6への引渡し実体はGit対象外の`implementation-tasks/acceptance-artifacts/AWOP-05-11/awop-runner-awop-05-11-c5-attempt-03/`に保持する。ZIPのSHA-256は`3c548fbf58184dab875506af9d476dbbbc2936e9fa737aa7ec00b2734609c141`。移動後に配布Directoryのverifyを再実行して成功した。C6受入までは削除しない。署名・notarizationは本Ticket対象外。

## Coordinatorレビュー再確認（2026-09-27）

Protocol #7のレビュー修正でC0の最終Commitが `a3ddb8d933563ba8a56e435599f0f54308eaeef3` になったため、本Ticketの現在の固定先を更新した。過去のCoordinator Gate／受入記録にある `29732f6cb14d19478b0466d9403f5574a91f72ff` は当時の確認記録である。PR #37のpackage／lockfileも新しい固定先に同期した。更新後の最終Head `d9d9caeb85bd4d36d1e9038f4821587264dff58b` のTypecheck、Unit／Integration、Build、unsigned distribution validationを含むCI run `36307495092` は成功した。
