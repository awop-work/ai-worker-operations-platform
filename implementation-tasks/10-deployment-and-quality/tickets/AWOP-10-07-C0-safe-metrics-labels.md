# AWOP-10-07-C0: 運用Metricsと秘密非記録

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18
- 対応AC：Release Readiness
- 親チケット：AWOP-10-07
- 依存：AWOP-09-10、AWOP-13-07
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/observability/operational-metrics.ts`
- `src/shared/metrics/safe-metrics.ts`
- `tests/unit/awop-10-07-c0-safe-metrics-labels.test.ts`

実装時はこのRepository相対Pathの範囲だけを変更する。既存のQueue／Task Assignment／Health／Artifact業務処理への接続をこのTicketで広げず、既存の監視手段へ渡すMetrics契約と有限Labelの安全化だけを実装する。独自Collector、Secret・Token・Artifact本文の収集、外部監視サービス接続は追加しない。

## 目的

Queue age、Heartbeat age、Retry、stale拒否、Storage使用量を秘密・高Cardinality値なしで計測する。

## 対象

- [x] 必須Metricsを実装する
- [x] Secret／Token／確認Code／Artifact本文をLabel・Logへ記録しない
- [x] 高Cardinality値をMetric Labelから除く

## 受け入れ条件

- [x] 公開阻害障害に必要な指標を取得できる
- [x] Secretを記録しない
- [x] 独自Collectorを作らない

## 検証

- [x] Metric発火／Secret非記録Test

## Coordinator受入記録（2026-09-14）

attempt-02のReport／Summaryと実差分を確認し、変更が本TicketのWrite Scope内に限定されていることを照合した。Coordinator側でC0専用Unit Test 4/4を実行し、Workerの対象ESLint、`safe-metrics.ts`のStrict TypeScript compile、in-memory sink smoke test、`git diff --check`成功を確認した。5種類の運用Metrics、有限でRepository管理のLabel、Secret・Token・Artifact本文を受け付けない境界、独自Collectorと保持Stateを追加していないことを確認した。control-plane全体TypeScript検査は`@awop/protocol`宣言不足の環境制約が残るが、C0対象の検証失敗ではないため、C0を受入しTicketをDONEとした。
