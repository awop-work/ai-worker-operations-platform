# AWOP-10-08-C1: Soak・再起動・VPS容量判定

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.5、18.6、[12](../../../requirements/12-acceptance-scenarios.md) AC-23、[13](../../../requirements/13-decisions.md) B-04、B-09
- 対応AC：AC-23、20.1、Release Readiness
- 親チケット：AWOP-10-08
- 依存：AWOP-10-08-C0、AWOP-02-09、AWOP-06-09、B-04 Revision 1

## 目的

Soak、VPS再起動、Memory圧迫を実施し、B-04の固定Quotaを変えずにB-07承認済みのKAGOYA CLOUD VPS 2 GB構成の結果を記録する。2 GB不合格時は、同じKAGOYA CLOUD VPSの4 GB構成へ変更して再検証し、4 GBでも不合格または安全な変更不可ならB-07を再決定する。

## 対象

- [ ] Soak Testを実施する
- [ ] VPS再起動後整合性を確認する
- [ ] Memory圧迫を試験する
- [ ] Project単位・サービス全体のQueue／Job上限、予約安全処理、Project公平性、拒否／再試行、部分状態なしをSoakで確認する
- [ ] Heartbeat、Cancel、Lease失効、safe stop、Execution Result／Report受領の遅延・欠落・再起動後回復を確認する
- [ ] B-04のQuotaを変更せず、KAGOYA CLOUD VPSの2 GB構成と、2 GB不合格時の4 GB構成を比較する
- [ ] Project 1 GiB、添付25 MiB、構造化Artifact1 MiBのQuota超過拒否と自動削除なしを確認する
- [ ] Backup世代の3成功保持、4世代目後の最古削除、失敗時の最終成功保持を容量影響として確認する

## 受け入れ条件

- [ ] 承認済み閾値で判定する
- [ ] 容量不足をApplication分散化で隠さない
- [ ] 2 GB／必要時4 GBの実測結果からB-09のProduction上限、同時実行、予約容量、合否閾値、再試行方針をDecision Evidenceとして記録する
- [ ] B-09承認前は未測定のProduction値を固定せず、AC-23を受入済みとしない
- [ ] 不合格時は4 GB再検証のEvidenceを記録し、4 GB不合格または安全な変更不可ならB-07再決定へ戻す
- [ ] B-04固定値の変更とB-07承認済みVPS／外部Backupの実契約・Resource作成を混同しない

## 検証

- [ ] Soak／Restart／Memory Test
- [ ] Project公平性、Admission上限、予約安全処理、再起動後回復のSoak／障害Test
- [ ] B-04のQuota、Backup世代保持、失敗時保持のSoak／容量Test

## B-07反映

初期VPSはUbuntu Server 24.04 LTS、2 vCPU、2 GB memory、NVMe SSD 200 GB、日額28円、月額上限770円とする。2 GB不合格時の再検証は同じKAGOYA CLOUD VPSの4 vCPU、4 GB memory、NVMe SSD 600 GB、日額63円、月額上限1,760円に限り、B-04のQuotaを緩和しない。S3 Standard東京（`ap-northeast-1`）のBackup条件はSyntheticまたは承認済み試験条件として確認し、外部Resource作成、契約、Credential発行、Backup Data Uploadは別途明示承認まで行わない。
