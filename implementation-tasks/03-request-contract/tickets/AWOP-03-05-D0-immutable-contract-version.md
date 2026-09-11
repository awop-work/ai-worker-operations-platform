# AWOP-03-05-D0: 不可変Contract Version Store

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/03-request-contract.md` 6.3、6.5、`requirements/13-decisions.md` A-16
- 対応AC：AC-01
- 親チケット：AWOP-03-05
- 依存：AWOP-03-01、AWOP-03-04、AWOP-02-07

## 目的

Task Contract Rootと不可変Versionを分離し、承認対象の内容、作成者、時刻、Digestを追記型で保存する。

## 対象

- [x] Contract Rootと不可変Contract Versionを分離する
- [x] Version番号、作成者、作成日時、内容Digestを保存する
- [x] 新しい内容を既存Version上書きではなく新Versionとして追加する
- [x] 承認済みを含む既存Versionの更新・削除を拒否する
- [x] Version内容とDigestの整合を検証する
- [x] 最新の承認待ちVersionを識別できるRead契約を提供する

## 対象外

- Requester ApprovalとAPPROVED Transaction
- Human Gate、承認画面、Runner、Map、Cancel、横断E2E

## 受け入れ条件

- [x] 既存Versionを変更せず新しい内容は新Versionになる
- [x] Version番号、作成者、作成日時、内容Digestを確認できる
- [x] 承認済みVersionを更新・削除できない
- [x] 最新の承認待ちVersionを一意に識別できる

## 検証

- [x] Unit Test：Version採番、Digest、追記
- [x] DB Integration Test：更新・削除拒否、同時Version作成

## 実装メモ

汎用文書Version管理を作らず、Task Contract専用の追記型Version Storeに限定する。D1がRequester ApprovalとRequest遷移を同一Transactionへ接続する。

## Coordinator受入記録（2026-09-11）

- `awop-control-plane` のPR #4はhead `c316cef`からmerge commit `a490341`として`main`へ統合済みであり、現在のRuntime `main`（`b32fc9e`）にも含まれる。
- PR #4にはVersion Store本体、D0 Unit／DB Integration Testが含まれ、CI run `34532029094`の通常checkと`AWOP-03-05 D0/D1 database integration gate`が成功した。
- AWOP-03-01、AWOP-03-04、AWOP-02-07はいずれもDONEで、D0の対象、受入条件、Unit／DB Integration検証をマージ済み成果と突合した。
