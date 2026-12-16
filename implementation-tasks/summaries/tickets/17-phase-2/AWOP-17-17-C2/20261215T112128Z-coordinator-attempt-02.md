# AWOP-17-17-C2 Rustの宣言と参照の確認

- Worker: coordinator
- Attempt: 手動確認 02
- Outcome: completed
- Execution Repository: awop-runner
- Updated At: 2026-12-15T11:21:28Z

## 実行結果

Rustでモジュールの読み込みと関数呼び出しを確認した。同名の別宣言には結び付けず、マクロを未解決として保持した。TSとの混在例でも履歴4版の表示が一致した。 [担当者の検証記録](./20261215T110740Z-slot-2-attempt-01.md)

## 変更Path

`crates/awop-runner/src/analysis/` の共通入口とRust、`crates/awop-runner/Cargo.toml`、`Cargo.lock`

## 検証

本体と11文法を固定した。解析の試験は再実行で39件成功、2件除外。初回に出力上限の停止試験が失敗したが、単独でも再確認して成功した。試験用のGit応答を使い、通常の初回解析から送信と再送を確認。送信データを専用PostgreSQL 16に保存し、試験用の改名・変更・変更なしの更新を経て、履歴APIとWebの表示・版リンクを照合した。

## Findings

Rustの4ファイルでは確定2件・未解決1件、TSを含む8ファイルでは確定5件・未解決2件が全版で一致。動的な参照やマクロを実行しない。

## Follow-up

他の言語は個別に確認する。正式な配布は行っていない。
