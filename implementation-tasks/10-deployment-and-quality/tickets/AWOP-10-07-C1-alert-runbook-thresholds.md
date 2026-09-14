# AWOP-10-07-C1: Alert閾値とRunbook接続

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18
- 対応AC：Release Readiness
- 親チケット：AWOP-10-07
- 依存：AWOP-10-07-C0
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/observability/operational-alerts.ts`（C0の運用Metricsを入力とするAlert評価、承認済み閾値Version、主要障害の分類、技術Runbook参照の契約だけ）
- `tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts`

実装時はこのRepository相対Pathの範囲だけを変更する。C0のSource、既存の業務処理、既存の監視Sink、Runbook本文、外部Alertサービス接続、Production用の未承認数値、Secret・Token・Artifact本文の記録は変更・追加しない。閾値は入力された承認済みVersionだけを受け付け、未設定・未承認・不整合はfail-closedで扱う。

## 目的

承認済み閾値でAlertを発行し、各Alertから該当技術Runbookへ到達できるようにする。

## 対象

- [x] 承認済み閾値を適用する
- [x] 主要障害Alertを発行する
- [x] Alertと技術Runbookを関連付ける

## 受け入れ条件

- [x] 主要な公開阻害障害をAlertから識別できる
- [x] AlertからRunbookへ到達できる
- [x] 未承認閾値を独断固定しない

## 検証

- [x] Alert閾値Test

## Coordinator受入記録（2026-09-14）

attempt-02のReport／Summaryと実差分を確認し、変更が本TicketのWrite Scope内の2Pathに限定されていることを照合した。Coordinator側で専用Unit Test 4/4とScoped TypeScript検査を実行し、承認済みVersionの完全な閾値だけを受け付けるfail-closed検証、5種類の公開阻害障害Alert、Alertごとの技術Runbook参照、Secret・Token・Artifact本文の非記録、外部Alert接続とCollectorの非追加を確認した。control-plane全体TypeScript検査のProtocol型宣言不足は環境制約として残るが、C1固有エラーはないため、C1を受入しTicketをDONEとした。
