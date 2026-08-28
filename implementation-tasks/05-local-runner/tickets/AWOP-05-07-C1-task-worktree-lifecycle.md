# AWOP-05-07-C1: Task専用Branch・Worktree lifecycle

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-10、20.1共通安全確認
- 親チケット：AWOP-05-07
- 依存：AWOP-05-07-C0

## 目的

C0で検証済みのRepository BindingからTask専用BranchとWorktreeを作成し、Taskの変更先をそのWorktreeへ固定する。

## 対象

- [ ] TaskごとのBranch名とWorktree識別を定義する
- [ ] 検証済み基準BranchからTask専用BranchとWorktreeを作成する
- [ ] 同一Taskの安全な再試行で既存Worktreeを再利用する
- [ ] Taskと選択済みRepository Bindingの対応を固定する
- [ ] 完了・Cancel後にWorktreeを破棄対象として記録する
- [ ] Worktreeを自動削除しない

## 対象外

- path traversal、symlink escape、Repository差し替えの横断安全試験
- Worktree内で動くWorker role
- Commit、Push、PR、Remote Branch削除

## 受け入れ条件

- [ ] Taskの変更先が専用Worktreeへ固定される
- [ ] 別TaskのWorktreeを誤って再利用しない
- [ ] Task再試行時に同一BindingとTask identityを確認して再利用できる
- [ ] Cancel後もWorktreeを自動削除せず破棄対象として残す

## 検証

- [ ] Integration Test：Task Branch／Worktree作成と再利用
- [ ] Task identity不一致、Binding不一致、基準Branch不一致の否定Test
- [ ] Cancel／完了後の破棄対象化Test

## 実装メモ

C0のBindingを唯一のRepository選択根拠とし、Worktree作成時に別local rootを再探索しない。C2がPath境界と差し替え耐性を横断検証する。
