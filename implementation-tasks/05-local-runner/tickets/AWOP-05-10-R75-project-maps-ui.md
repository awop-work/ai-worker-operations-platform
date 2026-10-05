# AWOP-05-10-R75: プロジェクト構成画面の配置と表示を整理

- 状態：DONE
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Publication Branch：delivery/local-changes-20261005
- Base commit：63e633fa0c478a5a2e95377a8c2debc8f96da354
- Integration target：origin/develop
- 優先度：P1
- 見積もり：0.3人日
- 対応要件：ユーザーのプロジェクト構成UI修正依頼、requirements/09-interface-and-artifacts.md 実行前確認
- 依存：既存project-maps実装受入済み、Web scope競合なし

## 目的

ユーザー指定の配置へ更新し、UUID連結と不要な補助タイトル・Provider表示を解消する。実行・認可・再取得・選択の挙動は維持する。

## Write Scope

- `src/app/project-maps/project-maps.tsx`
- `src/app/project-maps/project-maps.module.css`
- `tests/project-maps/render.integration.test.ts`
- `tests/project-maps/interaction.integration.test.ts`

## 受け入れ条件

- [x] 「最新状態を再取得」をリロードアイコンだけのbuttonに変更し、「変更の影響」tabの直後右側に置く。リポジトリselectは元の再取得button位置（toolbar右側）へ移す。リロードはtablistのtabではなく独立button。適切なaria-label/title、keyboard focus、disabled/loadingを保持する。
- [x] リポジトリ名とUUIDが連結して見えない。主画面と開始確認で名前・識別子を別行とし、IDは識別子と分かる表示にする。実名をUUID正規表現などで削らない。API/selection内部のIDは維持する。
- [x] 主画面「AIの提供元」DataList行を削除する。API contractとProvider準備確認・開始前の認可条件は変更しない。
- [x] このページの見出しに付くeyebrow小見出し（例：初期分析、保存された情報、実行環境と権限）を削除する。h1/h2/h3本来の見出し、フォームlabel、状態・エラー・安全確認は維持する。タイトルと重複しない意味のあるデータ表示は勝手に削除しない。
- [x] 狭い画面でも順序・select/タブ操作・icon認識・overflow/focusが適切。既存部品とCSSを再利用、依存追加なし。
- [x] 変更に対応する既存render/interaction検証を更新し、関連テスト・typecheck・対象lint・diff check成功。不要な網羅テスト、DB・全体buildの重複実行は不要。

## 設計と対象外

ユーザー指定のbounded UI変更。toolbar順はtabs、reload、repository select。既存SVG/アイコン方針に合わせ、スクリーンリーダー名を与える。UUID問題はDataListのstrongとSafeValueがinline連結する表示問題。名前・IDを区別して配置する。

現行確定要件の実行先はLocal Runner（複数登録可能）。別種のRunner追加は本Ticket対象外。AI利用量はAPIが「発生します」を返す注意表示で数値測定ではない。ユーザーは意味の説明を求めており、利用量注意・開始同意を削除しない。AI Provider行だけ非表示にする。

通常checkout、実API/DB、外部GitHub/AI、Stage/Commit/PushはWorker対象外。Coordinatorが実差分と局所Evidenceで受入する。実ブラウザ確認が行えない場合は明示し、SSRテストを実画面確認と呼ばない。

## Coordinator受入Evidence

attempt1 Report回収、指定4ファイルの実差分を確認。正規compiled project-maps39件をCoordinatorでも確認（fail0・skip0）、Worker typecheck・対象lint成功。toolbar DOM順・tablist外button・aria-label/title・loading/disabled、Repository名保持とID別行、Provider非表示のみ・内部契約維持を確認。responsive CSSのbreakpoint/flex縮小/44px操作面を確認。実Browserの狭幅とfocus描画は未確認でありSSR検証とは区別する。

Web PR #37が取り込み済みのため、最新develop履歴を統合し新PRへ引渡す。UI Source commit `15ead0f`、統合head `b688522`。統合前後の全tree内容一致、developとの最終差分は指定4ファイルのみ。
