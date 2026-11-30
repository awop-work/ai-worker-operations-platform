# R4 Finalizer の終端 Journal を受け入れ

`rust-r4-runner-finalizer-terminal-journal` revision 2 の第2試行を Coordinator が受け入れた。[作業報告](20261124T083337Z-rust-r4-runner-finalizer-terminal-journal-slot-2-attempt-02.md)

実 checkout の `crates/awop-runner/src/finalizer.rs` は `0fad4e597689`。隔離した実 Journal では保存済み `UNKNOWN` を置換できない。Finalizer の回帰テスト2件は、確定済み状態なら外部操作を繰り返さずに再観測し、未確定の `STARTED` だけが初回結果を保存することを確認した。実 Journal 1件、Finalizer 2件とも成功した。既存の import 順序に formatter 差が残る。

後続の実 v1 Journal アダプターは保存形式と終端結果を保持する。既存輸送への通知連携は R4 サービス統合で検証する。
