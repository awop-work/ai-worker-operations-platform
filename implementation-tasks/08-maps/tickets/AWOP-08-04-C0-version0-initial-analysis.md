# AWOP-08-04-C0: Map Version 0と明示初期解析

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.6から13.9
- 対応AC：AC-09
- 親チケット：AWOP-08-04
- 依存：AWOP-08-03、IP-02のProject Admin認可

## Write Scope

- `src/control-server/persistence/project-repository.ts`（Project作成TransactionでProject-owned Map root／Version 0を一度だけ作る変更だけ）
- `src/control-server/analysis/initial-analysis.ts`（新規）：Project Adminの明示開始と、読取専用Runnerへ委任する境界だけ
- `tests/integration/awop-08-04-version0-initial-analysis.test.ts`（新規）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`prisma/schema.prisma`、`prisma/models/`、Migration、既存のMap制約／Draft／Analyzer／Runner Transport、既存のProject／Repository／Runner認可実装、既存Test、`package.json`、既存tsconfig、新しいTicket固有tsconfig、Ticket statusは変更しない。既存のProject Admin認可とMap Schemaを再利用し、C1のDraft／Baseline lifecycle、Analyzer本体、Evidence／Audit、Repository登録APIの追加は行わない。上記Scope外の接続が必要な場合は実装を広げずCoordinatorへ返す。

## 目的

Project作成時の空Map Version 0と、Repository登録後の明示的な初期解析開始を実装する。

## 対象

- [x] Repositoryなしの空Baseline Map Version 0を一度だけ作る
- [x] Repositoryと基準Branch登録後も自動解析を開始しない
- [x] Project Admin操作で初期解析を開始する
- [x] 許可済み読取専用Runnerへ解析を委任する

## 受け入れ条件

- [x] Version 0を重複作成しない
- [x] Repository登録だけで重い解析を開始しない
- [x] 委任Runnerの権限を読取解析とDraft提出に限定する

## 検証

- [x] Version 0と解析開始のIntegration Test
