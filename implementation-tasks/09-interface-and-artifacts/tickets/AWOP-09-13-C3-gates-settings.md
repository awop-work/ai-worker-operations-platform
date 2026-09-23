# AWOP-09-13-C3: Human Gate・Project／Runner設定画面のModern UI化

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 親チケット：AWOP-09-13
- 依存：AWOP-09-13-C1
- 所有Repository：`awop-web`

## Write Scope

- `src/app/human-gates/HumanGates.tsx`
- `src/app/human-gates/human-gates.module.css`
- `src/app/project-settings/project-settings.tsx`
- `src/app/project-settings/project-settings.module.css`
- `src/app/runner-settings/runner-settings.tsx`
- `src/app/runner-settings/runner-settings.module.css`
- `tests/human-gates/**`（表示・操作Testのみ）
- `tests/project-settings/**`（表示・操作Testのみ）
- `tests/runner-settings/**`（表示・操作Testのみ）

## 目的

Human Gateと設定画面をC1で定めたUI言語へ揃え、判断理由と安全な操作を読み取りやすくする。

## 対象

- [x] Gate一覧・詳細・判断操作、Project／Runner設定のSection、状態、警告、Buttonを共通基盤に合わせる
- [x] 役割別の表示、disabled理由、Error回復、狭幅・長文を維持する

## 対象外

- Global TokenやDashboard／Task／Requestの再設計
- Gate判定・認可・設定API・Runner接続仕様の変更

## 受け入れ条件

- [x] Gateと設定のSurface、余白、Typography、操作状態が他画面と一貫する
- [x] 権限外操作の非表示、Gateの区別、disabled理由、Error復帰、same-origin通信を退行させない
- [x] 1440px／390px、長文、Focus／Keyboard、reduced-motionで重要操作が保たれる

## 検証

- [x] 対象render／interaction／Role Test、Typecheck、対象Lint、Build
- [x] Desktop／小画面の実Component＋実CSS描画、状態・Focus確認
- [x] `git diff --check`とAPI／認可差分確認

## 受入Evidence

- Workerの対象Test 31件、Typecheck、対象Lint、Build、`git diff --check`成功を確認した。差分はHuman Gate／Project設定／Runner設定のCSS 3ファイルに限定される。
- Coordinatorが実Componentを実Global CSS（TailwindをPostCSSで展開）と各CSS Moduleで描画し、Chromeで1440px／390px、長いProject／Gate／Task識別子、現在の承認者、Project Admin設定を確認した。両幅でDocument横溢れはなく、Navigationから本文へのKeyboard／Focusとreduced-motionを確認した。
- API、認可判定、Gate状態、設定更新のロジックには変更がない。Workerのブラウザー権限不足は外部前提ではなく、Coordinatorによる描画確認で補完した。
