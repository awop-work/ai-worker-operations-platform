# AWOP-09-22-C2 Rust 版の `task list`

- Rust の CLI と常駐 Runner の所有者限定ソケットに `task list` を接続した。既存の `TASK_READ_CONTEXT` で Project の Runner Binding を解決し、登録と Session に紐づく既存 `/api/runner/v1/tasks/read` を使う。
- 子タスクの報告は、旧 CLI が拒否する識別子の一部が送信されるため変更要求として回収した。旧版の入力制約を送信前に適用した。Runner の実チェックアウトで transport のテスト 5 件、同一ソースの使い捨て環境で CLI 引数と Unix ソケットのテスト 2 件が成功した。ソケットは制限付き環境で bind に失敗したため、合成テストに限って権限を確認して再実行した。
- 稼働中の Control Plane への問い合わせは未実施。`task receive`、`resume`、`watch`、`answer` と会話 CLI は残っている。
