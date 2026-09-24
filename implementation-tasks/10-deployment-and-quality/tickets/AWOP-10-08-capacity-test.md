# AWOP-10-08: Load、Soak、2GB構成判定

- 状態：TODO
- 優先度：P0
- 見積もり：8人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.5、18.6、[12](../../../requirements/12-acceptance-scenarios.md) AC-23、[13](../../../requirements/13-decisions.md) B-04、B-09
- 対応AC：AC-10、AC-17、AC-23、20.1、Release Readiness
- 依存：AWOP-10-01、AWOP-13-07、AWOP-13-20、AWOP-02-09、AWOP-06-09、B-04 Revision 2

## 目的

承認済みB-04のArtifact Quotaを含む公開ベータ容量で、B-07承認済みのKAGOYA CLOUD VPS 2 GB構成とRunnerの負荷が合格範囲に収まるか判断する。2 GB構成の採否、4 GB再検証、外部Backupの実送信はB-07の承認境界と個別承認に従う。

## 対象

- [ ] User、Project、Runner、Task、Map、ArtifactのTest Dataを生成する
- [ ] API、Heartbeat、Queue、DB、Disk、Memoryを計測する
- [ ] Project単位・サービス全体のRunnable／高負荷Job Queue上限、同時実行、予約安全容量、拒否理由・再試行時刻、Project公平Schedulerを計測する
- [ ] 高負荷Projectが他Projectを飢餓状態にしないこと、Heartbeat、Cancel、Lease失効、safe stop、Result／Report受領が高負荷処理より先に進むことを計測する
- [ ] Soak TestとVPS再起動後の整合性確認を行う
- [ ] Project合計1 GiB、確認済み添付1件25 MiB、構造化Artifact1件1 MiBの保存拒否と自動削除なしを計測する
- [ ] 完全Diff、Raw Log、Build Artifact、未加工SessionをQuota／Backup対象外として計測範囲から除外する

## 対象外

- 数値要件の独断決定
- 将来の大規模負荷を先取りした分散化

## 受け入れ条件

- [ ] 承認済み容量と閾値で結果を判定できる
- [ ] B-04のQuota超過で新規保存を拒否し、完了必須Artifactを保存できないTaskを完了扱いにしない
- [ ] 2 GBが不合格なら、B-04のQuotaを変えず、同じKAGOYA CLOUD VPSの4 vCPU、4 GB memory、NVMe SSD 600 GB、日額63円、月額上限1,760円へ変更して再検証する
- [ ] 4 GBでも不合格、または同一Instanceを安全に変更できない場合は、B-07を`OPEN`へ戻して再決定する
- [ ] Runner起動だけで重い解析を始めない
- [ ] B-09承認前にProductionの上限、同時実行数、予約容量、待機・再試行値を推測で確定しない
- [ ] 2 GB／必要時4 GBの実測Evidenceから、B-09の合否閾値とProduction判定を記録する

## 検証

- [ ] Load Test
- [ ] Soak Test
- [ ] 再起動とMemory圧迫のTest
- [ ] Project公平性、Admission上限、予約安全処理、拒否／再試行、部分状態なしのLoad／Soak Test
- [ ] B-04のQuota境界、拒否、自動削除なし、Backup対象外のLoad／Soak Test

## 実装メモ

容量不足をApplicationの複雑化で隠さず、B-04の固定QuotaとB-07で承認したVPS構成を分けて記録する。2 GBの初期構成はUbuntu Server 24.04 LTS、2 vCPU、2 GB memory、NVMe SSD 200 GB、日額28円、月額上限770円であり、Application、PostgreSQL、Artifact VolumeのData配置国は日本とする。まず実測値をEvidence化する。

Capacity試験ではAmazon S3 Standard東京（`ap-northeast-1`）のBlock Public Access、SSE-S3、TLS、最小権限IAM、既存Application側AES-256-GCM送信前暗号化、5成功世代保持も測定対象とするが、外部Resource、Account、Credential、Backup Dataの作成・Uploadは行わない。B-07の承認値と実際の契約・Resource操作は分離する。

Project公平性、予約安全容量、サービス／Project上限、拒否理由・再試行時刻のProduction値は、AWOP-10-08-C0／C1の実測とB-09承認の後だけRelease Readinessへ反映する。容量不足を理由に分散化やProject境界を追加せず、2 GB不合格時はB-07に従って4 GBを再検証する。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-08-C0](./AWOP-10-08-C0-load-data-metrics.md) | 4 | 親の先行依存 | TODO |
| [AWOP-10-08-C1](./AWOP-10-08-C1-soak-capacity-decision.md) | 4 | C0 | TODO |

合計8人日。C0→C1の順で進め、容量不足をApplication複雑化で隠さない。
