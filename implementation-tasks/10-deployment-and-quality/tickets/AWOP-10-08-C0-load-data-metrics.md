# AWOP-10-08-C0: 公開ベータLoad Dataと計測

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.5、18.6、[12](../../../requirements/12-acceptance-scenarios.md) AC-23、[13](../../../requirements/13-decisions.md) B-04、B-09
- 対応AC：AC-23、20.1、Release Readiness
- 親チケット：AWOP-10-08
- 依存：AWOP-10-01、AWOP-13-07、AWOP-13-20、AWOP-02-09、AWOP-06-09、B-04 Revision 1

## 目的

承認済みB-04のProject 1 GiB、添付25 MiB、構造化Artifact1 MiBを入力に、公開ベータ容量のUser、Project、Runner、Task、Map、Artifactデータを生成し、API、Heartbeat、Queue、DB、Disk、Memoryと、Project単位・サービス全体のAdmission、予約安全処理、Project公平性を計測する。

## 対象

- [ ] Test Dataを生成する
- [ ] 必須Resourceを計測する
- [ ] 複数ProjectのRunnable／高負荷Job Queue、同時実行、上限拒否、理由Code、再試行時刻、Scheduler公平性の合成Load Dataを生成する
- [ ] Heartbeat、Cancel、Lease失効、safe stop、Execution Result／Report受領の予約容量または分離Queueの遅延と欠落を計測する
- [ ] 承認済み容量／閾値を入力として扱う
- [ ] Quota超過時の新規保存拒否、自動削除なし、必須Artifact未保存Taskの未完了を計測する
- [ ] 完全Diff、Raw Log、Build Artifact、未加工SessionをQuota／Backup対象外として扱う

## 受け入れ条件

- [ ] 数値要件を独断決定しない
- [ ] Runner起動だけで重い解析を始めない
- [ ] 容量判定に必要な観測値を取得できる
- [ ] 高負荷Projectが他Projectの候補を飢餓状態にしないこと、Queue上限で部分状態を残さないことを観測できる
- [ ] B-04の3種類のQuota境界と拒否結果を同じTest Dataから再現できる
- [ ] B-09のProduction値を独断で決定せず、2 GB／4 GB判定へ渡す観測値を記録する

## 検証

- [ ] Load Test
- [ ] Project公平性、Admission上限、予約安全処理、拒否／再試行の計測Test
- [ ] B-04のQuota拒否と対象外Dataの否定Test
