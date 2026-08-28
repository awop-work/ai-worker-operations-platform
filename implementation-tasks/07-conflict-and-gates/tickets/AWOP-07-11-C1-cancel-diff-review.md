# AWOP-07-11-C1: Cancel差異判定とReview

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5
- 対応AC：AC-08、AC-18
- 親チケット：AWOP-07-11
- 依存：AWOP-07-11-C0、IP-04の検証Snapshot

## 目的

未確認Git操作／Snapshot差異の有無で即CANCELEDとCancel Reviewを分け、差異がある間はReservationを維持する。

## 対象

- [ ] Git外部操作とSnapshot差異を判定する
- [ ] 差異なし時にReservationを解放してCANCELEDへ進める
- [ ] 差異あり時にReservationを維持してCancel Reviewへ送る
- [ ] 「変更を残す」「キャンセルする」の二択を定義する
- [ ] Worktree、Artifact、Checkpointを保持する

## 受け入れ条件

- [ ] 差異なし時だけReservationを解放する
- [ ] 差異がある間CANCELINGを維持する
- [ ] Cancel ReviewからHuman Gateへ分岐しない

## 検証

- [ ] 占有解放・Review DB Integration Test
