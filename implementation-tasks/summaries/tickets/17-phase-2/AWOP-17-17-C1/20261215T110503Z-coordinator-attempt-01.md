# AWOP-17-17-C1 TypeScript・JavaScriptの宣言と参照の確認

- Worker: coordinator
- Attempt: 手動確認 01
- Outcome: completed
- Execution Repository: awop-runner
- Updated At: 2026-12-15T11:05:03Z

## 実行結果

TSとJSで、再エクスポートを経由した呼び出しの宣言先を特定した。別ファイルの改名で未解決件数が消える不具合も直し、履歴4版で読み込み2件・呼び出し1件・未解決1件を確認した。 [担当者の検証記録](./20261215T110322Z-slot-1-attempt-02.md)

## 変更Path

`analyzers/typescript/bridge.ts`、`analyzers/typescript/static-code-graph.ts`、`crates/awop-runner/src/analysis/legacy_typescript.rs`、`crates/awop-runner/src/analysis/draft.rs`

## 検証

型検査と単体5件、Rustのブリッジ5件・送信2件を確認。固定Git応答から初回解析と送信・再送を実行し、出力を専用PostgreSQL 16に保存した。改名と変更の差分、別リポジトリの更新には試験用の入力を使用した。各版で履歴APIの応答をWebのクライアントと表示部品に渡して、関係の向き、未解決件数とリンク先を照合した。

## Findings

以前は未解決の合計しか渡らず、別ファイルの改名で1件から0件に変わった。呼び出し元と位置も渡すようにし、未解決のまま保持できた。旧形式の再送も一致した。

## Follow-up

認証・Gitと通信相手は試験用。既存の件数だけの履歴について、参照位置の推測や書き換えは行わない。
