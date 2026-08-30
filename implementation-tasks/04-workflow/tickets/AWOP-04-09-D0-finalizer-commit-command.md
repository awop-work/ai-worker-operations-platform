# AWOP-04-09-D0: Finalizer Commit Command Contract

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.7、`requirements/13-decisions.md` A-23、B-05
- 対応AC：AC-13
- 親チケット：AWOP-04-09
- 依存：AWOP-04-08、領域05のFinalizer Runner契約

## 目的

有効SnapshotとWorktree内容が一致する場合だけ、自動／手動共通のCommit Commandを生成する。

## B-05 Revision 1反映

- 通常Projectの自動Commit初期値はOFF、Demo ProjectはONとする。設定はProject単位の独立した値として扱う。
- OFFでもTask AssigneeによるWebからの手動Commitを禁止せず、自動実行と同じFinalizerのSnapshot照合、Operation ID、再送、Audit、安全停止を適用する。
- 通常Projectで明示設定される前は自動Commitを開始せず、後段設定でCommitを自動補完または迂回しない。

## 対象

- [ ] Projectの自動Commit設定を読む
- [ ] 共通Commit Commandを生成する
- [ ] Operation ID、Snapshot ID、Repository、Branch、期待内容を固定する
- [ ] Commit前にSnapshot一致結果を要求する

## 受け入れ条件

- [ ] 有効Snapshot一致時だけCommit Commandを発行する
- [ ] 自動／手動で同じ検査とOperation ID経路を使う
- [ ] 想定外差分を外部書込み前に停止する

## 検証

- [ ] Command契約Unit Test
