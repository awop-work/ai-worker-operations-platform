# AWOP-09-04-C0: Request・Contract・Approval画面

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 対応AC：AC-01、AC-19、AC-22
- 親チケット：AWOP-09-04
- 依存：AWOP-03、AWOP-09-01

## 目的

Requester向けRequest Chat、Task Contract確認、Approval操作を非公開境界とVersion契約に沿って提供する。

## 対象

- [ ] Request Chatを実装する
- [ ] Contract Version確認を実装する
- [ ] Approval／再承認操作を接続する

## 受け入れ条件

- [ ] 承認前RequestをRequester以外に表示しない
- [ ] stale Contract Versionへの承認を送信しない
- [ ] Domain状態遷移をUI側へ複製しない

## 検証

- [ ] Request／Approval UI Test
