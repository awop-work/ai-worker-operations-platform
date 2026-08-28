# AWOP-10-07-C0: 運用Metricsと秘密非記録

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18
- 対応AC：Release Readiness
- 親チケット：AWOP-10-07
- 依存：AWOP-09-10、AWOP-13-07

## 目的

Queue age、Heartbeat age、Retry、stale拒否、Storage使用量を秘密・高Cardinality値なしで計測する。

## 対象

- [ ] 必須Metricsを実装する
- [ ] Secret／Token／確認Code／Artifact本文をLabel・Logへ記録しない
- [ ] 高Cardinality値をMetric Labelから除く

## 受け入れ条件

- [ ] 公開阻害障害に必要な指標を取得できる
- [ ] Secretを記録しない
- [ ] 独自Collectorを作らない

## 検証

- [ ] Metric発火／Secret非記録Test
