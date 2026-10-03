# AWOP-05-10-R51: Repository Snapshot Testを使い捨てGit Fixtureへ分離

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- 対応要件：requirements/05-local-runner.md、全差分PR反映依頼
- 依存：AWOP-05-10-R46、R49（DONE）
- 見積もり：0.5人日

## 目的

PR #48 Head4042969で、追加した階層下Integration収集が既存parent-cli-task-gate Testを実行し失敗。`read-only repository snapshot collection returns relative dirty paths` は実CheckoutにBranchと未Commitの自身のSourceがあると仮定しており、CIのclean・detached HEADに依存する。安全なBranch検査を緩めず、このTestだけ使い捨てGit FixtureでBranch・HEAD・追跡済み変更・未追跡Pathを検証する。

## Write Scope

- `tests/integration/parent-cli-task-gate/parent-cli-task-gate.test.ts`

## 受け入れ条件

- [x] Testを現在Checkoutから独立させ、FixtureのBranch・HEAD・dirty相対Pathが正しく取得されることを確認
- [x] clean・detached実Checkoutでも対象ファイルの全Testが成功。型検査・Test compile・diff check成功
- [x] Snapshot helperの安全条件、階層下Test収集、通常Checkoutと既受入差分を保持

## 制約とREADY判定

Workerは製品Code・外部接続・DB・配布・対象RepositoryのCommit／Pushを行わない。Test専用の一時DirectoryでGit init・合成FileのCommitとcleanupはFixture構築として許可する。実Checkoutをdetach・reset・編集しない。固定Git port等の既存Fixture手法を確認し、必要最小限の実Git Testを保持する。R46/R49 DONE、全Worker IDLE、非重複Scopeで依頼内CI修正としてdispatchする。

## Coordinator受入

attempt-01回収済み。指定Test一件のみの差分を確認し、実Git FixtureでBranch・HEAD・追跡済み変更・未追跡Pathの完全一致を検証。型検査・compile・7件成功。CoordinatorがGit Checkout外の作業Directoryから同じ7件を独立実行しpass7／fail0／skip0を確認し、実Checkoutのclean／detached／dirty状態に依存しないことを確認。Snapshot helperの安全条件と収集globを保持。
