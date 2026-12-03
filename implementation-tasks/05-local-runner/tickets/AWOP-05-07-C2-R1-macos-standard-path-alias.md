# AWOP-05-07-C2-R1: macOS標準Path Alias受入修正

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（C2受入Follow-up）
- 種別：受入不具合修正
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-10、20.1共通安全確認
- 親チケット：AWOP-05-07
- 対象Ticket：AWOP-05-07-C2
- 依存：AWOP-05-07-C2、AWOP-05-07-C1

## 目的

C2のPath安全性実装がmacOS標準の`/var -> /private/var` symlinkを含む`os.tmpdir()`を`localRoot`として拒否し、Coordinator環境のC1／C2 Integration Testを開始前に失敗させる問題を修正する。ユーザーが作成したsymlink escape拒否は維持する。

## Write Scope

- `src/local-runner/task-worktree-lifecycle.ts`
- `tests/integration/awop-05-07-task-worktree-lifecycle.test.ts`
- `tests/integration/awop-05-07-path-safety.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-07-C2-R1/`（新規Summaryのみ）

## 対象

- [x] macOS標準の`/var -> /private/var` aliasを、final realpathと許可境界を維持したまま扱えるようにする
- [x] ユーザー作成symlink、symlink経由の`..` traversal、Worktree外escapeの拒否を維持する
- [x] Coordinator環境の`os.tmpdir()`を使ったC1／C2 Integration Testを成功させる

## 対象外

- C2のAcceptance Criteria、公開Contract、Worktree lifecycleの仕様変更
- 別OSのsymlink Policy追加
- Keychain、Credential、Server、Schema、Migration、Package、UI
- C2以外の受入不具合修正

## 受け入れ条件

- [x] macOS標準Path aliasを含む一時Directoryで`localRoot`と`worktreeRoot`を正しく検証できる
- [x] ユーザー作成symlinkとpath traversalを引き続きfail-closedで拒否する
- [x] C1 Integration Test 3件とC2 Path Safety Test 4件がCoordinator環境で成功する
- [x] ローカル絶対Path非開示、Repository差し替え、別Project／別Repository Binding拒否のC2挙動を維持する

## 検証

- [x] `JITI_TSCONFIG_PATHS=true node node_modules/jiti/lib/jiti-cli.mjs tests/integration/awop-05-07-task-worktree-lifecycle.test.ts`
- [x] `JITI_TSCONFIG_PATHS=true node node_modules/jiti/lib/jiti-cli.mjs tests/integration/awop-05-07-path-safety.test.ts`
- [x] 変更ModuleのTypecheck、対象PathのLint、`git diff --check`

## 実装メモ

C2の安全境界を緩めるのではなく、OSが提供する標準aliasとユーザー入力によるsymlinkを区別する。Coordinator環境で再現した失敗を同じTest条件で確認し、C2本体を変更済み完了扱いのままFollow-upだけで修正する。
