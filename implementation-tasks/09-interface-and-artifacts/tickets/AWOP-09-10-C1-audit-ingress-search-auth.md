# AWOP-09-10-C1: 必須Audit Event受領・Project検索認可

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.4、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10、AC-13、AC-18、AC-20、AC-21
- 親チケット：AWOP-09-10
- 依存：AWOP-09-10-C0、AWOP-02-07、B-04 Revision 1

## 目的

C0のAppend-only Storeへ要件16.4の必須Eventを各Domainから受け付け、Project権限付き検索と詳細取得を提供する。

## 対象

- [ ] 認可拒否、Credential失効、Git操作、Artifact共有、Cancelを含む必須Eventを受け付ける
- [ ] Domain入力をC0共通Schemaへ正規化する
- [ ] Project権限付きのAudit検索を実装する
- [ ] Audit詳細取得で対象ProjectとEntityの存在を秘匿する
- [ ] 検索に必要なIndex利用と絞り込み条件を検証する
- [ ] Domain Event入力からSecret、Token、Raw Payloadを除外する
- [ ] B-04のArtifact lifecycle Event（予定化、解除、成功、失敗、再試行）を正規化して受け付ける
- [ ] 添付本体削除後の必須MetadataとAudit EventをProject Scope付きで検索できる

## 対象外

- Audit Eventの更新・削除
- 汎用BI／分析基盤
- B-04のProject削除時Policyを変更すること
- B-07 Revision 1で承認済みの外部Provider選択を変更または追加すること
- B-07承認を根拠にした契約、購入、Account／Resource作成、Credential発行、Data Upload、外部設定変更、削除

## 受け入れ条件

- [ ] 要件16.4の必須Eventを共通Schemaで追跡できる
- [ ] 他ProjectのAuditと対象Entityの存在を取得できない
- [ ] 検索・詳細取得がProject権限を必須とする
- [ ] Secret、Token、Raw Payloadを記録しない
- [ ] B-04 lifecycle AuditをProject存続中保持し、未定義のDownload／Exportや復元UIを検索・詳細画面へ追加しない

## 検証

- [ ] 必須Eventの契約Test
- [ ] Project Scope付き検索のIntegration Test
- [ ] 他Project、未認可User、Secret／Raw Payloadの否定Test
- [ ] B-04 lifecycle Event、削除後Metadata、Project存続中保持のIntegration Test

## 実装メモ

各Domainへ独自Audit Tableを作らず、C0の共通Storeへ正規化して追記する。検索機能は初期要件に必要な絞り込みへ限定し、B-04のProject削除時Policyは別Decisionへ委ねる。B-07 Revision 1でVPS、Domain Registrar、外部Backup Providerの選択条件は承認済みであり、外部Backup先はAmazon S3 Standard東京（Region code `ap-northeast-1`）とする。C1は外部操作を実行せず、契約、Resource作成、Credential発行、Data Upload、外部設定変更をAuditへ記録または開始する場合も、対象Resource、送信Data、費用、副作用を示した個別明示承認を前提とする。
