# AWOP-09-10: Audit Event、検索、認可

- 状態：TODO
- 優先度：P0
- 見積もり：10人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.4
- 対応AC：AC-10、AC-13、AC-18、AC-20、AC-21
- 依存：AWOP-13-07、AWOP-02-07

## 目的

重要な状態変更と外部書き込みを、一つの共通Schemaで追跡できるようにする。

## 対象

- [ ] Event ID、Project、Actor、Subject、Task、Execution、Operation、結果、時刻を保存する
- [ ] 要件16.4の必須Eventを各Domainから受け付ける
- [ ] Project権限付きの検索と詳細表示を実装する

## 対象外

- 汎用BI基盤
- 未決定の保持期間を独断で固定すること

## 受け入れ条件

- [ ] 認可拒否、Credential失効、Git操作、Artifact共有、Cancelを追跡できる
- [ ] Audit Eventを通常の更新APIで上書きできない
- [ ] 他ProjectのAuditと対象Entityの存在を取得できない

## 検証

- [ ] 必須Eventの契約Test
- [ ] Append-onlyとProject ScopeのIntegration Test
- [ ] SecretとRaw Payloadの非記録Test

## 実装メモ

初期リリースはPostgreSQLの追記Tableと必要なIndexに限定する。
