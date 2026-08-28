# AWOP-07-06-C1: Conflict Review Runner選択とOffline再開

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.5
- 対応AC：AC-05、AC-15、AC-19
- 親チケット：AWOP-07-06
- 依存：AWOP-07-06-C0

## 目的

Queue登録前／開始後でReview実行Runnerを正しく選び、Offline時は別Runnerへ移さず保存済みArtifactから新Executionで再開する。

## 対象

- [ ] Queue登録前はTask作成元Runnerを選ぶ
- [ ] 開始後はAssignee Runnerを選ぶ
- [ ] Offline時にWAITINGへ移す契約を接続する
- [ ] 保存済みArtifactから新Executionで再開する
- [ ] stale Contract／Map／重複Resultを拒否する

## 受け入れ条件

- [ ] Claim前後で指定Runnerを選ぶ
- [ ] Offline中に別Runnerへ移行しない
- [ ] stale ResultをDecisionへ適用しない

## 検証

- [ ] Runner選択Unit Test
- [ ] Offline／stale／重複Result障害Test
