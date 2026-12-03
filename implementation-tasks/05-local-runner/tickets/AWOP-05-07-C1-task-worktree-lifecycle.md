# AWOP-05-07-C1: Task専用Branch・Worktree lifecycle

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-10、20.1共通安全確認
- 親チケット：AWOP-05-07
- 依存：AWOP-05-07-C0

## 目的

C0で検証済みのRepository BindingからTask専用BranchとWorktreeを作成し、Taskの変更先をそのWorktreeへ固定する。

## 対象

- [x] TaskごとのBranch名とWorktree識別を定義する
- [x] 検証済み基準BranchからTask専用BranchとWorktreeを作成する
- [x] 同一Taskの安全な再試行で既存Worktreeを再利用する
- [x] Taskと選択済みRepository Bindingの対応を固定する
- [x] 完了・Cancel後にWorktreeを破棄対象として記録する
- [x] Worktreeを自動削除しない

## 対象外

- path traversal、symlink escape、Repository差し替えの横断安全試験
- Worktree内で動くWorker role
- Commit、Push、PR、Remote Branch削除

## Write Scope

- `src/local-runner/task-worktree-lifecycle.ts`
- `tests/integration/awop-05-07-task-worktree-lifecycle.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-07-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

## 受け入れ条件

- [x] Taskの変更先が専用Worktreeへ固定される
- [x] 別TaskのWorktreeを誤って再利用しない
- [x] Task再試行時に同一BindingとTask identityを確認して再利用できる
- [x] Cancel後もWorktreeを自動削除せず破棄対象として残す

## 検証

- [x] Integration Test：Task Branch／Worktree作成と再利用
- [x] Task identity不一致、Binding不一致、基準Branch不一致の否定Test
- [x] Cancel／完了後の破棄対象化Test

## 実装メモ

C0のBindingを唯一のRepository選択根拠とし、Worktree作成時に別local rootを再探索しない。C2がPath境界と差し替え耐性を横断検証する。
