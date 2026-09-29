# AWOP-10-08: 負荷境界のコード検証

- 状態：DONE
- 優先度：P0
- 見積もり：8人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.5、18.6、[12](../../../requirements/12-acceptance-scenarios.md) AC-23、[13](../../../requirements/13-decisions.md) B-04、B-09
- 対応AC：AC-10、AC-17、AC-23、20.1（コード契約）。Release ReadinessのB-09 Gateは別途維持
- 依存：AWOP-10-01、AWOP-13-07、AWOP-13-20、AWOP-02-09、AWOP-06-09、B-04 Revision 2

## 目的

承認済みB-04のArtifact QuotaとProject公平な負荷境界を、合成Data・自動Test・専用DatabaseのIntegration Testで検証する。運用担当は2026-09-29に実VPSの容量実測を受け入れ条件から撤回し、コード検証で親Ticketを完了する方針を明示した。2 GB構成の容量合否とB-09のProduction値は本Ticketで決めない。

## 対象

- [x] User、Project、Runner、Task、Map、Artifactの合成Test Dataを用意する
- [x] 専用Databaseと試験用RouteでQueue Admission、認証付きRunner操作、安全処理を非Skipで検証する
- [x] Project単位・サービス全体の上限拒否、理由Code・再試行時刻、予約安全容量、Project公平Schedulerと部分状態なしを検証する
- [x] Heartbeat、Cancel、Lease失効、safe stop、Result／Report受領のコード経路を確認する
- [x] Project合計1 GiB、確認済み添付1件25 MiB、構造化Artifact1件1 MiBの保存拒否と自動削除なしを検証する
- [x] 完全Diff、Raw Log、Build Artifact、未加工SessionをQuota／Backup対象外として確認する
- [x] Backupの12時間周期、5成功世代保持、6世代目後の最古削除、失敗時の最終成功保持を既存Testで確認する

## 対象外

- 数値要件の独断決定
- 将来の大規模負荷を先取りした分散化
- 実VPSのLoad／Soak、再起動、Memory圧迫、2 GB／4 GBの容量合否、Production上限の決定

## 受け入れ条件

- [x] Project公平性、Admission上限、予約安全処理、拒否／再試行、部分状態なしをコードと専用DBのTestで確認できる
- [x] B-04のQuota超過で新規保存を拒否し、完了必須Artifactを保存できないTaskを完了扱いにしない
- [x] Runner起動だけで重い解析を始めない
- [x] B-09承認前にProductionの上限、同時実行数、予約容量、待機・再試行値や2 GB容量合否を推測で確定しない

## 検証

- [x] 専用DBを使う対象Testの非Skip成功とSchema Cleanup
- [x] Project公平性、Admission上限、予約安全処理、拒否／再試行、部分状態なしの対象Test
- [x] B-04のQuota境界、拒否、自動削除なし、Backup対象外と世代保持の対象Test

## 実装メモ

容量不足をApplicationの複雑化で隠さず、B-04の固定QuotaとB-07で承認したVPS構成を分けて記録する。2 GBの初期構成はUbuntu Server 26.04 LTS、2 vCPU、2 GB memory、NVMe SSD 200 GB、日額28円、月額上限770円であり、Application、PostgreSQL、Artifact VolumeのData配置国は日本とする。本Ticketの短時間・隔離DBの観測値を、この構成の容量合否へ読み替えない。

Backupの5成功世代保持と失敗時保持は既存の自動Testで検証する。Amazon S3 Standard東京（`ap-northeast-1`）の外部Resource、Account、Credential、Backup Dataの作成・Uploadは本Ticketの対象外とする。B-07の承認値と実際の契約・Resource操作は分離する。

Project公平性、予約安全容量、サービス／Project上限、拒否理由・再試行時刻のProduction値は、B-09承認の後だけRelease Readinessへ反映する。AWOP-10-08のDONEはB-09承認や2 GB構成の容量合格を意味しない。後に容量不足が判明した場合はB-07の条件に従う。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-08-C0](./AWOP-10-08-C0-load-data-metrics.md) | 4 | 親の先行依存 | DONE |
| [AWOP-10-08-C1](./AWOP-10-08-C1-soak-capacity-decision.md) | 4 | C0の固定済みContractからTestを先行、コード受入はC0後 | DONE |

合計8人日。C0→C1の順でコードEvidenceを確認し、B-09のProduction判断は別Gateに保持する。

## Coordinator受入照合（2026-09-29）

C0とC1をそれぞれReport、実差分、受け入れ条件、対象Typecheck・Lint、専用DB非Skip Test、既存Backup Testの成功記録で照合して`DONE`へ受け入れた。合成Dataは`scripts/load/synthetic-load-data.ts`にUser／Project／Runner／Task／Map／Artifactを含み、C0の試験用Routeと隔離SchemaでQueue・Quota・安全操作を確認した。C1は既存のController再起動回復とAWOP-10-03-R6のBackup保持Testを照合した。受け入れはコード契約に限定し、実VPSでの長時間負荷・再起動・2 GB／4 GB容量合否を確認したものではない。B-09のProduction閾値判断は別Gateとして残す。
