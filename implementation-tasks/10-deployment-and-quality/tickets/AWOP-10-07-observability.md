# AWOP-10-07: Metrics、Alert、秘密非記録

- 状態：TODO
- 優先度：P0
- 見積もり：7人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18
- 対応AC：Release Readiness
- 依存：AWOP-09-10、AWOP-13-07

## 目的

停止、遅延、再送、認可拒否、Storage異常を公開ベータ運用者が検出できるようにする。

## 対象

- [ ] Queue age、Heartbeat age、Retry、stale拒否、Storage使用量を計測する
- [ ] 承認済み閾値でAlertを発行する
- [ ] LogとMetric LabelからSecretと高Cardinality値を除く

## 対象外

- 独自監視Platform
- Product Analytics

## 受け入れ条件

- [ ] 主要な公開阻害障害をAlertから識別できる
- [ ] Alertから該当技術Runbookへ到達できる
- [ ] Token、メール確認Code、Artifact本文を記録しない

## 検証

- [ ] Metric発火Test
- [ ] Alert閾値Test
- [ ] Secret非記録Test

## 実装メモ

VPS構成で扱える既存の監視手段を使い、独自Collectorを作らない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-07-C0](./AWOP-10-07-C0-safe-metrics-labels.md) | 4 | 親の先行依存 | TODO |
| [AWOP-10-07-C1](./AWOP-10-07-C1-alert-runbook-thresholds.md) | 3 | C0 | TODO |

合計7人日。C0→C1の順で進める。
