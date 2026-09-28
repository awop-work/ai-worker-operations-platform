# AWOP-09-19-C45: Runner追補の統合先適用

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：3人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.7〜13.8、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C33-D1、C39-D5（DONE）、Protocol公開契約 `292ec01`
- 所有Repository：`awop-runner`

## 目的

PR #38後に受け入れたRunnerの初期解析BindingとFinalizer PR URLを、現在の`src/`構成へ適用してレビュー可能な差分にする。

## Write Scope

- `src/initial-analysis/`、`src/finalizer/`、`src/runtime/`、`src/cancel/remote-cancel-http.ts`の受入済み追補に対応するFile
- `src/execution/`、`src/transport/`の既存呼出元・配送に必要なFile
- `tests/initial-analysis/`、`tests/finalizer/`、`tests/integration/`、`tests/unit/`、`tests/transport/`の対象Test
- `package.json`、`package-lock.json`、`README.md`、`docs/dev/initial-analysis-repository-binding.md`

## 対象

- [ ] 旧Group Branchの受入済み追補（`d504025..494bac3`）を現在の`main`を起点とする専用Branchへ適用し、既に統合済みの変更を重複させない
- [ ] Task前の初期解析で認可済みRepository Runner Binding IDとLocal Git Rootを照合し、別Project・古いBinding・不一致を拒否する
- [ ] Finalizerが実際に確認したDraft PR URLをResultへ保存・配送・再送し、欠落や番号不一致は成功扱いしない
- [ ] 現行`src/` Layoutと既存Runner機能を保つ

## 対象外

- Protocol定義、Control Plane／Web実装、実GitHubへのPR作成、`main`への直接Commit・Merge
- Git Conflict Markerを機械的に除くことだけを完了とする作業

## 受け入れ条件

- [ ] Task前の初期解析とFinalizer PR URLが現行Production Host／配送経路から到達できる
- [ ] 認可外Binding、Local Root不一致、旧Protocol、PR URL欠落・番号不一致を安全停止する
- [ ] 対象Unit／Integration、Typecheck、Build、全体Unit Test、`git diff --check`が成功する
- [ ] PR差分に未統合の追補と必要なTestだけが含まれる

## 検証

- [ ] 対象Unit／Integrationと全体Unit
- [ ] Typecheck、Build、差分検査

## 実装メモ

統合先`main`の確認済み開始SHAは`c76dd33b1a30f8db47d13cce82dee7e08f59368f`。旧Group Branchの受入済みHeadは`494bac3`。既存の隔離Cherry-pick作業は未解決であり、Workerの実行先ではない。Protocol `292ec01`のnpm読取取得と依存固定は利用者承認済み。
