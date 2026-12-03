# AWOP-09-03-C1: WAITING・担当・操作状態UI

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2、[13](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-03、AC-04、AC-07、AC-08、AC-14、AC-18
- 親チケット：AWOP-09-03
- 依存：AWOP-09-03-C0、B-03

## Write Scope

- `src/app/project-dashboard/project-dashboard.tsx`（WAITING、Runner、Human Gate、操作状態、B-03失敗表示の追加だけ）
- `src/app/project-dashboard/project-dashboard-logic.ts`（表示用の型・ラベル・安全な表示変換の追加だけ）
- `src/app/project-dashboard/project-dashboard.module.css`（上記表示の最小Styleだけ）
- `tests/project-dashboard/`（WAITING／操作状態／B-03表示を保証する最小Component／logic Testだけ）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-03-C1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

既存のProject／Dashboard API、Browser API Client、Server Route、Control PlaneのAPI／Domain／Read Model、Request／Contract／Approval画面、認証・認可、状態遷移、Schema／Migration、Protocol、Runner、`package.json`、共有設定、既存のTicket status、README、EXECUTION_ORDER、mainは変更しない。UIへWorkflow規則・Project Scope・Role判定・再開／Cancel判定を複製せず、Read Modelの値を表示するだけとする。上記以外のPathや新しいEndpointが必要になった場合は実装を広げず、`partial` Reportで返す。

## 目的

WAITING理由、次の操作者、解除手順とRunner、Human Gate、再開、Cancelの操作状態をRead Modelどおり表示する。

## 対象

- [ ] WAITING理由、次の操作者、解除手順を表示する
- [ ] Runner／Human Gate／再開可否／Cancel状態を表示する
- [ ] disabled操作に競合相手または不足条件を表示する
- [ ] B-03のCancel後処理失敗で、固定Title、失敗段階、安全な理由Code、attempt数、最終試行日時、Task ID、Runner表示名を表示する

## 受け入れ条件

- [ ] 操作不能理由を単なるdisabledだけで隠さない
- [ ] WAITINGから次に誰が何をするか判断できる
- [ ] Domain判定をUI側へ複製しない
- [ ] B-03の画面操作を「再試行」「手順を表示」に限定し、全段階完了後だけAVAILABLEへ戻せることを表示する

## 検証

- [ ] WAITING／操作状態Component Test
- [ ] B-03のPAUSED、手動再試行、AVAILABLE復帰条件と秘密情報非表示のComponent Test
