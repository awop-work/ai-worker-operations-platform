# AWOP-07-03-C0: Conflict Decision結果と永続化

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.5、10.7
- 対応AC：AC-04、AC-05、AC-15
- 親チケット：AWOP-07-03
- 依存：AWOP-07-02

## 目的

Conflict Engineの五種類の結果、根拠、解除条件、入力SnapshotをVersion付きで保存する。

## 対象

- [ ] NO_CONFLICT、DEPENDENCYを定義する
- [ ] WAITING_FOR_TURN、CONFIRMED_CONFLICT、NEEDS_HUMAN_DECISIONを定義する
- [ ] Task Group自体に単一Assigneeを要求せず、子Taskごとの明示Assigneeと受領条件を入力Snapshotへ記録する
- [ ] 競合相手、対象Node、根拠、解除条件を保存する
- [ ] 判定者、日時、入力Snapshot IDを保存する

## 受け入れ条件

- [ ] 五種類の結果を理由とVersion付きで保存できる
- [ ] Decisionから入力Snapshotを追跡できる
- [ ] 根拠・解除条件欠落を有効Decisionとして扱わない

## 検証

- [ ] 結果Schema Unit Test
- [ ] DB Integration Test
