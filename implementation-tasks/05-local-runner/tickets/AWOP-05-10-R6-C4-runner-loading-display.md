# AWOP-05-10-R6-C4: Runner読込中も導入案内を表示する

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 親：AWOP-05-10-R6
- 所有Repository：awop-web
- 依存：AWOP-09-11-R5（DONE、現行Runnerメニュー）
- Group Branch：coordination/awop-runner-download-20261001
- Integration target：develop（Web）

## 目的・承認済み表示

Runner情報のAPI応答待ちでPersonalRunnerStatusがearly returnするため、Runnerを導入・対応OS・Download欄まで隠れる。利用者は、稼働状況だけを読込中とし、導入案内と対応OSを常時表示、配布情報未取得のDownloadは無効、正常Metadataの取得後だけLinkを有効とする修正を依頼した。

## Write Scope

- `src/app/current-user/CurrentUserMenu.tsx`
- `tests/current-user/render.integration.test.ts`
- `tests/current-user/interaction.integration.test.ts`

## 制約

既存Componentを最小分離して常時表示する。読込中、取得失敗、配布情報なしを区別し、取得失敗の再試行は維持する。URLやMetadataを捏造しない。正常時の自分のRunner一覧・配布Link・独立開閉を保持する。API分割、Backend、Cache、依存追加、無関係な文言・レイアウトの変更は不要。署名待ちの親Gateと独立したUI修正として進める。

表示順序は現行の「自分のRunner／その読込・エラー表示」→「Runnerを導入」とする。導入欄を上へ移す変更は依頼されていないため行わない。

## 受け入れ条件

- [x] 初回読込中と再試行中に導入案内・対応OS・無効Downloadを表示する
- [x] 読込中のDownload未取得理由と、取得失敗時のエラー・再試行を明確にする
- [x] 正常な配布情報を取得した場合だけ既存Linkを有効にし、一覧表示を保持する
- [x] 既存Render／Interaction検証に必要最小限の回帰を加え、対象型検査・Lint・diff checkに成功する

## Coordinator Handoff

現行Worker Web WorktreeのGroup Branchを使う。対象Componentと既存Testは通常Webと同内容であり、そのまま修正可能。C1のREADME／gitignore差分とdist-test生成物は既存成果として保持する。通常Webには他者の別作業差分が多数あるため、Workerは編集しない。Coordinatorが対象差分だけ反映する。Stage・Commit・Push、外部取得・ブラウザ操作は不要。

## Coordinator受入確認

2026-10-01：attempt 1の型検査・対象Lint・Render／Interaction 14件成功を確認。attempt 2の実差分で稼働状況→導入欄の順序を確認し、対象Lint・diff check成功を確認した。読込／再試行／取得失敗でも導入欄を維持し、正常な配布情報だけ既存Linkを有効化する。通常Webへ対象2ファイルだけ反映。他の作業差分は保持し、Staging反映・画面操作は行っていない。
