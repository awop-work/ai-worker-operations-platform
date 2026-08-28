# AWOP-07-06-C0: Conflict Review契約と起動条件

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.5
- 対応AC：AC-05、AC-15、AC-19
- 親チケット：AWOP-07-06
- 依存：AWOP-07-04、IP-04のSupervisor Adapter

## 目的

機械判定で解消できない意味関係だけをConflict Reviewへ送り、Version固定したSupervisor入出力Contractを定義する。

## 対象

- [ ] Conflict Review input／result Schemaを定義する
- [ ] Contract、Task Impact、Map Version、Evidenceを固定する
- [ ] 六種類のDecision候補と理由を返す
- [ ] NEEDS_HUMAN_DECISIONへの振り分けを定義する
- [ ] Review ArtifactとAuditを関連付ける

## 受け入れ条件

- [ ] 機械判定で明らかな入力にReviewを起動しない
- [ ] Review専用Workerを作成しない
- [ ] Supervisor結果をVersion検査なしで適用しない

## 検証

- [ ] Review起動条件Unit Test
- [ ] Mock Supervisor契約Test
