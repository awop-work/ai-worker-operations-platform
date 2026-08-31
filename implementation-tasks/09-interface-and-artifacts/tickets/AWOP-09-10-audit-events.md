# AWOP-09-10: Audit Event、検索、認可

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：10人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.4、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10、AC-13、AC-18、AC-20、AC-21
- 依存：AWOP-13-07、AWOP-02-07、B-04 Revision 1

## 目的

重要な状態変更と外部書き込みを、一つの共通Schemaで追跡し、B-04で承認されたArtifact lifecycleのAuditをProject存続中保持できるようにする。

## Write Scope

- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-10-R1-dependency-cycle-review.md`
- `implementation-tasks/summaries/AWOP-09-10-R1/`
- `.agents/coordination/coordinator.md`のTicket番号依存npm script禁止規則だけ
- `.agents/skills/awop-ticket-delivery/references/validation-ownership.md`の同規則だけ

このScopeは受入済み依存レビューのCoordinator統合記録に限り、親Ticket自体をWorkerへdispatchするためのProduct実装Scopeではない。

## 対象

- [ ] Event ID、Project、Actor、Subject、Task、Execution、Operation、結果、時刻を保存する
- [ ] 要件16.4の必須Eventを各Domainから受け付ける
- [ ] B-04の削除予定化、予定解除、削除成功、削除失敗、削除再試行をAuditへ追記する
- [ ] 添付本体削除後もArtifact ID、種別、容量、Hash、作成者、作成日時、削除日時、削除理由をAuditと関連Metadataで追跡する
- [ ] Project権限付きの検索と詳細表示を実装する

## 対象外

- 汎用BI基盤
- B-04で承認済みのArtifact lifecycleを変更すること
- B-07 Revision 1で承認済みの外部Provider選択を変更または追加すること
- B-07承認を根拠にした契約、購入、Account／Resource作成、Credential発行、Data Upload、外部設定変更、削除

## 受け入れ条件

- [ ] 認可拒否、Credential失効、Git操作、Artifact共有、Cancelを追跡できる
- [ ] Audit Eventを通常の更新APIで上書きできない
- [ ] 他ProjectのAuditと対象Entityの存在を取得できない
- [ ] B-04のArtifact lifecycle AuditをProject存続中に自動削除しない

## 検証

- [ ] 必須Eventの契約Test
- [ ] Append-onlyとProject ScopeのIntegration Test
- [ ] SecretとRaw Payloadの非記録Test
- [ ] B-04 lifecycle Auditの予定化、解除、成功、失敗、再試行と削除後MetadataのTest

## 実装メモ

初期リリースはPostgreSQLの追記Tableと必要なIndexに限定する。B-04のProject削除時の保持・消去は別Decisionとする。B-07 Revision 1でVPS、Domain Registrar、外部Backup Providerの選択条件は承認済みであり、外部Backup先はAmazon S3 Standard東京（Region code `ap-northeast-1`）とする。B-07承認は契約、Resource作成、Credential発行、Data Upload、外部設定変更の実行許可を含まないため、これらは対象Resource、送信Data、費用、副作用を示した個別明示承認後にだけ実施する。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-10-C0](./AWOP-09-10-C0-audit-event-append-only-store.md) | 5 | AWOP-13-07、AWOP-13-15、AWOP-02-07-D0 | IN_PROGRESS |
| [AWOP-09-10-C1](./AWOP-09-10-C1-audit-ingress-search-auth.md) | 5 | C0、AWOP-02-07 | TODO |

合計10人日。C0で共通Audit SchemaとAppend-only Storeを固定し、C1で必須Domain Event、Project権限付き検索、詳細取得を接続する。
