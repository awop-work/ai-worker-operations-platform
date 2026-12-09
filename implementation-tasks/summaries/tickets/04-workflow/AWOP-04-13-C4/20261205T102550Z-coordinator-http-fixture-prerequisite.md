# AWOP-04-13-C4 初期Planの最後の枠を競うHTTP試験

- Worker: coordinator
- Attempt: 改訂7の報告確認
- Outcome: blocked
- Execution Repository: control-plane
- Updated At: 2026-12-05T10:25:50Z

## 検証

WorkerはHTTP統合試験のバイナリをコンパイルできた。指定した試験はまだ存在せず、実行は0件だった。Workerの環境では専用PostgreSQLに接続するための設定が使えず、試験コードの追加とDBの操作は行われなかった。[Worker報告](20261205T102502Z-slot-1-attempt-06.md)

Coordinatorはコンテナの公開先がループバックであることと、コンテナ内の既存管理接続にはDBを作成する権限があることを読み取りで確認した。既存のDBに書き込まず、新しいDBも作成していない。Workerから新設の専用DBへ接続する手順と、失敗時にそのDBだけを片付ける手順が残る。

## Follow-up

公開HTTPで、先行処理の確定時は容量不足を返して部分保存がなく、取り消し時は必要な行を1組保存することを、同じ専用DBで確認する。統合試験のコンパイルと、対象の実行結果は別々に記録する。
