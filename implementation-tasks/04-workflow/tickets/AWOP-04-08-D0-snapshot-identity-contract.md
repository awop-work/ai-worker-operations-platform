# AWOP-04-08-D0: 検証Snapshot Identity Contract

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.6〜7.7、7.9、`requirements/13-decisions.md` A-14
- 対応AC：AC-13、AC-14
- 親チケット：AWOP-04-08
- 依存：AWOP-04-06、AWOP-04-07、AWOP-03-05

## 目的

検証SnapshotのRepository、基準Commit、Contract Version、内容識別子と参照Identityを固定する。

## 対象

- [ ] Repository、基準Commit、Contract Version、内容識別子を保存する
- [ ] Snapshot IDを定義する
- [ ] Commit、Remote変更、Map更新が参照するSnapshot ID契約を定義する

## 受け入れ条件

- [ ] SnapshotからRepositoryとContract Versionを一意に追跡できる
- [ ] 後続操作がSnapshot IDなしに検証済み扱いにならない
- [ ] 汎用Content Addressable Storageを追加しない

## 検証

- [ ] Snapshot Schema Unit Test
