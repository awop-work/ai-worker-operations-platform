# AWOP-09-10-C1: 必須Audit Event受領・Project検索認可

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.4
- 対応AC：AC-10、AC-13、AC-18、AC-20、AC-21
- 親チケット：AWOP-09-10
- 依存：AWOP-09-10-C0、AWOP-02-07

## 目的

C0のAppend-only Storeへ要件16.4の必須Eventを各Domainから受け付け、Project権限付き検索と詳細取得を提供する。

## 対象

- [ ] 認可拒否、Credential失効、Git操作、Artifact共有、Cancelを含む必須Eventを受け付ける
- [ ] Domain入力をC0共通Schemaへ正規化する
- [ ] Project権限付きのAudit検索を実装する
- [ ] Audit詳細取得で対象ProjectとEntityの存在を秘匿する
- [ ] 検索に必要なIndex利用と絞り込み条件を検証する
- [ ] Domain Event入力からSecret、Token、Raw Payloadを除外する

## 対象外

- Audit Eventの更新・削除
- 汎用BI／分析基盤
- 未決定の保持期間の独断確定

## 受け入れ条件

- [ ] 要件16.4の必須Eventを共通Schemaで追跡できる
- [ ] 他ProjectのAuditと対象Entityの存在を取得できない
- [ ] 検索・詳細取得がProject権限を必須とする
- [ ] Secret、Token、Raw Payloadを記録しない

## 検証

- [ ] 必須Eventの契約Test
- [ ] Project Scope付き検索のIntegration Test
- [ ] 他Project、未認可User、Secret／Raw Payloadの否定Test

## 実装メモ

各Domainへ独自Audit Tableを作らず、C0の共通Storeへ正規化して追記する。検索機能は初期要件に必要な絞り込みへ限定する。
