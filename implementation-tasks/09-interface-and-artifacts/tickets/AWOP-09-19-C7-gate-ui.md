# AWOP-09-19-C7: 承認画面の判断と担当変更UI

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 親：AWOP-09-19
- 依存：AWOP-09-19-C4、AWOP-09-19-C6
- 所有Repository：`awop-web`

## 目的

承認対象と判断入力を簡潔にし、差し戻しと担当変更の実際の契約に合わせる。

## Write Scope

- `src/app/human-gates/`
- `tests/human-gates/`
- `tests/preview/fixtures.ts`（担当変更をChromeで確認するための承認選択肢のみ）
- `tests/preview/server.ts`（ローカルPreviewのCSRF Cookie形式と担当変更応答のみ）
- `tsconfig.json`（Preview後に生成されるNext型と通常Build型の重複を解く範囲のみ）

## 対象

- [x] 「判断ワークスペース」と「承認」の重複見出しを1つにする
- [x] 「版」を「バージョン」にして数字だけを表示し、根拠の生ID `evidence-1` を通常画面に表示しない
- [x] 「選択できる判断」の一覧を外し、「判断を選択」の有効・無効で選択可否を示す
- [x] 差し戻しは初期表示をコメント中心とし、任意の追加条件4項目は必要なときだけ展開して入力できる。既存情報にある条件は送信前に読める
- [x] 必須を赤い `*` とAccessibleな必須属性で示す
- [x] 「再エスカレーション」を「担当変更」と表示し、未割当も選べる
- [x] 複数承認の切り替え時に対象、根拠、入力、選択状態を取り違えない

## 対象外

- 判断のServer契約変更（C4）、判断の自動送信、架空の承認データ

## 受け入れ条件

- [x] 差し戻し・担当変更・未割当・複数件の操作がC4のServer契約と一致する
- [x] 禁止された判断は選べず、入力Error・競合・再取得・Keyboard操作が機能する
- [x] 変更後の文言と必須表現が1440px／768px／390pxで読める

## 検証

- [x] Render／Interaction Test、Typecheck、Lint、Build、`git diff --check`、CoordinatorのChrome確認

## 再監査（2026-09-27）

Web PR #12 Head `2e75372c` の隔離PreviewをChromeで確認したところ、重複見出し、`版 v1`、根拠ID、判断一覧、必須の旧表記、`再エスカレーション` が残っていた。同じGroup Branchの作業ツリーにはC7相当の未Commit差分があるが、PR Headには含まれない。前回の受入は配布Snapshotと一致しないため、状態とチェックを戻す。既存差分の所有・ScopeとServer契約を確認し、Group Branchへ実体化した同一Snapshotで局所検証とChrome確認を行う。未Commit差分は削除・上書きしない。

## 受入記録

Web Group Branch commit `d83d7d9`の8 Pathを確認。Focused 27件、Typecheck、Lint、Build、差分検査のWorker記録を照合した。Coordinatorは同commitの隔離PreviewをChromeで開き、2件の対象切替、担当変更先の未割当、差し戻しのコメント必須と任意条件、390pxの赤い`*`を確認した。390／768／1440pxで横スクロールなし。
