# AWOP-05-10-R36 実行Summary

- Worker: Coordinator
- Attempt: 配布済みの準備通知とCLI検出を現行移植候補へ統合
- Outcome: partial
- Execution Repository: runner、control-plane、spec
- Updated At: 2026-12-07T07:09:08Z

## 実行結果

Stagingで使用したRunner 0.2.4のソース `f2165f7` とControl Plane `80a6048` を登録作業ツリーに照合した。先行する移植候補に不足していた準備通知、会話のCLI探索、初期解析の再起動対応、配布前マイグレーション検査の差分を統合した。先行のFinalizer照合とDEMO作成コマンドを保ち、通常Runnerで一般TaskのCommand Laneを開く条件も維持した。

## 変更Path

- Runnerの `crates/awop-runner/src/` 内の13ファイル。準備通知、実行ホストのないSession、CLI探索、初期解析のJournalと再接続が対象。
- Control Planeの `crates/awop-control-plane/` と `prisma/` 内の20ファイル。配布済みの `prisma/migrations/20261206010000_runner_request_preparation/migration.sql` を含む。
- specの `docs/migrations/rust/compatibility-matrix.md` と `implementation-tasks/05-local-runner/tickets/AWOP-05-11-production-task-transport.md`。

## 検証

- 両Repositoryの `cargo fmt --all -- --check` と `cargo check --locked --offline --workspace --all-targets` は成功。Control PlaneのCIと同じClippyも成功。
- macOSでRunnerの準備、CLI、初期解析、Checkpoint、会話、復旧の既存試験57件が成功した。失敗0件、既定の対象外3件。
- 隔離PostgreSQLで81件のMigrationを適用し、`browser_auth_http` の既存HTTP試験1件が成功した。準備通知が届く前後の依頼、旧Sessionの拒否、解析Route、保存済みの結果を確認した。試験用コンテナは終了後に削除した。
- 統合候補の13ファイルと20ファイルを登録作業ツリーに反映し、試験した内容との一致と差分検査を確認した。

## Findings

- Stagingの通常Runnerの準備通知は受領条件の照合に使う。配布版とControl PlaneのTask、Lease、取消しの経路を固定ソースで照合したが、署名済みRunnerのStaging一般Task実行は未確認。レビューの修正要否に関するJevの判定は確定に至らず、Coordinatorは配布元と正式な子Ticketの受入を確認して判断した。指定読取範囲ではControl Planeの固定ソースが不足したため、部分報告は差し戻した。[受入範囲のレビュー](../../../2026-12/07/20261207T064806Z-review-g1-staging-limited-task-supported-entry-slot-1-attempt-01.md)
- R11で試験用Guestの4資源は受入済み。一般提供の実行OS境界とProvider通信のGateは残る。親TicketのR11状態を子Ticketの現在の状態とそろえた。

## Follow-up

- 統合候補のCI、署名・公証済みRunnerとStagingでの準備通知、Finalizer復旧、限定Taskの受入。
- この候補から初期解析の固定Demo／合成Source回帰を再確認し、既存CIへの供給元を確定する。
