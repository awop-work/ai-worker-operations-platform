# AWOP-09-11-R3: Project画面の文言とRepository一覧レイアウト

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日
- 関連親チケット：AWOP-09-11
- 対応要件：[08](../../../requirements/08-maps.md) §13（MapとBaseline MapのVersion）、[09](../../../requirements/09-interface-and-artifacts.md) §14.1（主要画面）・§14.3（Baseline Map初期解析画面）
- 依頼根拠：2026-09-30の利用者による文言・Repository表示修正依頼と変更案承認
- 依存：AWOP-09-11 `DONE`
- 所有Repository：`awop-web`

## 目的

Project画面の「構成と影響」を「プロジェクト構成」に変更し、Versionを指す「版」を「バージョン」とする。設定のRepository一覧で名前と基準Branch・状態の間に生じる大きな縦余白を解消する。

## Write Scope

- `src/app/projects/[projectId]/layout.tsx`（Navigation文言だけ）
- `src/app/project-maps/project-maps.tsx`（利用者向け文言だけ）
- `src/app/project-settings/project-settings.module.css`（一覧の高さ・整列だけ）
- `src/app/project-settings/project-settings.tsx`（表示修正に必要な場合だけ）
- `tests/project-maps/**`（既存文言期待値の更新だけ）
- `tests/project-settings/render.integration.test.ts`（必要な既存検証の更新だけ）
- `tests/console-navigation/navigation.render.test.tsx`（旧Navigation文言期待値だけ）
- `tests/project-navigation-label.test.ts`（Navigation表示文言のCI対象回帰検証）
- `tests/preview/browser-smoke.ts`（今回変更した旧文言期待値だけ）

## 受け入れ条件

- [x] Navigation・見出し・読取中等の対象文言が「プロジェクト構成」で統一される
- [x] 対象Map画面のVersionを指す「版」が自然な「バージョン」表記になる
- [x] Repository一覧の名前・基準Branch・状態が近接し、親パネルの高さによる過剰な縦余白がなくなる
- [x] 狭い画面・長いRepository名でも読め、他のresource一覧の表示を崩さない
- [x] Project Maps Navigationの文言を通常のCI対象Testで回帰検証できる
- [x] API・保存処理・認可・MapのVersion契約は変更しない

## 検証

- 対象の既存render Test、`tests/project-navigation-label.test.ts`、変更Path Lint、Typecheck、差分検査
- ローカル表示でRepository一覧を広い画面と狭い画面で確認する。新しい依存や大量のTestは追加しない
- 成功した同一Snapshotの検証は再実行しない。全体回帰は最終PR CIが所有する

## Coordinator開始確認

利用者が上記変更案を承認した。全WorkerはIDLE、Web Session WorktreeはcleanでHeadは既存受入済みLogin修正 `3a94a15`。Session Branchは仕様とWeb双方 `coordination/awop-11-02-c0`、Integration targetは`develop`。既存Sessionを使い、他Ticketの差分を変更しない。

一覧の `resourcePanel` の `height: 100%` とlistへのflex伸長、およびgridのstretchが縦余白の原因候補。既存CSSを最小限に直す。文言の「版」を機械的に別の意味まで置換しない。外部接続・Install・Commit・Push・DeployはこのWorker割当では行わない。

## attempt 1回収・継続

5ファイルの実差分を確認し、Reportを回収。Map render 5件、Settings render 10件、Typecheck、変更Path Lint、差分検査は成功。旧文言が残る既存Navigation／Browser smoke Testの期待値だけをScopeへ追加する。Workerはこの2ファイルを更新し、必要な局所検証を行う。同一Sourceの成功済み15件やTypecheckを儀式的に繰り返さない。Navigationのtsx Testは既定tsconfig.test.jsonのinclude外であるため、既存の実行方法を確認し、未実行は未実行と報告する。

