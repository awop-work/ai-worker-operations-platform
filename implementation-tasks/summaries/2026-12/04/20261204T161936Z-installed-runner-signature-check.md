# このMacのRunner 0.2.1の署名検証

- Worker `coordinator`
- Attempt 手動確認
- Outcome `partial`
- Execution Repository `runner`
- Updated At 2026-12-04T16:19:36Z

## 実行結果

インストール済みRunnerはバージョン0.2.1と表示された。macOSの `codesign --verify --strict` は、アプリと内包する `awop-runner`、`awop-runner-runtime` のarm64コード署名を無効と報告した。手元に残っていた以前のコピーも同じ検証に失敗し、メイン実行ファイルのSHA-256はインストール済みのものと異なった。

## 変更Path

- なし

## 検証

- `plutil` で `CFBundleShortVersionString` を取得した。`codesign` の厳格な検証をローカルで実行し、実行ファイル2本とアプリ全体について結果を確認した。失敗の原因や発生時期は特定していない。

## Follow-up

- 現行修正を含み署名と公証を検証できる配布物が揃ってから、通常起動とStagingのG1を確認する。
