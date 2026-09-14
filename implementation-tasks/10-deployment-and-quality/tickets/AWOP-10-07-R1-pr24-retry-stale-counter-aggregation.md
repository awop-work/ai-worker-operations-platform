# AWOP-10-07-R1: PR #24 Retry／Stale累積カウンタ契約と閾値Test

- 状態：BACKLOG
- 優先度：P1
- 見積もり：3人日（親AWOP-10-07の標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[10 DeploymentとQuality](../../../requirements/10-deployment-and-quality.md) §18.2、§18.6
- 対応AC：AWOP-10-07のMetrics／Alert、秘密非記録、Release Readiness
- 親チケット：AWOP-10-07
- 対象Ticket：AWOP-10-07-C0、AWOP-10-07-C1
- 対象PR：#24のレビュー指摘を実装するPR #25
- 依存：AWOP-10-07-C0、AWOP-10-07-C1、AWOP-13-07、PR #24レビュー指摘
- 所有Repository：`awop-control-plane`

## 目的

Retryとstale拒否のイベントを単発の増分値として扱うのか、Alert評価へ渡す累積値として扱うのかを開発用の契約として明確にする。同じ集計系列で`count=1`のイベントを3回受けたとき、承認済み閾値3のAlert評価へ累積値3を渡せることを、実監視経路へ接続せずに検証できるようにする。

## Write Scope

- `src/control-server/observability/operational-counter-aggregation.ts`（既存の安全な運用Metrics信号を、明示された集計系列内で累積値へ畳み込む純粋な開発用境界）
- `src/control-server/observability/operational-alerts.ts`（累積値を入力する閾値評価境界の型または最小契約変更だけを許可する。既存Sinkへの接続は行わない）
- `tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts`（累積カウンタ入力契約へ既存C1のcounter回帰Testを合わせる。C1の製品責務は変更しない）
- `tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts`
- `implementation-tasks/summaries/AWOP-10-07-R1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

実装時はこのRepository相対Pathの範囲だけを変更する。既存のQueue、Heartbeat、Retry、stale拒否、Storage業務処理への接続、既存の監視Sink、外部Alertサービス、DB／Migration、Alert配送、Runbook本文・Catalogは変更・追加しない。Production用の閾値、集計期間、保持期間を未承認のまま固定しない。Secret、Token、確認Code、Artifact本文、高Cardinality値をTest入力・Label・Logへ追加しない。

## 対象

- [ ] Retryとstale拒否について、イベント増分値とAlert評価へ渡す累積値を別の契約として表現する
- [ ] 明示された集計系列の境界を越えて値を混ぜず、暗黙のGlobal Counterを作らない
- [ ] 累積値を既存の承認済み閾値評価へ渡す開発用境界を実装する
- [ ] C0の安全なLabel制約とC1の承認済み閾値Version・fail-closed条件を維持する

## 対象外

- Queue、Heartbeat、Retry、stale拒否、Storage業務処理の実Call Site接続
- 既存Monitoring Sinkまたは外部Alertサービスへの接続
- DB、永続Counter、再起動後のCounter復元、Retention、分散Counter
- Productionの閾値、集計期間、Reset時刻、容量値の独断決定
- Runbook本文、Catalog、Route、Alert配送

## 受け入れ条件

- [ ] 増分値と累積値の意味が型または明示的な契約で区別され、単発増分を累積値として誤ってAlert評価へ渡さない
- [ ] 同じ集計系列でRetryの`1 + 1 + 1`を累積し、承認済み閾値3へ到達したときだけAlert評価が阻害Alertを返す
- [ ] 同じ集計系列でstale拒否の`1 + 1 + 1`を累積し、承認済み閾値3へ到達したときだけAlert評価が阻害Alertを返す
- [ ] `1 + 1`では閾値3に到達せず、異なる集計系列の値が相互に加算されない
- [ ] 未設定・未承認・不整合な閾値Versionは既存C1と同じくfail-closedで拒否し、Production数値をDefaultへ埋め込まない
- [ ] Secret、Token、確認Code、Artifact本文、高Cardinality値を集計Key、Label、Log、Errorへ含めない
- [ ] 本番業務処理、監視Sink、外部Serviceへ接続せず、変更がWrite Scope内に限定される

## 検証

- [ ] Retryの複数増分と閾値3のUnit Test
- [ ] stale拒否の複数増分と閾値3のUnit Test
- [ ] 閾値未到達、異なる集計系列、空入力、不正な増分値の否定Test
- [ ] 未承認Version、不整合Threshold、Secret非記録の回帰Test
- [ ] 対象PathのTypeScript検査、対象Lint、`git diff --check`

## 実装メモ

既存の運用Metrics信号と有限Labelを再利用し、独自Collectorや永続状態を追加しない。集計系列の境界は呼出し側から明示的に受け取り、Productionの時間窓・Reset・保持・重複排除方式はこのTicketで決めない。既存C1の閾値評価は、累積値を入力として受け取る契約を維持する。本番の業務Call Site、Monitoring Sink、Counter保持へ接続する作業は別の正式Follow-upとする。

## PR #25レビュー範囲補正

PR #25では、Retry／staleのraw counterを`evaluate()`へ渡せず、累積値だけを`evaluateCumulative()`へ渡す境界を追加した。既存C1 Testは変更前のraw counter入力をAlert評価する期待値を持つため、同じ契約変更の回帰を維持する目的で`tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts`をWrite Scopeへ追加する。これはTest契約の更新だけであり、C1の製品実装、業務Call Site、監視Sink、外部Service、Production値の決定をR1へ移管しない。
