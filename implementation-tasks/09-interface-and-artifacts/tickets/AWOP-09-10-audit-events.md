# AWOP-09-10: Audit Event、検索、認可

- 状態：DONE
- 優先度：P0
- 見積もり：10人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.4、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10、AC-13、AC-18、AC-20、AC-21
- 依存：AWOP-13-07、AWOP-02-07、B-04 Revision 1

## 目的

重要な状態変更と外部書き込みを、一つの共通Schemaで追跡し、B-04で承認されたArtifact lifecycleのAuditをProject存続中保持できるようにする。

## Write Scope

- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-10-R1-dependency-cycle-review.md`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-10-R1/`
- `.agents/coordination/coordinator.md`のTicket番号依存npm script禁止規則だけ
- `.agents/skills/awop-ticket-delivery/references/validation-ownership.md`の同規則だけ

このScopeは受入済み依存レビューのCoordinator統合記録に限り、親Ticket自体をWorkerへdispatchするためのProduct実装Scopeではない。

## 対象

- [x] Event ID、Project、Actor、Subject、Task、Execution、Operation、結果、時刻を保存する
- [x] 要件16.4の必須Eventを各Domainから受け付ける
- [x] B-04の削除予定化、予定解除、削除成功、削除失敗、削除再試行をAuditへ追記する
- [x] 添付本体削除後もArtifact ID、種別、容量、Hash、作成者、作成日時、削除日時、削除理由をAuditと関連Metadataで追跡する
- [x] Project権限付きの検索と詳細表示を実装する

## 対象外

- 汎用BI基盤
- B-04で承認済みのArtifact lifecycleを変更すること
- B-07 Revision 1で承認済みの外部Provider選択を変更または追加すること
- B-07承認を根拠にした契約、購入、Account／Resource作成、Credential発行、Data Upload、外部設定変更、削除

## 受け入れ条件

- [x] 認可拒否、Credential失効、Git操作、Artifact共有、Cancelを追跡できる
- [x] Audit Eventを通常の更新APIで上書きできない
- [x] 他ProjectのAuditと対象Entityの存在を取得できない
- [x] B-04のArtifact lifecycle AuditをProject存続中に自動削除しない

## 検証

- [x] 必須Eventの契約Test
- [x] Append-onlyとProject ScopeのIntegration Test
- [x] SecretとRaw Payloadの非記録Test
- [x] B-04 lifecycle Auditの予定化、解除、成功、失敗、再試行と削除後MetadataのTest

## 実装メモ

初期リリースはPostgreSQLの追記Tableと必要なIndexに限定する。B-04のProject削除時の保持・消去は別Decisionとする。B-07 Revision 1でVPS、Domain Registrar、外部Backup Providerの選択条件は承認済みであり、外部Backup先はAmazon S3 Standard東京（Region code `ap-northeast-1`）とする。B-07承認は契約、Resource作成、Credential発行、Data Upload、外部設定変更の実行許可を含まないため、これらは対象Resource、送信Data、費用、副作用を示した個別明示承認後にだけ実施する。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-10-C0](./AWOP-09-10-C0-audit-event-append-only-store.md) | 5 | AWOP-13-07、AWOP-13-15、AWOP-02-07-D0 | DONE |
| ~~[AWOP-09-10-C1](./AWOP-09-10-C1-audit-ingress-search-auth.md)~~ | 5 | C0、AWOP-02-07 | DONE |

合計10人日。C0で共通Audit SchemaとAppend-only Storeを固定し、C1で必須Domain Event、Project権限付き検索、詳細取得を接続する。

## Coordinator受入Evidence（2026-09-08）

- C0、C1、R1の正式TicketとSummary、実差分を確認した。関連実装コミット`239e442`／`824805c`は現行`main`の祖先であり、未解決Blockerはない。
- C0で共通Schema、Project Scope必須、Append-only Store、Invite分類、B-04 lifecycle Metadataと専用Migrationを確認した。C1で必須Event Ingress、Project権限付き検索／詳細、非公開Request／Contractの存在秘匿、Secret／Raw Payload非記録を確認した。
- 現行`main`で契約Unit 6件、Store Unit 4件、Ingress Unit 3件、Query Unit 7件、Ingress／検索Integration 6件が成功した。専用`awop_test`のMigration／Append／Rollback／同時Sequence／UPDATE・DELETE拒否Integration 6件は、既存Coordinator Reviewで失敗・Skipなしを確認済みである。`npm run typecheck:web`、対象ESLint、`git diff --check`も成功した。
- 受入済みAWOP-02-07-D0／D1契約、AWOP-13-07、B-04 Revision 1を依存Evidenceとして確認し、AWOP-02-07親の集約Acceptanceを本Ticketの完了条件には含めない方針を適用した。
