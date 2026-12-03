# AWOP-09-03-C2: Dashboard Role・状態結合試験

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2、[13](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-03、AC-04、AC-07、AC-08、AC-14、AC-18
- 親チケット：AWOP-09-03
- 依存：AWOP-09-03-C0、AWOP-09-03-C1、B-03

## Write Scope

- `tests/project-dashboard/`（Role別／Task状態別／再接続／再開／Cancel Review／B-03の画面結合を保証する最小UI Integration Testと共有Fixtureだけ）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-03-C2/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

既存のProject／Dashboard API、Browser API Client、Server Route、Control PlaneのAPI／Domain／Read Model、画面の業務表示、認証・認可、状態遷移、Schema／Migration、Protocol、Runner、`package.json`、共有設定、既存のTicket status、README、EXECUTION_ORDER、mainは変更しない。TestからWorkflow規則を再実装せず、C0／C1が受け取るRead Modelの値と既存の認可境界を結合して検証する。Test実行基盤の不足や既存Product差分が原因で修正が必要になった場合は実装を広げず、`partial` Reportで返す。

## 目的

Role、Task状態、再接続、再開、Cancel Reviewを組み合わせ、不可視性と操作状態を画面結合で検証する。

## 対象

- [ ] Role別表示を検証する
- [ ] Task状態ごとの表示を検証する
- [ ] 再接続、再開可能、Cancel Reviewを検証する
- [ ] B-03の再接続直後1回と5秒間隔3回の合計4 attempt、PAUSED、CANCEL_CLEANUP_FAILED、手動再試行を検証する

## 受け入れ条件

- [ ] 権限のない操作を表示しない
- [ ] 他Project Entityを画面から推測できない
- [ ] 状態変化後にstale操作を送らない
- [ ] B-03でstale Resultと再開を拒否し、絶対Path、Raw Log、Command出力、Secretを画面に出さない

## 検証

- [ ] Role別／状態別UI Integration Test
- [ ] B-03の失敗表示と「再試行」「手順を表示」だけの操作Integration Test
