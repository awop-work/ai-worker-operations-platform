# AWOP-17-17-C8 PHPの宣言と参照の確認

- Worker: coordinator
- Attempt: 手動確認 01
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-15T15:21:10Z

## 実行結果

PHPの固定Git入力を通常のRunnerの解析・保存用データ作成と再送に通し、専用DBから履歴API、Webの構成マップまで照合した。 [担当者の検証記録](./20261215T151158Z-slot-1-attempt-01.md)

## 変更Path

Runnerの `crates/awop-runner/src/analysis/php/` と `analysis/mod.rs`、`analysis/multilingual/mod.rs`。

## 検証

担当者の解析試験69件が成功。別途、合成したGit入力を通常処理で解析した初版を専用PostgreSQLに保存し、改名、更新、変更なしを含む4版で参照方向、未解決件数と当時のファイルリンクを検証した。履歴HTTP応答をWebのAPIクライアントと表示コンポーネントに渡して照合した。

## Findings

8辺（読み込み3件、呼び出し5件）を維持した。可変関数や動的なメソッド呼び出しに対して未解決3件を保持し、呼び出し先を推測しなかった。

## Follow-up

初版は実際の解析出力を使用し、履歴の増分入力は検証用に組み立てた。実リポジトリへの接続や実機での登録は行っていない。
