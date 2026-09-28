# AWOP-09-19-C38: Task一覧の検索・状態絞り込みと表示整理

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2、利用者の2026-09-27画面指摘
- 親：AWOP-09-19
- 依存：AWOP-09-19-C37
- 所有Repository：`awop-web`

## 目的

Project参加者が公開Taskをタイトル等で探し、利用者向け状態で絞り込める一覧にする。

## Write Scope

- `src/app/project-dashboard/project-dashboard.tsx`（Task一覧・TaskCard表示に限る）
- `src/app/project-dashboard/project-dashboard.module.css`（Task一覧に限る）
- `src/app/project-dashboard/project-dashboard-logic.ts`（検索・絞り込みのPure Helperに限る）
- `tests/project-dashboard/`（Task一覧のRender／Interaction Testに限る）

## 対象

- [ ] タイトル・概要・Task識別子の検索と、7種の利用者向けTask状態での絞り込みを提供する
- [ ] 状態横の`task-preview-*`等のFixture用ID、状態下の依存・次の操作者、担当横の冗長な「次の操作」を一覧Cardから外す
- [ ] 件数とEmpty／検索結果なしを区別し、状態・担当・短い概要とTask詳細への導線を残す
- [ ] 内部工程、Queue順位、生ID、不要な英語見出し・補助説明を通常一覧に並べない

## 対象外

- Task一覧API／DBの変更、Task詳細、概要、Project外Taskの表示
- Server側検索、保存される個人Filter設定

## 受け入れ条件

- [ ] Project公開Taskを検索と状態で絞り込み、件数・結果なし・解除を確認できる
- [ ] 状態横とCard本文に不要なFixture ID／内部工程／Queue順位／冗長な次操作が出ない
- [ ] Task詳細へのリンク、Keyboard操作、390px／768px／1440pxの収まりを保つ
- [ ] Project境界を越えた非公開情報を検索結果へ混ぜない

## 検証

- [ ] Task一覧Render／Interaction／Filter Test、Typecheck、Lint、Build、`git diff --check`
- [ ] CoordinatorのChromeで検索・状態Filter・3幅を確認

## 実装メモ

C37と同じSource Fileを使うため、その実体化と受入後に開始する。利用者向けTask状態は既存の7種を使い、新しい表示状態を増やさない。

## Coordinator Review（attempt-01）

5 Pathの実差分と、Typecheck、Lint、Test、Build、差分検査の成功を確認した。Chromeで検索、状態絞り込み、結果なし、条件解除、Task詳細導線を確認し、390px／768px／1440pxで横はみ出しがない。Project外Taskを除外するFilter Testを確認した。Web commit `a6faad9`として実体化した。Preview FixtureのTask Titleに残る英語はC30の対象として追跡する。
