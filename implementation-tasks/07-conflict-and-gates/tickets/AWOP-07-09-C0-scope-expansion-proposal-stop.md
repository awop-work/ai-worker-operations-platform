# AWOP-07-09-C0: 範囲追加Proposalと依存部分停止

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節11.1、11.3
- 対応AC：AC-11、AC-22
- 親チケット：AWOP-07-09
- 依存：AWOP-07-07、AWOP-05-09、IP-04のImplementation Worker

## 目的

同一責務内の書込範囲追加をWorker Proposalとして受け、新範囲へ書く前に依存部分だけを停止する。

## 対象

- [ ] Workerの追加範囲Proposalを定義する
- [ ] 新対象への書込み前に停止する
- [ ] 判断に依存しない既承認範囲を継続可能にする
- [ ] Contract内追加とGoal／AC／除外範囲変更を区別する
- [ ] Task Assigneeを最初の承認者候補にする

## 受け入れ条件

- [ ] 追加範囲へ承認前に書き込まない
- [ ] AI Worker／Supervisorが承認者にならない
- [ ] Contract外変更をRequester再承認へ送る

## 検証

- [ ] 範囲追加分類Unit Test
