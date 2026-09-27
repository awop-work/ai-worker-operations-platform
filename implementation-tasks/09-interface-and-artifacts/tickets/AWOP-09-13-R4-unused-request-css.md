# AWOP-09-13-R4: 旧Request表示CSSの未使用規則整理

- 状態：DONE
- 優先度：P2
- 見積もり：1人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 親チケット：AWOP-09-13
- 依存：AWOP-09-13-R2、R3
- 所有Repository：`awop-web`

## Write Scope

- `src/app/globals.css`（旧Request表示用で参照がないSelectorの削除のみ）

## 目的

R3でRequest承認画面をCompactな表示に変更した後の、参照されない共有CSS規則を除き、現行画面の視覚規則を読み取れる状態にする。

## 対象

- [x] `src/app/globals.css`の旧Request用Selectorと現行TSX／CSS Module／動的Classの参照を照合し、未使用と確定した規則だけ削除する
- [x] `notice`、`loading-state`、`private-state`などR3でMarkupから外れた規則を確認し、同じRule Block内の使用中Selectorは保持する

## 対象外

- Component Markup、文言、挙動、API、認可、状態遷移、Design Tokenの変更
- Request以外のCSSの広範な整理、新しい抽象化や依存の追加

## 受け入れ条件

- [x] 削除したSelectorが現行UIに参照されていない根拠をReportに示す
- [x] Request承認の通常・読み込み・権限外・Error・成功・disabled状態と共通Navigationの表示・操作が変わらない
- [x] Desktop／390pxで横溢れ、Focus、reduced-motionが退行しない

## 検証

- [x] 対象Class参照の検索、対象render／interaction Test、Typecheck、Lint、Build、`git diff --check`
- [x] Coordinatorが削除規則と現行Markupの対応を確認し、必要な画面の実Component＋実CSSを再描画する

## Coordinator起票（2026-09-24）

R3 attempt-05の完了Reportが、共有`globals.css`に旧Request画面の未使用Selectorが残ると指摘した。Coordinatorが現行`src/`を検索すると、`.notice`、`.loading-state`、`.private-state`等を使用するRequest MarkupはR3で除かれていた。R3のWrite Scope外なので既存R3を変更せず、統合Snapshotの構造レビューから独立した非重複ScopeのFollow-upにした。CSS Moduleの同名Classや複合Selectorを誤って消さないよう、Workerが参照を確定する。

## Coordinator受入（2026-09-24）

attempt-01を`completed`で回収した。変更は`src/app/globals.css`に限り、旧Requestと旧Landingの未使用Ruleを削除し、現行で使う`.status-block`、`.work-grid`、`.panel-heading`、Button規則などを維持した。削除名を`src/`と対象Testで検索し、現行Markupの参照がないことを確認した。WorkerのTypecheck、Test 11件、Navigation render Test 4件、Lint、Build、`git diff --check`は成功した。CoordinatorがChromeの1440pxで依頼の承認とDisabled理由を再描画し、390pxで長いProject名、本文、Menu開閉、44px操作、EscapeでのMenuボタンFocus復帰、`scrollWidth=clientWidth=375px`を確認した。読み込み・権限外状態は対象render Testで文言と構造を確認した。Reduced Motion用共有RuleとHuman Gate固有Ruleは削除しておらず、R2の実動作Evidenceを維持する。ローカルFixtureの表示であり、実Control Plane／認証Sessionの確認ではない。
