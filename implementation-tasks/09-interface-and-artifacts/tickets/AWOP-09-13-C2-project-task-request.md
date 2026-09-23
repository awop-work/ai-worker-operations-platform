# AWOP-09-13-C2: Project一覧・Landing・Task・Request画面のModern UI化

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 親チケット：AWOP-09-13
- 依存：AWOP-09-13-C1
- 所有Repository：`awop-web`

## Write Scope

- `src/app/page.tsx`
- `src/app/globals.css`
- `src/app/project-dashboard/project-dashboard.tsx`
- `src/app/project-dashboard/project-dashboard.module.css`
- `src/app/request-contract-approval.tsx`
- `tests/project-dashboard/**`（表示・操作Testのみ）
- `tests/request-contract-approval*.test.ts`
- `tests/request-contract-approval/**`

## 目的

Project一覧・Landing・Task詳細・Request／Task Contract承認画面をDashboardと同じUI言語へ揃える。

## 対象

- [ ] 既存画面の一覧、詳細、承認操作と状態説明を共通部品・Tokenで整理する
- [ ] 長い識別子／文面、狭幅、Loading／Empty／Error／disabled／成功の読みやすさを確認する

## 対象外

- Dashboard固有情報階層の再設計、Human Gate・設定画面
- API、認可・承認条件、非同期状態遷移、擬似Dataの変更

## 受け入れ条件

- [ ] 対象4画面の視覚と操作部品がC1のDashboardと一貫し、実Dataと既存操作を維持する
- [ ] 権限外操作の非表示、承認disabled理由、Error復帰、same-origin通信を退行させない
- [ ] 1440px／390px、長文、Focus／Keyboardで重要情報と操作が保たれる

## 検証

- [ ] 対象render／interaction／scope Test、Typecheck、対象Lint、Build
- [ ] Desktop／小画面の実Component＋実CSS描画、長文・状態確認
- [ ] `git diff --check`とAPI／認可差分確認
