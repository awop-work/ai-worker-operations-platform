# AWOP-09-17-C2: 承認・設定・Request画面の視覚整理

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 依存：AWOP-09-17-C0、AWOP-09-13-R3
- 所有Repository：`awop-web`

## 目的

承認、設定、Request、Project入口の情報と操作の階層を共通基盤に合わせる。

## Write Scope

- `src/app/human-gates/`
- `src/app/project-settings/`
- `src/app/runner-settings/`
- `src/app/project-entry/`
- `src/app/request-contract-approval.tsx`
- `tests/human-gates/`
- `tests/project-settings/`
- `tests/runner-settings/`
- `tests/project-dashboard/project-entry.render.integration.test.ts`
- `tests/request-contract-approval.test.ts`
- `tests/request-contract-approval-scope.test.ts`
- `tests/request-contract-approval/`

## 対象

- [ ] 承認では対象・判断材料・選択と送信の順が見えるようにする
- [ ] 設定では長い情報群の節と値を読みやすくする
- [ ] RequestとProject入口で共通の見出し・余白・状態表現を適用する

## 対象外

- 承認・設定・RequestのAPI、判断規則、権限、Route、データ契約の変更
- 必須情報、警告、未取得・失敗表示の省略

## 受け入れ条件

- [ ] 1440pxで各画面の主情報と次の操作が読み取れ、長い設定項目も節を追える
- [ ] 390pxで横溢れがなく、入力と操作、未取得・Error状態を確認できる
- [ ] Keyboard、Focus、Reduced Motion、既存操作と認可に応じた表示を維持する

## 検証

- [ ] 変更に応じた対象Test、Typecheck、Lint、Build、`git diff --check`
- [ ] CoordinatorのChrome 1440px／390px実表示確認
