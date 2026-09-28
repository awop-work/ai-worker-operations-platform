# AWOP-09-19-C45: Runner追補の統合先適用

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.7〜13.8、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C33-D1、C39-D5（DONE）、Protocol公開契約 `292ec01`
- 所有Repository：`awop-runner`

## 目的

PR #38後に受け入れたRunnerの初期解析BindingとFinalizer PR URLを、現在の`src/`構成へ適用してレビュー可能な差分にする。

## Write Scope

- `src/initial-analysis/`
- `src/finalizer/`
- `src/runtime/`
- `src/cancel/remote-cancel-http.ts`
- `src/cancel/remote-cancel-repository-binding-state.ts`
- `src/cancel/remote-cancel-runtime-state.ts`
- `src/execution/`
- `src/transport/`
- `tests/initial-analysis/`
- `tests/finalizer/`
- `tests/integration/`
- `tests/unit/`
- `tests/transport/`
- `package.json`
- `package-lock.json`
- `README.md`
- `docs/dev/initial-analysis-repository-binding.md`

## 対象

- [x] 旧Group Branchの受入済み追補（`d504025..494bac3`）を現在の`main`を起点とする専用Branchへ適用し、既に統合済みの変更を重複させない
- [x] Task前の初期解析で認可済みRepository Runner Binding IDとLocal Git Rootを照合し、別Project・古いBinding・不一致を拒否する
- [x] Finalizerが実際に確認したDraft PR URLをResultへ保存・配送・再送し、欠落や番号不一致は成功扱いしない
- [x] 現行`src/` Layoutと既存Runner機能を保つ

## 対象外

- Protocol定義、Control Plane／Web実装、実GitHubへのPR作成、`main`への直接Commit・Merge
- Git Conflict Markerを機械的に除くことだけを完了とする作業

## 受け入れ条件

- [x] Task前の初期解析とFinalizer PR URLが現行Production Host／配送経路から到達できる
- [x] 認可外Binding、Local Root不一致、旧Protocol、PR URL欠落・番号不一致を安全停止する
- [x] 対象Unit／Integration、Typecheck、Build、全体Unit Test、`git diff --check`が成功する
- [x] PR差分に未統合の追補と必要なTestだけが含まれる

## 検証

- [x] 対象Unit／Integrationと全体Unit
- [x] Typecheck、Build、差分検査

## 実装メモ

統合先`main`の確認済み開始SHAは`c76dd33b1a30f8db47d13cce82dee7e08f59368f`。旧Group Branchの受入済みHeadは`494bac3`。既存の隔離Cherry-pick作業は未解決であり、Workerの実行先ではない。Protocol `292ec01`のnpm読取取得と依存固定は利用者承認済み。

## Coordinator Review（attempt-01）

Reportの18 Pathと実差分を照合し、Task前のBinding照合とFinalizer PR URLの局所変更、対象33 Test成功、差分検査成功を確認した。標準Typecheckは未成功。現在の`package.json`／Lockfileは`6409b5b`を指し、本Ticketの依存`292ec01`と一致しない。許可済みの公開Protocol Revisionへ依存を固定して通常Installし、Typecheck・全体Unit・Buildを同一Snapshotで確認する。部分成果のためIN_PROGRESSを維持する。

## Coordinator Review（attempt-02）

Reportを`partial`として回収済み。`package.json`／LockfileはProtocol `292ec0113777e956d53d71cc9f82c7dfc03448b3`を指す。CoordinatorがNode 24/npm 11で通常の`npm ci`、`npm run typecheck`、全体Unit 376件（374成功、2 Skip、失敗0）、`npm run build`を確認した。全体Integrationは90件中88件成功、C6のmacOS Host／VM固定Fixture 2件がタイムアウト系の失敗で、今回変更したInitial AnalysisとFinalizerのIntegrationは成功した。`git diff --check HEAD`も成功。WorkerはこのEvidenceを再利用し、変更対象の差分と否定系を最終確認して、PR向けの適用結果を完成Reportへまとめること。C6の失敗は追補機能の成功として扱わず、PRの既知の検証制限として記録する。Ticketはまだ`IN_PROGRESS`。

## Coordinator Acceptance Review（attempt-03）

Workerの`completed` Reportを回収し、22 Pathの実差分を`main`起点の専用BranchへCommit `795399eabb0a454f2754e21776f823a2aefc23b3`として固定した。`origin/main...HEAD`の差分は、旧PR #38後のInitial Analysis、Finalizer、Protocol固定、関連Testと手順に限られ、Worktreeはclean。Binding ID、Local Git Rootの再照合、旧Binding・別Project・Remote差替えの安全停止、実Draft PR URLの番号照合と欠落時の安全停止を実装・否定系Testと照合した。Node 24/npm 11の通常Install、Typecheck、全体Unit、Buildと対象Integrationは成功。全体IntegrationのC6 macOS Host／VM固定Fixture 2件は失敗として記録し、今回の追補の合格扱いには含めない。`git diff --check`も成功。PR作成は外部接続の別工程であり、この受入後に行う。

受入後、利用者のGitHub接続許可に基づき、Commitを通常Pushして[Runner PR #39](https://github.com/awop-work/awop-runner/pull/39)を`main`向けReady for reviewとして作成した。Merge可能で、CIの`validate`は成功。Mergeは行っていない。
