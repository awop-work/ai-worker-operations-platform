# AWOP-09-19-C11-D2 復旧READのローカルPostgreSQL検証

- Worker: Coordinator
- Attempt: 専用Fixtureによる認証済み復旧READの実行
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T16:34:51Z

## 実行結果

現行セッションから同じRunnerの期限切れ旧割当を取得できた。対象違いの場合は候補を返さず、確認処理は記録せずに保留し、元の割当行は変わらなかった。後半の否定系試験はFixtureのセッション制約違反で停止した。

## 変更Path

- なし。

## 検証

- 分離したローカルPostgreSQLへ80件のMigrationと既存のFinalizer Fixtureを適用した。対象の `finalizer_recovery_read_observes_only_the_expired_old_assignment` を `--ignored` 付きで1件実行した。
- 正常結果と対象違い、CONFIRM保留、行の不変を確認した後、試験が失敗した。同じRunnerの現行セッションが接続済みのまま、旧セッションをオフラインへ変更したことで一意性制約に違反した。後続の否定系は未実行。作成した専用データベースと試験ロールは削除した。

## Findings

- `runner_finalizer_queue_test.rs@f241d3bd:49–92` の前半で公開された照合結果と元の行を確認した。試験後半の旧セッション変更は `runner_sessions_active_key` に反する。
- `runner_finalizer_queue.rs@544cf2d2` のREAD候補はSnapshotの状態と内容を確認する。既存の `verification_fence.rs@cebd3d58` にある最新承認、Taskの基準と検証済みImpactの確認は追補が必要。

## Follow-up

- 既存の検証条件を再利用し、成立する旧Leaseや権限の不一致を使って否定系を通す。別環境への配布や復旧後の継続はこの記録の対象外。
