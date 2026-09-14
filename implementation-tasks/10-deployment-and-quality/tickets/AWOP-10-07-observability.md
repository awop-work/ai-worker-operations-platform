# AWOP-10-07: Metrics、Alert、秘密非記録

- 状態：DONE
- 優先度：P0
- 見積もり：7人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18
- 対応AC：Release Readiness
- 依存：AWOP-09-10、AWOP-13-07

## 目的

停止、遅延、再送、認可拒否、Storage異常を公開ベータ運用者が検出できるようにする。

## 対象

- [x] Queue age、Heartbeat age、Retry、stale拒否、Storage使用量を計測する
- [x] 承認済み閾値でAlertを発行する
- [x] LogとMetric LabelからSecretと高Cardinality値を除く

## 対象外

- 独自監視Platform
- Product Analytics

## 受け入れ条件

- [x] 主要な公開阻害障害をAlertから識別できる
- [x] Alertから該当技術Runbookへ到達できる
- [x] Token、メール確認Code、Artifact本文を記録しない

## 検証

- [x] Metric発火Test
- [x] Alert閾値Test
- [x] Secret非記録Test

## 実装メモ

VPS構成で扱える既存の監視手段を使い、独自Collectorを作らない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-07-C0](./AWOP-10-07-C0-safe-metrics-labels.md) | 4 | 親の先行依存 | DONE |
| [AWOP-10-07-C1](./AWOP-10-07-C1-alert-runbook-thresholds.md) | 3 | C0 | DONE |

合計7人日。C0→C1の順で進める。

## PR #24レビュー追補

PR #24のレビューで、Retry／stale拒否の各`count=1`を単発Sampleのまま閾値へ比較すると、3回のイベントが承認済み閾値3へ到達しない点を確認した。これはC0／C1の本番接続を追加する修正ではなく、開発時に増分値と累積値を区別して検証する契約不足であるため、[AWOP-10-07-R1](./AWOP-10-07-R1-pr24-retry-stale-counter-aggregation.md)へ分離する。R1は親AWOP-10-07の標準7人日へ二重計上せず、実監視Sink、業務Call Site、外部Alert接続、Productionの集計期間・閾値は対象外とする。R1の実装開始前にPR #24の変更Pathとの競合がないことを確認する。

R1の開発用累積カウンタ契約・閾値Testは、C0／C1／AWOP-13-07、PR #24のMerge後に初回実装し、変更Path、AC、局所ValidationをCoordinatorが確認して受入れた。PR #25のレビューでAlert API境界にraw counterが累積集計を迂回できる不備が見つかったため、同じR1で修正し、CIを含む再受入条件を確認した。Productionの業務Call Site、監視Sink、外部Alert接続、集計期間・保持・Resetの決定は別の後続Ticketとして残す。

## Coordinator受入記録（初回実装、2026-09-14）

C0／C1のReport、Summary、実差分、専用Unit Testを突合し、C0の5種類の安全な運用MetricsとC1の5種類のAlert分類・技術Runbook参照が、親TicketのMetrics、Alert、秘密非記録の対象とAcceptance Criteriaを網羅していることを確認した。C0専用Unit Test 4/4、C1専用Unit Test 4/4、各Scoped TypeScript検査、対象ESLint、in-memory sink／Alert sink smoke、`git diff --check`成功を確認した。承認済みVersionなし・不整合閾値をfail-closedとし、未承認のProduction数値、Secret・Token・確認Code・Artifact本文、独自Collector、外部監視接続を追加していない。Runbook本文はAWOP-10-09の責務として参照契約と分離されている。全子TicketがDONEで親ACを満たしたため、AWOP-10-07をDONEとして受入する。control-plane全体TypeScript検査に残る`@awop/protocol`型宣言不足は実行環境の未解決事項であり、C0／C1固有の失敗ではない。

## PR #25レビュー修正の再開（2026-09-14）

PR #25のレビュー指摘は、R1の累積カウンタ契約が既存C1のraw counter入口で迂回できるという、親のAlert整合性に関わる必須修正である。R1を再受入れするまで親AWOP-10-07も`IN_PROGRESS`とし、修正後のPR CIとAcceptance Evidenceを確認してから再度`DONE`へ更新する。Production接続・外部Alert・集計期間・保持・Resetは今回も対象外とする。

## Coordinator受入記録（PR #25レビュー修正、2026-09-14）

PR #25 Head `655839b`で、Retry／staleのraw counterを`evaluate()`から拒否し、累積値だけを`evaluateCumulative()`へ通す境界修正と、既存C1／R1回帰Testの更新を確認した。R1の再受入記録、対象TypeScript／ESLint／Build／専用Test 14/14、`git diff --check`、CI run `34817166558`の通常チェック・全必須DBゲート成功を突合した。R1のACと親のMetrics／Alert／秘密非記録の受入条件を満たしたため、AWOP-10-07を再度`DONE`へ更新する。
