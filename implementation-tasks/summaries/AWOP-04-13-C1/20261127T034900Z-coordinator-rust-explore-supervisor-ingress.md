# AWOP-04-13-C1 Explore の Supervisor 応答と完了

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T03:49:00Z

Explore Review の Supervisor 応答で、出力にサーバーが決める担当者が含まれる場合、Rust が501を返す差を再現した。旧版と同じ `409 TASK_TRANSPORT_INGRESS_REJECTED` に修正した。未知の次操作、Supervisor ID、Task 状態、本人・他人の担当者指定の5ケースで拒否し、結果行を保存しないことを実 HTTP と PostgreSQL で確認した。固定旧版の対象テストも通過した。

正式な応答は、未解決 Gate があれば409となる。Gate 解決後に204で受理され、Task が DONE になった。同一結果の再送は204で、その指示の結果行は1件だった。Provider 監査に必要な情報を持つ合成 Runner メッセージを使い、空の DB から既存 Browser HTTP の一連の回帰とともに通過した。
