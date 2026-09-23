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

- [x] 既存画面の一覧、詳細、承認操作と状態説明を共通部品・Tokenで整理する
- [x] 長い識別子／文面、狭幅、Loading／Empty／Error／disabled／成功の読みやすさを確認する

## 対象外

- Dashboard固有情報階層の再設計、Human Gate・設定画面
- API、認可・承認条件、非同期状態遷移、擬似Dataの変更

## 受け入れ条件

- [x] 対象4画面の視覚と操作部品がC1のDashboardと一貫し、実Dataと既存操作を維持する
- [x] 権限外操作の非表示、承認disabled理由、Error復帰、same-origin通信を退行させない
- [x] 1440px／390px、長文、Focus／Keyboardで重要情報と操作が保たれる

## 検証

- [ ] 対象render／interaction／scope Test、Typecheck、対象Lint、Build
- [x] Desktop／小画面の実Component＋実CSS描画、長文・状態確認
- [x] `git diff --check`とAPI／認可差分確認

## 受入Evidenceと残作業

- WorkerのWeb Test 9件、対象render／scope Test 41件、Typecheck、対象Lint、Build、`git diff --check`成功を確認した。Coordinatorが実Componentを実Global CSS（TailwindをPostCSSで展開）とCSS Moduleで描画し、ChromeでLanding／Project一覧／Task詳細／Request承認の1440px／390px、長いProject／Task識別子、承認待ちのdisabled状態、reduced-motionを確認した。各画面でDocument横溢れなし。
- 差分は表示・Layout Class・Project一覧render Testに限定。API、認可・承認条件、非同期状態遷移に変更はない。
- 既存の`tests/project-dashboard/tsconfig.render.json`はC1からのBadge aliasを解決できず、対象の補助TypecheckがTS2307で失敗する。C2のWrite Scope内で解消し、再検証するまで検証チェックを閉じない。
