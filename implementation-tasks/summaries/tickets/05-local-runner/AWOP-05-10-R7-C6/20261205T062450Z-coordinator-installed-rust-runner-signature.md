# AWOP-05-10-R7-C6 インストール済みRunnerの版と署名

- Worker: coordinator
- Attempt: 手動確認
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T06:24:50Z

## 実行結果

このMacのRunner CLIは、インストール済みのAWOP Runner 0.2.1を参照している。アプリと同梱のRust Runtimeの署名が、通常のmacOS環境で有効であることを確認した。

## 検証

- アプリの版と同梱のRelease Manifestの版はともに0.2.1だった。
- 制限下の署名検査ではmacOS標準の実行ファイルにも信頼エラーが出た。通常のmacOS環境で `codesign --verify --deep --strict` を実行すると、インストール済みアプリと同梱Rust Runtimeが検証を通過した。

## Follow-up

現行の移植修正を含む署名済み配布物の導入と、Stagingの公開APIを使うG1検証が残る。配布物の検査は現在のRunnerプロセスやStagingのタスク処理の証拠には含めない。
