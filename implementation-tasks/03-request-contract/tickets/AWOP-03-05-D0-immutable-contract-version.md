# AWOP-03-05-D0: 不可変Contract Version Store

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/03-request-contract.md` 6.3、6.5、`requirements/13-decisions.md` A-16
- 対応AC：AC-01
- 親チケット：AWOP-03-05
- 依存：AWOP-03-01、AWOP-03-04、AWOP-02-07

## 目的

Task Contract Rootと不可変Versionを分離し、承認対象の内容、作成者、時刻、Digestを追記型で保存する。

## 対象

- [ ] Contract Rootと不可変Contract Versionを分離する
- [ ] Version番号、作成者、作成日時、内容Digestを保存する
- [ ] 新しい内容を既存Version上書きではなく新Versionとして追加する
- [ ] 承認済みを含む既存Versionの更新・削除を拒否する
- [ ] Version内容とDigestの整合を検証する
- [ ] 最新の承認待ちVersionを識別できるRead契約を提供する

## 対象外

- Requester ApprovalとAPPROVED Transaction
- Human Gate、承認画面、Runner、Map、Cancel、横断E2E

## 受け入れ条件

- [ ] 既存Versionを変更せず新しい内容は新Versionになる
- [ ] Version番号、作成者、作成日時、内容Digestを確認できる
- [ ] 承認済みVersionを更新・削除できない
- [ ] 最新の承認待ちVersionを一意に識別できる

## 検証

- [ ] Unit Test：Version採番、Digest、追記
- [ ] DB Integration Test：更新・削除拒否、同時Version作成

## 実装メモ

汎用文書Version管理を作らず、Task Contract専用の追記型Version Storeに限定する。D1がRequester ApprovalとRequest遷移を同一Transactionへ接続する。
