# AWOP-05-07-C2: Worktree Path安全性・統合検証

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-10、20.1共通安全確認
- 親チケット：AWOP-05-07
- 依存：AWOP-05-07-C0、AWOP-05-07-C1

## 目的

C0/C1のRepository BindingとTask Worktreeを、path traversal、symlink escape、Repository差し替え、絶対Path漏えいに対して安全に統合する。

## 対象

- [ ] Worktree外へのpath traversalを拒否する
- [ ] symlink経由のWorktree外escapeを拒否する
- [ ] Binding後のRepository差し替えを検出して拒否する
- [ ] 別Project／別RepositoryのPathをTaskへ混入できないことを確認する
- [ ] Control Server、Artifact、Errorへローカル絶対Pathを送らない
- [ ] C0/C1を通したTask Worktree作成の統合安全Testを追加する

## 対象外

- Worktree内Worker role
- Commit、Push、PR、Remote Branch削除
- Cancel処理そのもの

## 受け入れ条件

- [ ] path traversalとsymlink escapeでWorktree外へ変更できない
- [ ] Repository差し替えや別Project Bindingを検出して拒否する
- [ ] Task変更が専用Worktree内へ限定される
- [ ] ローカル絶対PathがServer側の通常データやErrorへ漏れない

## 検証

- [ ] Integration Test：Task Worktree作成とGit状態確認
- [ ] symlink、path traversal、remote差し替え、別Project Bindingの否定Test
- [ ] Server送信PayloadとErrorの絶対Path非含有Test

## 実装メモ

安全性検証はC0/C1の既存境界へ追加し、別のSandbox抽象化を新設しない。親チケットの安全試験4人日部分を担当する。
