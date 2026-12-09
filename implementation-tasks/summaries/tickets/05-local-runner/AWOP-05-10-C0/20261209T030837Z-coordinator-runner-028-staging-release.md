# AWOP-05-10-C0 Rust Runner 0.2.8の公証とStaging接続

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-09T03:08:37Z

## 実行結果

旧TypeScriptの常駐実装と配布ツールを撤去したPR #76を `main` の `9493804fc218cf3b1e61a86e9d2beb75ddbb7c95` に取り込んだ。マージ後のGit treeは必須CIの合格時と一致した。同じソースから署名・公証した0.2.8をこのMacの常駐Runnerへ適用し、既存の登録でStagingに再接続した。[Runner PR #76](https://github.com/awop-work/awop-runner/pull/76) [必須CI](https://github.com/awop-work/awop-runner/actions/runs/48212637445)

## 変更Path

- `crates/awop-runner/`、`crates/awop-runner-release/`、`xtask/`、`scripts/`、`package.json`
- `tests/unit/runner-app-removal.test.ts`、`tests/unit/runner-onboarding-finish-button.test.ts`、`tests/unit/runner-onboarding-start-button.test.ts`、`tests/unit/runner-onboarding-uninstall.test.ts`

## 検証

- Swiftの試験4件が旧Node起動引数を使っていた。Rust実行ファイルを指定する形にそろえ、4件を一括で再実行して成功した。最終コミットのRust、macOS画面・結合、未署名配布物の必須CIも成功した。
- AppとDMGのApple公証が受理された。Developer ID署名、公証チケット、DMGのSHA-256、同梱Appを検証した。DMGのSHA-256は `0ba089d553fa4de9d9e7c5d62ab7f9789f8d047566aca071888ea1a6e2ad22c0`。
- 既存の更新コマンドで0.2.7から0.2.8へ切り替えた。登録内容の一致、同梱Rust実行ファイルと導入済み実行ファイルの一致、常駐Runnerの接続を確認した。

## Findings

- GitHubのRunner Releaseは署名に必要な環境設定が空のため停止した。0.2.7でも使用したMacの既存Developer IDと公証設定で配布物を作成した。[Runner Release実行記録](https://github.com/awop-work/awop-runner/actions/runs/48215218157)

## Follow-up

- なし。
