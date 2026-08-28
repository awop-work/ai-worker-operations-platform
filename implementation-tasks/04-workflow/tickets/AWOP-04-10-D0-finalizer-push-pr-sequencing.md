# AWOP-04-10-D0: Finalizer Push・Draft PR順序契約

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.7、`requirements/09-interface-and-artifacts.md` 15.1
- 対応AC：AC-13、20.1共通安全確認
- 親チケット：AWOP-04-10
- 依存：AWOP-04-08、AWOP-04-09

## 目的

Commit→Push→Draft PRの前段完了条件と自動／手動共通Command契約を固定する。

## 対象

- [ ] 自動Push／Draft PR設定を読む
- [ ] Commit完了後だけPush、Push完了後だけPRを許可する
- [ ] Operation IDとSnapshotを各操作へ固定する
- [ ] 自動／手動共通Commandを定義する

## 受け入れ条件

- [ ] 前段未完了／内容不一致時に後段を開始しない
- [ ] Draft PR後もTaskをREVIEWに留める
- [ ] 汎用Pipeline Engineを追加しない

## 検証

- [ ] 順序Contract Unit Test
