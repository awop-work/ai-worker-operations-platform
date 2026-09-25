# AWOP-09-18-C4: 設定とProject入口の再構成

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 設計方向：[Workspace Redesign](../../../docs/design/awop-09-18-workspace-redesign.md)
- 依存：AWOP-09-18-C0、AWOP-09-16-R1
- 所有Repository：`awop-web`

## 目的

長いProject設定をカテゴリから探せる構成に変え、Project入口の状態表示を共通の視覚言語へ揃える。

## Write Scope

- `src/app/project-settings/`
- `src/app/runner-settings/`
- `src/app/project-entry/`
- `tests/project-settings/`
- `tests/runner-settings/`
- `tests/project-dashboard/project-entry.render.integration.test.ts`

## 対象

- [ ] Git初期値、Role／Permission、Repository／AI、Runner、導入手順をカテゴリから追えるよう再配置する
- [ ] 取得状態、安全上の説明、未取得・Errorを各値の近くで読み取れるようにする
- [ ] 参加先なし・取得失敗・再試行を新しいShellと整合させる

## 対象外

- 設定値の変更、API、認可、Runner配布契約、Project一覧の復活
- 安全情報と解除手順の省略

## 受け入れ条件

- [ ] 1440pxで設定カテゴリの現在位置と各値を追え、長い説明に埋もれない
- [ ] 390pxでカテゴリ導線と本文が一列に収まり、値・取得状態・再試行が読める
- [ ] 入口の参加先なし・失敗と設定の未取得・Errorを区別して表示する
- [ ] Keyboard、Focus、Reduced Motion、既存の状態と認可表示を維持する

## 検証

- [ ] 対象Render Test、Typecheck、Lint、Build、`git diff --check`
- [ ] CoordinatorのChrome 1440px／390px、設定と入口状態確認
