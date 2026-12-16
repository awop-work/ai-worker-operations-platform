# AWOP-17-17-C9 Swiftの宣言と参照の確認

- Worker: coordinator
- Attempt: 手動確認 01
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-15T15:26:18Z

## 実行結果

Swiftの固定Git入力を通常のRunnerの解析・保存用データ作成と再送に通し、専用DBから履歴API、Webの構成マップまで照合した。 [担当者の検証記録](./20261215T152255Z-slot-1-attempt-01.md)

## 変更Path

Runnerの `crates/awop-runner/src/analysis/swift/` と `analysis/mod.rs`、`analysis/multilingual/mod.rs`。

## 検証

担当者の解析試験74件が成功。別途、合成したGit入力を通常処理で解析した初版を専用PostgreSQLに保存し、改名、更新、変更なしを含む4版で参照方向、未解決件数と当時のファイルリンクを検証した。履歴HTTP応答をWebのAPIクライアントと表示コンポーネントに渡して照合した。

## Findings

5辺（読み込み1件、呼び出し4件）を維持した。型を特定できない動的な呼び出しに対して未解決1件を保持し、呼び出し先を推測しなかった。

## Follow-up

初版は実際の解析出力を使用し、履歴の増分入力は検証用に組み立てた。実リポジトリへの接続や実機での登録は行っていない。
