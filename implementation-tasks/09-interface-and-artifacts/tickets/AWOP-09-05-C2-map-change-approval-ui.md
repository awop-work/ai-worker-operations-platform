# AWOP-09-05-C2: Map Change Approval画面

- 状態：READY
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.3、16
- 対応AC：AC-09、AC-12
- 親チケット：AWOP-09-05
- 依存：AWOP-09-05-C0、AWOP-08-09

## Write Scope

- `src/app/project-dashboard/project-dashboard-api.ts`：既存Dashboard Read契約に対するMap Change ApprovalのChange Set・理由・Evidence・Map一致状態のParserだけ
- `src/app/project-dashboard/project-dashboard-logic.ts`：Map不一致時だけApprovalを表示し、承認／却下／差し戻しをMap状態へ接続する純粋な表示判定と型だけ
- `src/app/project-dashboard/project-dashboard.tsx`：Map Change ApprovalをIntegration Confirmationと分離した表示と、Change Set／理由／Evidenceを確認する操作だけ
- `src/app/project-dashboard/project-dashboard.module.css`：上記Approval UIの最小表示スタイルだけ
- `tests/project-dashboard/`：Map一致／不一致、Change Set、理由、Evidence、承認／却下／差し戻し、Integration Confirmation分離を検証するTestと専用Fixture

既存Control Plane API／Domain／認証・認可、Map判定・Version更新の実行本体、Integration Confirmation、Runner、Protocol、`src/browser/api-client.ts`、Package、共有設定、Ticket、README、`EXECUTION_ORDER.md`、mainは変更しない。既存Read契約で必要入力が不足する場合は別Repositoryへ実装を広げず、`partial` Reportで不足境界を返す。汎用Graph Editor、完全Diff、Raw Log、秘密情報、任意Remote操作を実装しない。

## 目的

Mapの不一致・Node同一性未確定時だけMap Change Approvalを表示し、必要項目に限定した判断画面を提供する。

## 対象

- [ ] Change Set、理由、Evidenceを表示する
- [ ] 承認／却下／差し戻しを接続する
- [ ] 通常一致更新ではApproval UIを表示しない

## 受け入れ条件

- [ ] Map不一致時だけApprovalを表示する
- [ ] 汎用Graph Editorを作らない
- [ ] Integration Confirmationとは別操作として扱う

## 検証

- [ ] Map Change Approval UI Test
