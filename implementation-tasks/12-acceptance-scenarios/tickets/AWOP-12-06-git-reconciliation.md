# AWOP-12-06: Git Remote変更とReconcile試験

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) AC-13、AC-14、AC-18
- 対応AC：AC-13、AC-14、AC-18
- 依存：AWOP-04、AWOP-05

## 目的

検証後変更、Remote Head移動、通知喪失、Squash、Revertを安全に判定できることを確認する。

## 対象

- [ ] 検証Snapshot後にFile、Mode、Contract、Impactを変更する
- [ ] Push前後にRemote Branchを進める
- [ ] Squash、Cherry-pick、RevertのFixtureを作る

## 対象外

- Force Pushと自動Merge

## 受け入れ条件

- [ ] 不一致時に外部書き込みまたはDONEを止める
- [ ] 通知喪失時にGit操作を無条件再実行しない
- [ ] 自動確定不能な統合をIntegration Confirmationへ送る

## 検証

- [ ] Local GitとRemote E2E
- [ ] Operation ID再送Test
- [ ] Integration Evidence確認

## 実装メモ

通常試験はLocal bare Remoteで閉じる。外部Git Serviceを使う試験は、対象と送信内容の承認後にだけ行う。
