# AWOP-07-04-C0: 不明点Routing規則

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.2、10.7
- 対応AC：AC-15、AC-16
- 親チケット：AWOP-07-04
- 依存：AWOP-07-03、IP-04のSupervisorとExplore契約

## 目的

競合判定に残る不明点をClarifying、Explore、Conflict Review、Human Gate候補、未登録Repository Blockerへ決定的に振り分ける。

## 対象

- [ ] Goal／変更後状態／既存Task関係をClarifyingへ戻す
- [ ] File／Symbol／API／Data未確認をExploreへ送る
- [ ] Task間の意味関係をConflict Reviewへ送る
- [ ] 採用仕様／Project優先順位をHuman Gate候補へ送る
- [ ] 未登録Repository依存をBlockerへ送る
- [ ] coverage率だけではExploreを作らない

## 受け入れ条件

- [ ] 技術範囲未確定でImplementation Taskを作らない
- [ ] 未登録Repositoryを自動探索しない
- [ ] 人が決める仕様をAIだけで解消しない

## 検証

- [ ] 不明点種別ごとのRouting Unit Test
