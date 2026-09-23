# AWOP-09-13-C1: DashboardとProject NavigationのModern UI化

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2
- 親チケット：AWOP-09-13
- 依存：AWOP-09-13-C0
- 所有Repository：`awop-web`

## Write Scope

- `src/app/globals.css`
- `src/app/projects/[projectId]/layout.tsx`
- `src/app/project-dashboard/project-dashboard.tsx`
- `src/app/project-dashboard/project-dashboard.module.css`
- `tests/console-navigation/**`
- `tests/project-dashboard/**`（表示・操作Testのみ）

## 目的

Project NavigationとDashboardを新しいUI基盤の最初の実適用画面とし、余白と視覚階層を改善する。

## 対象

- [ ] 既存Console v7の情報優先順位を維持し、判断待ち・作業・システムのSurface、List、Badge、Buttonを現代的で柔らかい表現へ整える
- [ ] Navigationの現在地、見出し、識別子、長文、Desktop／小画面での操作性を改善する
- [ ] 実画面で必要なshadcn/ui部品とTailwind Utilityを使い、既存CSS Modulesとの責務を整理する

## 対象外

- Project一覧・Task詳細・Request承認（C2）、Human Gate・設定（C3）
- 新しいRoute、業務・API・認可・状態遷移変更、Prototypeの擬似Data

## 受け入れ条件

- [ ] Dashboard／Navigationの左右余白、Surface、Typography、操作状態が一貫し、硬い印象が緩和される
- [ ] 判断待ち→作業→システム、WAITING理由、disabled理由、権限外操作の非表示が保たれる
- [ ] 1440px／正確な390px、長いProject／Task名、Keyboard／Focus、reduced-motionで横溢れや重要操作の欠落がない

## 検証

- [ ] Navigation／Dashboard対象render／interaction Test、Typecheck、対象Lint、Build
- [ ] 実Component＋実CSSのDesktop／小画面描画と代表状態の確認
- [ ] `git diff --check`、API／認可／状態遷移の差分確認

## 実装メモ

09-12-R2の利用者Feedbackとv7参照を視覚基準としつつ、固定幅・擬似Data・外部Fontは取り込まない。
