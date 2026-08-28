# AWOP-04-12-D1: Controller再起動・Snapshot・Finalizer障害試験

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.1〜7.9、`requirements/10-deployment-and-quality.md` 18.2〜18.3
- 対応AC：AC-08、AC-13、AC-14、AC-17
- 親チケット：AWOP-04-12
- 依存：AWOP-04-12-D0

## 目的

Controller再起動、検証後変更、Commit／Push／PR通知喪失、Remote Head移動を再現し再実行安全性を確認する。

## 対象

- [ ] Controller再起動と未完了Commandを再現する
- [ ] Code／Contract／Verified Impact変更を再現する
- [ ] Commit／Push／PR通知喪失を再現する
- [ ] Remote Head移動とSnapshot不一致を再現する

## 受け入れ条件

- [ ] 通知喪失時に外部操作を無条件再実行しない
- [ ] 検証対象変更後にFinalizerへ進めない
- [ ] Remote不一致を成功扱いしない

## 検証

- [ ] Mock Runner／Remote障害注入Test
