# AWOP-09-17-C1: 概要とTaskの視覚整理

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 依存：AWOP-09-17-C0、AWOP-09-14-C2
- 所有Repository：`awop-web`

## 目的

概要、Task一覧、Task Detailで、今の状態と次の行動を先に読み取れるようにする。

## Write Scope

- `src/app/project-dashboard/`
- `src/app/task-comments/`
- `tests/project-dashboard/dashboard.integration.test.ts`
- `tests/project-dashboard/render.integration.test.tsx`
- `tests/project-dashboard/render-harness.ts`
- `tests/project-dashboard/fixtures.ts`
- `tests/task-comments/`

## 対象

- [ ] 概要の「あなたの対応」、現在のTask、System情報の重要度を視覚的に分ける
- [ ] Task一覧とDetailで主情報と補助情報を整理し、空の節は意味を保ちながら簡潔に見せる
- [ ] コメント入力と時系列をTask Detailの一部として読みやすくする

## 対象外

- 表示データ、Task状態、コメントAPIと投稿規則、Routeの変更
- 必須情報やエラー・再試行導線の省略

## 受け入れ条件

- [ ] 1440pxで概要とTask一覧の主項目が小さな罫線群に埋もれず、次の行動が明確
- [ ] Task Detailの情報量が多い場合も節を追え、空状態が不要に大きな面積を取らない
- [ ] 390pxで全情報とコメント操作が読め、横溢れがない
- [ ] Status、Error、Loading、Keyboard、Focus、Reduced Motion、既存操作を維持する

## 検証

- [ ] 変更に応じた対象Test、Typecheck、Lint、Build、`git diff --check`
- [ ] CoordinatorのChrome 1440px／390px、内容あり／空状態の確認
