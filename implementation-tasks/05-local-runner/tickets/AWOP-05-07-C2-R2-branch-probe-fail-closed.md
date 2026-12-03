# AWOP-05-07-C2-R2: Branch ProbeのFail-closed修正

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PRレビュー追補）
- 種別：受入レビュー追補
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-10、20.1共通安全確認
- 親チケット：AWOP-05-07
- 対象Ticket：AWOP-05-07-C2
- 依存：AWOP-05-07-C2、AWOP-05-07-C2-R1

## 目的

Task用Branchの存在確認で、Branch不存在とGit command failureを同一視せず、確認不能な状態から`worktree add`へ進まないfail-closed境界を補強する。

## Write Scope

- `src/local-runner/task-worktree-lifecycle.ts`
- `tests/integration/awop-05-07-task-worktree-lifecycle.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-07-C2-R2/`（新規Summaryのみ）

## 対象

- [x] Branch不存在だけを安全に判定でき、Git実行不能、Repository metadata異常、権限／I/O failure、注入runner例外はエラーとして伝播するprobeへ変更する
- [x] Branch存在確認が失敗した場合に`worktree add`へ進まない否定系Integration Testを追加する
- [x] 既存のTask Binding、Repository identity、Path安全性、Worktree lifecycleの挙動を変更せず維持する

## 対象外

- Repository Binding、Path安全性、Worktree lifecycleの仕様変更
- Credential、Keychain、Server、Schema、Migration、Package、UI
- Force Push、PR Merge、Remote Branch操作

## 受け入れ条件

- [x] Branch probeは「不存在」と「確認失敗」を区別し、確認失敗時は安全なErrorで停止する
- [x] 確認失敗時に`worktree add`を呼ばないことを注入runnerで検証する
- [x] 既存のC1 Worktree Integration TestとC2 Path Safety Testを壊さない
- [x] エラーへCredential、Repository秘密情報、ローカル絶対Pathを含めない

## 検証

- [x] `JITI_TSCONFIG_PATHS=true node node_modules/jiti/lib/jiti-cli.mjs tests/integration/awop-05-07-task-worktree-lifecycle.test.ts`
- [x] `JITI_TSCONFIG_PATHS=true node node_modules/jiti/lib/jiti-cli.mjs tests/integration/awop-05-07-path-safety.test.ts`
- [x] 変更ModuleのTypecheck、対象PathのLint、`git diff --check`

## Coordinator Review

PR #55のレビューで、`show-ref --verify --quiet`のexit 1（Branch不存在）以外のGit failureも`false`へ変換され、確認不能な状態から`worktree add`へ進めることが指摘された。C2の8.7 fail-closed境界に直接関係するため修正必須と判定した。既存のGit command runnerがexit statusを公開しない境界では、存在／不存在をstdoutで区別し、command failureは例外として伝播できるprobeを使う。
