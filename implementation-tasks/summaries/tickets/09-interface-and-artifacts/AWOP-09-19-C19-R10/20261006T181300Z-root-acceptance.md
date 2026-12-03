# AWOP-09-19-C19-R10 受入Summary

- Worker: `root`
- Attempt: 手動記録／実Runner・Web受入
- Outcome: `completed`
- Execution Repository: `protocol`、`runner`、`control-plane`、`web`
- Updated At: 2026-10-06T18:13:00Z

## 実行結果

初期分析にコミット固定のTS/JS静的コードグラフを追加した。Protocolのoptional契約、Runner AST解析と同梱TypeScript runtime、Control Planeのimmutable検証・atomic保存・明示的再解析、Webの読み込み／呼び出し切替を接続した。旧Draftと認可・Binding・Version fenceを維持する。

Runner 0.1.39を利用者の明示的許可後に署名・Apple公証し、ローカル配布物とCore・Appを更新した。既存サービスは再起動後running。HTTPダウンロードのSHA256は署名済みDMGと一致した。既存状態・前版App・旧配布物を保持した。

実awop-demoで管理者の通常画面から明示的再解析を開始し、Runnerから届いた下書きを確定した。固定コミットは504a6944aec65b5cf4e03c5cf47ed052c132bc58。新Map保存IDは61815c88-9e7f-45d1-a5df-9fd2e2a75429。Webの解析対象5ファイル、読み込み9件、呼び出し7件、未解決呼び出し19件を確認し、両グラフの切替を実操作・画面で確認した。保存済み表示名も引き継がれた。

## 変更Path

Protocol: runner-api/code-graph-contract.ts、map-change-set-draft-contract.ts、index.tsと対象Test。Runner: src/initial-analysis/static-code-graph.ts、generic-git-analyzer.ts、src/analysis/analysis-draft-parser.ts、packaging、package.json／lockと対象Test。Control Plane: baseline解析・永続化・read model・serialization・Runner ingress・server-bootstrap、prisma/migrations/20261007000000_code_graph_recursive_edges/migration.sqlと対象Test。Web: src/app/project-mapsと対象Test。詳細Scopeは親Ticket参照。

## 検証

- Protocol: build、126件成功。
- Runner: 型検査・build、関連31件成功。unsigned配布物検証と同梱AST parser smoke成功。署名・公証成功。
- Control Plane: canonical Web型検査とTest compile成功。関連36件成功、専用awop_testのPostgreSQL integration 1件成功。Prisma validate・対象Lint成功。開発DBへmigration適用。
- Web: 関連72件成功、最終型検査・対象Lint成功。
- 全所有Repositoryと仕様のdiff check成功。
- 実Runner受信→下書き返信→管理者確定→Webの読み込み／呼び出し表示を確認。

## Findings

静的解析の対応はTS/JS。動的呼び出し等は未解決として表示し、推測で関係を補わない。.env本文、symlink、submodule、未追跡変更、実コード実行は対象外。独立した0.1.38配布SourceへR10だけを反映して0.1.39を構築し、並行R9の未完了変更を配布しない。Commit・Push・PRなし。

## Follow-up

なし。
