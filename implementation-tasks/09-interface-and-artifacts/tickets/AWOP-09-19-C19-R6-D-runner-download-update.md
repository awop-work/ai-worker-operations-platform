# AWOP-09-19-C19-R6-D: 進捗報告Runnerのダウンロード配布更新

- 状態：DONE
- 所有Repository：awop-runner
- Group Branch：coordination/initial-analysis-progress-20261006
- 優先度：P1
- 見積もり：1人日
- 依存：AWOP-09-19-C19-R6-R（DONE）、AWOP-09-19-C19-R3-D（DONE）
- 対応要件：親R6と利用者の配布物更新依頼。現在のダウンロードは0.1.34でR6を含まない。

## 目的

現在の0.1.34の既存修正を保持した進捗報告対応0.1.35を準備し、Coordinatorが署名・公証後にローカルダウンロードDMGとrelease metadataを更新する。実インストール・既存分析の再実行・Commit・Pushは別工程で行わない。

## Write Scope

- `dist/r6-download/` 配下のみ。隔離TypeScript Source、Test、compile、verified unsigned distribution、handoff。

## 入力と実装計画

- 現在配布された0.1.34の完全なTypeScript入力は仕様Repositoryの `acceptance-artifacts/AWOP-09-19-C19-R3-D/attempt-02/source/`。対応する署名済み配布物は同R3-Dの `signed/awop-runner-0.1.34/`。これらを読み取り専用の基準入力とし、独立したstagingへ必要Sourceと依存をコピーする。共有node_modulesの書換えや旧Artifactの削除をしない。
- 受入済みR6-Rの5つのRuntime File（initial-analysis/runner、generic-git-analyzer、initial-analysis-production-loop、remote-cancel-production-host、task-transport-http）の差分だけを基準Sourceへ適用する。Groupのその他差分を丸ごと反映しない。対応R6 Test3件を保持する。
- R6 Protocolの受入済みdist/runner-api/initial-analysis-transport.jsとd.tsを独立stagingのProtocol packageへ反映する。公開固定SHAとlockfileの依存SHAは変更しない。埋込Contractの入力checksumと実体を記録する。
- stagingのpackage/lock root versionだけ0.1.35へ更新。正式packagerを使い、現在の0.1.34の同梱Node runtimeとarchive provenanceを再利用してoffline unsigned distributionを準備する。
- Typecheck・TS/Native compile、進捗44件とR3/R76の今回関連する保持回帰を検証。古い無関係な全体検証を儀式的に繰り返さない。
- 0.1.34の全compiled Runtimeとの比較を行い、R6が必要とする変更だけが差分になっていることを確認する。差分が他にあれば必要理由と最小是正を報告する。compiled-only overlayは行わない。
- 既存Artifactを削除せず、DMG作成が制限内で失敗してもverified distributionと正確な不足を保持してCoordinatorへ引き渡す。

## 受け入れ条件

- [x] TypeScript基準入力とR6限定差分が明確で、0.1.34の既存修正を保持する。
- [x] 0.1.35の型検査・compile・必要局所回帰が成功する。
- [x] official unsigned verifierが成功し、配布Appに進捗ReporterとHTTP接続・Protocol parserが含まれる。
- [x] Sourceと配布modulesのchecksum・実体・署名公証用Commandをsanitized handoffへ残す。
- [x] Coordinatorが署名・公証とDMG公開、release metadata・公開URLからの取得検証を完了する。Workerはこの工程を実行しない。

## Gateと制約

Workerは外部接続、秘密値取得・出力、Apple/GitHub送信、署名、公証、実インストール・Runner再起動・実解析、通常Checkoutへの書込、Commit・Pushを行わない。現在のGroup SourceとR3の成果を保持する。Scope内stagingだけを編集する。Coordinatorの署名・Apple公証とローカルdownload更新は別の受入Gateとし、unsigned準備だけで公開完了としない。

## Coordinator配布受入Evidence

2026-10-06: 利用者がApple公証へのApp本体・同梱Runtimeの送信とローカルダウンロード更新を明示許可。既存Developer ID Applicationと利用者指定Provisioning Profile、既存AWOP_RUNNER_NOTARYを使用した。認証値の取得・出力は行っていない。

Workerの隔離0.1.35 Sourceは型検査・TS/Native Build・44対象Test（失敗/skip0）が成功。0.1.34の142 Runtime moduleと比較し、差分はR6の5moduleだけ。Coordinatorは元AppのNode署名検証後にruntimeを供給し、official unsigned build/verifyを完了。unsigned準備中の単体Node署名の結果とは区別し、最終候補はofficial require-signedでNodeを含む全Appを検証した。相対symlinkを保持した候補で署名・Apple公証・staple・DMG生成が成功し、署名済みdistributionと実DMGのofficial verifierも成功した。

成果物は `acceptance-artifacts/AWOP-09-19-C19-R6-D/` に保持。署名済みDMGを通常Webのpublic/runnerへ配置し、Control Planeのrelease metadataを0.1.35へ更新。元0.1.34と変更前metadataを保持した。実HTTPS download URLから取得してSHA-256一致を確認し、実ブラウザーのRunner導入画面でリンクが0.1.35を指すことも確認した。公開DMGのSHA-256は `b172b659154b4fa3e3ec6da6ded57d9525ee43bae4d2fb04bf500ea6c76f2078`。

Installed App・登録・Credential・Journal・Repository bindingsは変更していない。実分析の再実行、GitHub送信、Commit/Push、Mergeは未実施。0.1.35の実インストール後の実分析は今回の配布受入とは別の確認対象。
