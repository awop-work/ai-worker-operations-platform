# AWOP-09-18-C4: 設定とProject入口の再構成

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 設計方向：[Workspace Redesign](../../../detailed-design/ui/awop-09-18-workspace-redesign.md)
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

- [x] Git初期値、Role／Permission、Repository／AI、Runner、導入手順をカテゴリから追えるよう再配置する
- [x] 取得状態、安全上の説明、未取得・Errorを各値の近くで読み取れるようにする
- [x] 参加先なし・取得失敗・再試行を新しいShellと整合させる

## 対象外

- 設定値の変更、API、認可、Runner配布契約、Project一覧の復活
- 安全情報と解除手順の省略

## 受け入れ条件

- [x] 1440pxで設定カテゴリの現在位置と各値を追え、長い説明に埋もれない
- [x] 390pxでカテゴリ導線と本文が一列に収まり、値・取得状態・再試行が読める
- [x] 入口の参加先なし・失敗と設定の未取得・Errorを区別して表示する
- [x] Keyboard、Focus、Reduced Motion、既存の状態と認可表示を維持する

## 検証

- [x] 対象Render Test、Typecheck、Lint、Build、`git diff --check`
- [x] CoordinatorのChrome 1440px／390px、設定と入口状態確認

## 受入Evidence

Worker attempt-02 のTypecheck、Lint、全Test、対象Render Test、Buildが成功。CoordinatorがChromeで内容あり設定を1440px／390pxで確認し、カテゴリの取得状態と本文の対応、Project入口の取得中表示から参加Projectへの遷移を確認した。入口の参加先なし・失敗・再試行と設定のErrorは対象Render Testで確認した。
