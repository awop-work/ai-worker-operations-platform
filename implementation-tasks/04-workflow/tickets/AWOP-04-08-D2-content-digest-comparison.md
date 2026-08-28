# AWOP-04-08-D2: 内容Digestと同一性比較

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.6〜7.7、7.9、`requirements/13-decisions.md` A-14
- 対応AC：AC-13、AC-14
- 親チケット：AWOP-04-08
- 依存：AWOP-04-08-D0、AWOP-04-08-D1

## 目的

Worktree内容を比較する正規化入力とDigest規則を定義し、CommitやSquash／Cherry-pick後の内容同一性を判定可能にする。

## 対象

- [ ] Worktree内容の正規化入力を定義する
- [ ] Digest規則を実装する
- [ ] Squash／Cherry-pick後の比較入力を定義する
- [ ] 同一入力の決定性を検証する

## 受け入れ条件

- [ ] 同じ内容入力は同じ比較結果になる
- [ ] Commit SHA一致だけを内容一致の根拠にしない
- [ ] 比較対象を明示的に追跡できる

## 検証

- [ ] Digest／正規化Unit Test
