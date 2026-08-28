# AWOP-07-01-C1: Conflict Snapshot読取

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.2、10.3、10.7
- 対応AC：AC-15
- 親チケット：AWOP-07-01
- 依存：AWOP-07-01-C0

## 目的

Task、Map、Queue、Claim、Reservationの現在Revisionを一つのVersion固定Snapshotとして読み取る。

## 対象

- [ ] C0のSchemaへ各DomainのVersion付きRecordを読み込む
- [ ] 基準Commit、Task Contract Version、Map Versionを固定する
- [ ] Queue、Claim、Reservation revisionを同じSnapshotへ関連付ける
- [ ] 判定後に現在Revisionとの差分を比較できる参照を保持する

## 対象外

- READ／WRITEの競合判定
- 判定結果のTask適用

## 受け入れ条件

- [ ] 一つのSnapshotから使用した全入力Versionを追跡できる
- [ ] 必須Versionが取得できない場合は判定入力を作らない
- [ ] 判定後の更新をSnapshotと比較できる

## 検証

- [ ] DB Integration Test
- [ ] 欠損Versionと更新競合の否定Test
