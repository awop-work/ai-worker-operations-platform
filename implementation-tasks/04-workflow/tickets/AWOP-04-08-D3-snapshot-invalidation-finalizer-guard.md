# AWOP-04-08-D3: Snapshot無効化とFinalizer Guard

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.6〜7.7、7.9
- 対応AC：AC-13、AC-14
- 親チケット：AWOP-04-08
- 依存：AWOP-04-08-D0、AWOP-04-08-D1、AWOP-04-08-D2

## 目的

Code、Contract、Verified Impact変更でSnapshotを無効化し、stale SnapshotからFinalizerを開始できないようにする。

## 対象

- [ ] Code変更時に合格を無効化する
- [ ] Contract／Verified Impact差替え時に無効化する
- [ ] Finalizer開始前にSnapshot有効性と内容一致を検査する
- [ ] stale Snapshot否定Testを追加する

## 受け入れ条件

- [ ] いずれかの入力変更で再検証を要求する
- [ ] Finalizerが異なる内容を操作できない
- [ ] stale Snapshotから外部書込みへ進めない

## 検証

- [ ] 検証後変更、Contract／Impact差替え否定Test
