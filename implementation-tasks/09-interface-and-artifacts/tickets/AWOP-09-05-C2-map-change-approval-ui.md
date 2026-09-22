# AWOP-09-05-C2: Map Change Approval画面

- 状態：DONE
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

- [x] Change Set、理由、Evidenceを表示する
- [x] 承認／却下／差し戻しを接続する
- [x] 通常一致更新ではApproval UIを表示しない

## 受け入れ条件

- [x] Map不一致時だけApprovalを表示する
- [x] 汎用Graph Editorを作らない
- [x] Integration Confirmationとは別操作として扱う

## 検証

- [x] Map Change Approval UI Test

## Coordinator継続記録（2026-09-22、attempt-01）

- attempt-01の`partial` Reportを確認し、`_collect AWOP-09-05-C2`で`REVIEW / partial`として回収した。Web側のMap Change Approval Parser、Map不一致時だけの表示判定、Change Set／理由／Evidence表示、APPROVE／REJECT／RETURN入力、focused Test、Typecheck、Lint、Build、`git diff --check`は成功している。
- 一方、現行production Dashboard ReadにはMap Change ApprovalのChange Set、理由、Evidence参照、Match状態、Human Gate ID／Version、承認者状態、許可選択肢のprojectionがなく、C2の受け入れ条件を満たさない。これはC2のWrite Scope外であるため、Web側へControl Plane変更を追加しない。
- [AWOP-09-05-C2-I1](./AWOP-09-05-C2-I1-dashboard-map-change-approval-read-projection.md)をControl Plane専用追補として起票し、依存とScopeを確認して`READY`へ昇格する。C2はI1受入後に同一Dashboard Responseへのproduction接続を再検証し、親の結合確認まで`IN_PROGRESS`を維持する。

## Coordinator再Dispatch記録（2026-09-22、C2-I1受入後）

- `AWOP-09-05-C2-I1`を`DONE`へ受け入れた。専用`awop_test` IntegrationはCoordinator同一Snapshotで`1 passed / 0 skipped / 0 failed`、C2-I1のUnit／全体Test／Typecheck／Lint／`db:validate`／architecture／file-size／`git diff --check`も成功している。
- C2のWeb Write Scope、C2-I1のControl Plane Read-only projection、C0／C1／AWOP-08-09の依存を再確認した。C2はproduction Dashboard Responseへの接続、Map不一致時だけの表示、Change Set／理由／Evidence、Human Gate Version／承認者／許可選択肢、Integration Confirmationとの分離を同一Snapshotで再検証する。
- C2を`none`／`web`で再Dispatchする。C2のCompleted Report、実差分、受入条件、production接続のFocused Test、必要な既存Dashboard回帰検証を確認するまで、C2と親`AWOP-09-05`は`IN_PROGRESS`を維持する。

## Coordinator受入記録（2026-09-22、attempt-02）

- attempt-02のCompleted Reportを確認し、`_collect AWOP-09-05-C2`で`REVIEW / completed`として回収した。変更9 PathはC2のWeb Write Scope内に限定され、既存Control Plane／認証境界／Integration Confirmation実装を変更していない。
- production Dashboardの`mapChangeApproval`をParserへ接続し、Map不一致・Node同一性未確定時だけChange Set／理由／Evidence／Match状態／Human Gate Version／承認者／許可選択肢を表示し、APPROVE／REJECT／RETURNを既存Human Gate経路へ接続している。通常一致時の非表示、stale状態、未確認Evidence、越境／不完全projectionのfail-closed、Integration Confirmationとの分離をfocused UI／Parser／Render 27件で確認した。
- Coordinatorの現行Snapshot再検証はrender-runtime TypeScript生成、focused 27件pass、`git diff --check`成功。Worker ReportではTypecheck、render-runtime TypeScript、対象Lint、Buildも成功している。全体`npm test`はattempt-01時点の既存NodeNext alias／extensionおよびprotocol-resolution compile errorで未実行だが、C2固有のfocused／Buildゲートは充足した。受入条件と必要Evidenceを満たしたため、`_accept AWOP-09-05-C2`を実行して`DONE`へ遷移する。
