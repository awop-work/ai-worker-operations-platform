# AWOP-09-19-C11-D2 Finalizer 結果の同時再送

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T02:45:16Z

固定旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` の Finalizer Queue は、同一結果が競合した場合に保存済みの結果と照合し、同一なら `DUPLICATE` を返す。Rust の HTTP 入口では、別トランザクションが更新を終えた直後の直列化競合が `503 FINALIZER_COMMAND_QUEUE_UNAVAILABLE` になった。隔離 PostgreSQL で、2リクエストが同じ指示行のロックを待つ状態を作り再現した。

Rust の配送処理は直列化競合とデッドロックで新しいトランザクションを開始し、認証・権限・指示・結果を照合し直す。コミット後の継続処理は既存の入口を使う。

- 同一結果の同時再送は `ACCEPTED` と `DUPLICATE` が1件ずつ。保存行のバージョンは1回だけ増え、異内容再送は `OPERATION_RESULT_MISMATCH`。
- 有効な取得期限内は同じ指示を再発行せず、期限後は同じ指示を再取得できる。失効 Snapshot では `PAUSED / PROJECT_SCOPE_DENIED` を返し、保存行のバージョンは変わらなかった。
- 取消しが先に保存された状態では未受理結果を拒否し、配送が先に確定していれば取消し後の同一再送は `DUPLICATE`。結果不明の `SAFE_STOPPED / REMOTE_STATE_UNKNOWN` は1回保存し、再取得対象から外れた。
- 自動 Finalizer の ON／OFF と未定義フィールドの回帰を含む3試験が通過。
