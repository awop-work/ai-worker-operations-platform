# AWOP-07-04-C1: 不明点Routing契約とfixture

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.2、10.7
- 対応AC：AC-15、AC-16
- 親チケット：AWOP-07-04
- 依存：AWOP-07-04-C0、IP-04のSupervisorとExplore契約

## 目的

振り分け理由と不足Evidenceを構造化し、Supervisor Proposalとの契約を複合不明点fixtureで検証する。

## 対象

- [ ] Routing理由と不足Evidence Schemaを定義する
- [ ] Supervisor Proposalとの契約を接続する
- [ ] 未登録Repository、coverage不足だけ、複数種類の不明点をfixture化する

## 受け入れ条件

- [ ] Clarifying／Explore後に残る意味関係だけをConflict Reviewへ渡す
- [ ] coverage不足だけの入力を自動Exploreへ送らない
- [ ] 複合不明点でも各理由を追跡できる

## 検証

- [ ] Supervisor Proposal Integration Test
- [ ] Routing否定fixture
