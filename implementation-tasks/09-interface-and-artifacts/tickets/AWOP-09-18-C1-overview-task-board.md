# AWOP-09-18-C1: 概要とTask Boardの再構成

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 設計方向：[Workspace Redesign](../../../detailed-design/ui/awop-09-18-workspace-redesign.md)
- 依存：AWOP-09-18-C0
- 所有Repository：`awop-web`

## 目的

概要とTask一覧を、現在の判断・Task状態・次の操作者から探せる作業画面へ組み直す。

## Write Scope

- `src/app/project-dashboard/`
- `tests/project-dashboard/dashboard.integration.test.ts`
- `tests/project-dashboard/render.integration.test.tsx`
- `tests/project-dashboard/render-harness.ts`
- `tests/project-dashboard/fixtures.ts`

## 対象

- [x] 概要の優先表示を、実データの「あなたの対応」からTask、Systemへ続く構成にする
- [x] Task一覧を状態別の走査ができるBoardとして再配置し、Desktopと390pxで情報順を最適化する
- [x] Task名、状態、担当、待機理由、次の操作者、必要な導線を保持する

## 対象外

- Task Detail・コメントの本格再構成（C2）、API・データ契約・Task状態の変更
- 架空の集計、進捗率、新規Route

## 受け入れ条件

- [x] 1440pxで次の判断とTask状態が最初の画面内で見つかり、同形カードの連続にならない
- [x] 状態別Taskの数と各Taskへの到達、長い名前・ID・待機情報が維持される
- [x] 390pxでBoardが一列の読める順へ変わり、横溢れと小さすぎる操作対象がない
- [x] 内容あり／空／Loading／Error、Keyboard／Focus／Reduced Motionを維持する

## 検証

- [x] 対象Render／Interaction Test、Typecheck、Lint、Build、`git diff --check`
- [x] CoordinatorのChrome 1440px／768px／390pxで内容あり、空状態はRender Testで確認

受入根拠: attempt-03のReportでRender 24件、API／Interaction 21件、全体Test 11件、Lint、Typecheck、Build、差分検査が成功。CoordinatorはChromeで実データの1440px／768px／390px表示を確認し、390pxのdocument幅375pxで横溢れがないことを確認。空／Loading／ErrorはRender／Interaction Testで確認した。

## 実装順

C2も同じ`src/app/project-dashboard/`を所有するため、C1受入前にC2をDispatchしない。
