# AWOP-09-08-R2 添付の参照復活と削除予定の解除

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T03:14:00Z

C8 の添付復旧 Worker に、保全が必要になった添付の再照合を追加した。有効な Task または同一 Project の DRAFT／CONFIRMED Evidence の参照を検出すると、暗号化本体のダイジェストとサイズを照合し、削除開始前の予定を解除する。ATTACHED の段階では古い保持起点を解除する。実行直前の判定にも、保存済み Evidence の確認を追加した。対象は `artifact_retention.rs` と `artifact_recovery.rs`。

隔離 PostgreSQL で定期処理を起動し、参照が戻った添付が ATTACHED に復帰し、取消監査が1件だけ残ることを確認した。本体がない添付は復帰せず、参照が見つからない添付も削除されなかった。試行再開、60日・90日の境界、参照復帰の3試験、Rust の通常試験137件、整形確認が通過した。

通常添付の自動削除には、Task、Human Gate、Decision、Release Evidence の全有効参照と最後の解除時刻が必要になる。現在の保存データでは全経路の解除時刻を確定できないため、自動削除の候補選定が残る。今回の処理では既存の添付本体を保全する。
