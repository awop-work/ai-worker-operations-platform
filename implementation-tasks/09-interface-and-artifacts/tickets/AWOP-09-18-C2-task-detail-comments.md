# AWOP-09-18-C2: Task Detailとコメントの再構成

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 設計方向：[Workspace Redesign](../../../detailed-design/ui/awop-09-18-workspace-redesign.md)
- 依存：AWOP-09-18-C1、AWOP-09-14-C2
- 所有Repository：`awop-web`

## 目的

Taskの状態・待機理由・実行文脈・成果物・コメントを、判断と追跡に使いやすい順序へ再構成する。

## Write Scope

- `src/app/project-dashboard/`
- `src/app/task-comments/`
- `tests/project-dashboard/dashboard.integration.test.ts`
- `tests/project-dashboard/render.integration.test.tsx`
- `tests/project-dashboard/render-harness.ts`
- `tests/project-dashboard/fixtures.ts`
- `tests/task-comments/`

## 対象

- [x] Task冒頭で状態、工程、次の操作者を示し、進行／待機、Runner／Gate、成果物／検証、コメントへ続ける
- [x] Desktopは本文とContextを分け、390pxは文脈を保つ一列にする
- [x] 空節は短くし、値がある節では依存・競合・Map・Artifact・Evidence・Validationを見失わない
- [x] コメント履歴・入力・エラー・再試行の見やすさを整える

## 対象外

- コメントAPI・権限、Task状態・操作規則・データ契約、Routeの変更
- 必須の安全情報や解除手順の省略

## 受け入れ条件

- [x] 内容あり／待機／空のTaskで状態と次の操作が分かり、必要な詳細に到達できる
- [x] コメント投稿者・時刻・本文・入力・成否がTask文脈に収まり、既存操作が機能する
- [x] 1440px／768px／390pxで長い文字と各節が読みやすく、横溢れがない
- [x] Keyboard、Focus、Reduced Motion、Loading／Error／Disabledを維持する

## 検証

- [x] 対象Render／Interaction Test、Typecheck、Lint、Build、`git diff --check`
- [x] CoordinatorのChromeで代表Taskと390pxコメント確認

受入根拠: attempt-02で対象Render 25件、コメント10件、Typecheck、Lint、全体Test、Build、差分検査が成功。CoordinatorはChromeでTaskとコメント履歴・空状態・入力欄の1440px／768px／390px表示を確認し、390pxのdocument幅375pxで横溢れなし、空節が短くなったことを確認。待機・Contextあり、Error／Retry、Keyboard／Focus等は対象Render／Interaction Testで確認した。