Sandboxでのloopback拒否による表示確認はCoordinatorが権限付きローカルPreviewで所有する。WorkerはVisual未実施だけでpartialを返す必要はなく、追加Scopeの修正と局所検証が完了したらcompletedを返す。全Browser smokeの実行は今回不要で、今回のSettings表示だけを確認する。

## attempt 2回収・Coordinator確認

completed Reportと7ファイルの実差分を確認して回収した。追加2ファイルは旧文言期待値だけの変更でLint成功。専用Navigation renderのCompileは既存の重複Import・children型・Dashboard Fixture不足で失敗し、Navigation Testは未実行。既存の成功済みMap 5件・Settings 10件・Typecheckを再実行していない。

権限付きローカルPreviewは起動し、合成Settings画面でNavigationの新文言を確認した。ただしComputer Useはウィンドウ対象の切替・invalid element・native pipe closed・timeoutが続き、Repository一覧の広い／狭い画面の最終表示を確認できていない。この2項目は未チェックのままとし、正式TicketはIN_PROGRESSを維持する。Stagingは変更していない。プレビュー由来のnext-env.d.ts変更と生成dist-testは除去し、成果Source7ファイルを保持した。

## Coordinator最終表示確認・受入

ローカルPreviewを再開し、Chromeで合成ProjectのSettingsを観測した。広い画面ではRepository名の直下に基準Branch・状態が並び、旧表示の大きな縦空白はない。DevToolsのResponsive UIを390×844へ設定し、フォームの縦並び、一覧の名前・Branch・状態が収まり、横はみ出しや過剰な縦空白がないことを確認した。同じ画面の参加者一覧も読み取れる。長い名前のケースは実Browserで新規作成せず、既存の `min-width: 0` と `overflow-wrap: anywhere` が変更されていない実差分を照合した。

7ファイルの変更は承認された文言・局所CSS・既存期待値だけで、API・認可・保存処理に変更はない。成功済みの15件・Typecheck・Lintと上記表示確認でACを確認した。既存Navigation TestのCompile不備と未実行は後続の全体CIで確認する事項として残すが、文言修正の受入を妨げる新規失敗ではない。Stagingへの配置とPR作成はまだ行っていない。

## PR引渡し

利用者のPR作成依頼を受け、Web Sessionの対象7ファイルだけをCommit `0811e410ed3d903668f14e7e106dec967ff87674`へ保存した。取得した最新develop `e205a3a`からDelivery Branch `delivery/awop-09-11-project-copy`を作り、今回のCommitだけを競合なく適用した。最新developにある追加CurrentUser Testを削除せず維持する。

[通常Web PR #22](https://github.com/awop-work/awop-web/pull/22)をdevelop宛てに作成。Head `d403e9c3c3335236a3b5e4a538dc053d3b8f7e0e`、7ファイル、Draft=false、競合なし。PR本文に受入Summary・局所検証・既存Navigation Test未実行を記載。[Web CI](https://github.com/awop-work/awop-web/actions/runs/36673316988)は実行中。Web Session Worktreeはcleanで、製品差分を未Commitのまま残していない。Merge／Deployは未実施。

## PR #22レビュー指摘対応

レビュー指摘のうちNavigation文言の回帰検証不足（P2）は妥当。既存の `tests/console-navigation/navigation.render.test.tsx` は `tsconfig.test.json` の対象外で通常の `npm test` から実行されないため、Root Test `tests/project-navigation-label.test.ts` を追加して対象Layoutを描画し、Navigationの「プロジェクト構成」表示を検証した。旧文言へ戻すとこの検証が失敗すること、および通常の `npm test` で14件成功することを確認した。[PR #22](https://github.com/awop-work/awop-web/pull/22)のHead `84975dc495631304db28e95c65feaab525675f40` に対する[Web CI](https://github.com/awop-work/awop-web/actions/runs/36675593679)は成功。

レビュー指摘のうち正式Ticket不足（P2）も妥当。目的・対象範囲・受入条件・PreviewとCIの根拠を本Ticketと一覧へ記録する。
