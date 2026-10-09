# AWOP-04-13-C0: Control Plane通常Workflowの接続範囲調査

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/04-workflow.md` 7.2〜7.9、`requirements/07-conflict-and-gates.md` 11〜12
- 対応AC：AC-02、AC-03、AC-08、AC-16、AC-19
- 親チケット：AWOP-04-13
- 依存：なし
- 所有Repository：`ai-worker-operations-platform`

## 目的

通常Checkoutのawop-control-planeを読み取り、Request→Task→Runner Command／Result→検証→DONEの実接続、Explore受理、Evaluator再計画、Scope拡張、Blocker復旧、Timeout／Retryの不足箇所と最小実装Scopeを具体化する。

## Write Scope

- `docs/dev/task-workflow-control-plane-connections-20261008.md`

## 対象

- [x] `../awop-control-plane` の現在Source／未Commit差分を確認し、API、instrumentation、server-production-runtime／bootstrap／runtime-owner、Task transport、Workflowを追跡する
- [x] 単にexportが未使用なことを機能全体未接続と混同せず、同じ役割の代替実装と型参照を確認する
- [x] 各不足を起点→欠ける呼出し→既存処理→必要な結果反映として整理し、正確なSource／Test Scope、Protocol／Runner依存、DB Gateを返す

## 対象外

- 製品コード・既存差分・Ticket・Summaryの編集、Commit／Push、外部接続、DB変更、スキル由来の不要な承認要求
- 調査対象外の全文読込、全Repositoryの再監査

## 受け入れ条件

- [x] 作成／受領／実行／結果受入／DONEの通常経路と、5種類の接続不足または代替接続をSource参照付きで確認できる
- [x] 未接続の各処理について最小の所有Path・既存Contract・並行分離可能な実装単位・必要な否定系を提示する
- [x] 機械的に接続できない既存Contract差異があれば、具体的なfield／状態と最小変更候補を示す

## 検証

- [x] 呼出し元検索と通常Compositionへの追跡、文書参照と差分チェック

## 実装メモ

短い調査で直ちにReportする。Sourceは読み取り専用。要件が既に明示されているため設計の再承認やspec複製を求めない。通常CheckoutとTooling所有Session Worktreeの差異は情報として扱い、上書きしない。
