# AWOP-09-11-C0: 共通UI状態と基本Accessibility

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14
- 対応AC：AC-01〜AC-22の画面条件
- 親チケット：AWOP-09-11
- 依存：AWOP-09-03、AWOP-09-04、AWOP-09-05
- 所有Repository：`awop-web`

## Write Scope

- `src/app/globals.css`：既存のLoading、Empty、Error、disabled、Focus表示の共通スタイルに対する最小変更だけ
- `src/app/layout.tsx`：既存画面の共通Accessibility基盤に必要な最小変更だけ
- `src/app/projects/page.tsx`
- `src/app/projects/[projectId]/page.tsx`
- `src/app/projects/[projectId]/tasks/[taskId]/page.tsx`
- `src/app/projects/[projectId]/requests/[requestId]/page.tsx`
- `src/app/projects/[projectId]/gates/page.tsx`
- `src/app/projects/[projectId]/settings/page.tsx`
- `src/app/project-dashboard/`：既存Dashboardの状態表示、disabled理由、Label、Role、Focusの変更だけ
- `src/app/human-gates/`：既存Human Gate画面の状態表示と基本Accessibilityの変更だけ
- `src/app/project-settings/`：既存Project設定画面の状態表示と基本Accessibilityの変更だけ
- `src/app/runner-settings/`：既存Runner設定画面の状態表示と基本Accessibilityの変更だけ
- `src/app/request-contract-approval.tsx`
- `src/app/request-contract-approval-api.ts`
- `src/app/request-contract-approval-logic.ts`
- `tests/project-dashboard/`、`tests/human-gates/`、`tests/project-settings/`、`tests/runner-settings/`、`tests/request-contract-approval.test.ts`：主要状態とKeyboard／Label／Focusの最小UI／logic Testだけ

既存のsame-origin API／DTO、Control Planeの認証・認可・状態遷移、DB／Schema／Migration、Runner、Protocol、Package、共有設定、既存の業務規則、Ticket status、README、`EXECUTION_ORDER.md`、mainは変更しない。新しいUI Framework、独自Design System、Domain判定、権限判定、API／Route、直接DBアクセス、Animationは追加しない。既存画面の境界で必要な入力や状態が不足する場合は推測実装せず、`partial` Reportで不足境界を返す。

## 目的

Loading、Empty、Error、disabled、WAITINGの共通表示とKeyboard、Label、Focus、Error関連付けを主要画面へ適用する。

## 対象

- [x] 共通状態表示規則を適用する
- [x] disabled理由と次操作を表示する
- [x] Keyboard、Label、Focus、Error関連付けを確認する

## 受け入れ条件

- [x] disabled理由が画面上で分かる
- [x] 権限のない操作を一瞬でも表示しない
- [x] 独自Design System Packageを追加しない

## 検証

- [x] 主要状態Component Test
- [x] Keyboard／Focus確認（静的ARIA／Focus確認とrender integration test。実ブラウザ操作はGUI権限外）

## Coordinator開始ゲート（2026-09-22）

- AWOP-09-03、AWOP-09-04、AWOP-09-05の親Ticketと、各親が提供する既存Web画面／Read契約を`DONE`として確認した。09-05のWeb PR #8は作成済みであり、C0はその画面境界を利用する。
- C0は既存のWeb画面へ共通状態表示と基本Accessibilityを適用するTicketで、Control Plane／Runner／Protocol／DBの変更は不要である。C1はC0に依存するため同時Dispatchしない。
- Write Scopeは既存Web画面と対応Testに限定し、既存API／認可／Domain判定を変更しない。`none`／`web`で`READY`化し、C0の実装と局所Validationを確認する。
