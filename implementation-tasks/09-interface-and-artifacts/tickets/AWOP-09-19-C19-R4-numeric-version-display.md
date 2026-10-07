# AWOP-09-19-C19-R4: プロジェクト構成のバージョンを数字だけで表示

- 状態：DONE
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- 優先度：P1
- 見積もり：0.2人日
- 対応要件：requirements/09-interface-and-artifacts.md、利用者の「v0のような形ではなく数字だけ」という明示依頼
- 依存：AWOP-09-19-C19-R3-W（DONE）

## 目的

プロジェクト構成画面のバージョン値からv接頭辞を除き、0、1のように数字だけで表示する。

## Write Scope

- `src/app/project-maps/project-maps-logic.ts`
- `src/app/project-maps/project-maps.tsx`
- `tests/project-maps/render.integration.test.ts`
- `tests/preview/browser-smoke.ts`

## 対象

- [x] 未登録マップ、ルート、下書きの既存バージョン表示のv接頭辞を除く。
- [x] 既存の表示検証とBrowser smokeの期待文言を整合させる。

## 対象外

- API、永続化、バージョン値、状態遷移、パッケージVersion、画面構成の変更。
- 既存R3-W差分の変更、Commit、Push、外部接続。

## 受け入れ条件

- [x] 未登録の表示は「マップ 0（未登録）」となり、ルートと下書きのバージョン値にもv接頭辞がない。
- [x] 未登録と下書き未作成の区別、既存の操作・開始条件を保持する。
- [x] 関連render Test、typecheck、対象Lint、git diff --checkが成功する。

## 検証

- [x] 既存render Testと必要な関連Testを対象指定して実行する。
- [x] 型検査と対象Lintを実行する。Browser smokeは期待文言の更新を確認し、実Browser実行は必須としない。

## 実装メモ

既存Group WorktreeのR3-W未Commit差分を保持し、今回の追加差分をReportで区別する。READY判定時にWorkerは全員IDLE、対象Scopeの先行R3-WはDONEで、外部Gate・DB依存はない。Coordinatorは受入後、通常checkoutの同じ既存差分を確認し、今回の限定差分を反映する。

## Coordinator受入Evidence

attempt-01 Reportを回収し、今回の4ファイルの差分を既存R3-W差分から分離して確認した。未登録は「マップ 0（未登録）」、ルートと下書きは数値の直接表示。未登録と下書き未作成の区別、操作と開始条件は保持。Workerのnpm test 64件、対象render 8件、typecheck、対象Lint、diff check成功を確認。通常checkoutへ確認済み4ファイルを反映し、双方のdiff checkも成功。実Browserは未実行。Commit/Pushなし。
