# R2-W09 Git操作の再開とDB復元の試験

- Worker: Coordinator
- Attempt: 手動記録 05
- Outcome: completed
- Execution Repository: control-plane、spec
- Updated At: 2026-12-20T14:55:51Z

## 実行結果

[前回の結合試験](./20261220T142405Z-R2-W09-integration-coordinator-attempt-04.md)の後、awop-control-plane #209 の `33d01b31200e` でGit操作の再開試験が失敗した。同じ試験を専用PostgreSQL 16で再現し、復元試験のデータも点検した。`4627d85ced93` で次の2件を修正した。製品の処理やCI設定は変更していない。

## 変更Path

- [`crates/awop-control-plane/src/runner_finalizer_queue_test.rs`](./20261220T143648Z-R2-W09-finalizer-resume-test-slot-1-attempt-01.md) で、競合判定の入力からWorkflowの共通関数で照合値を作るようにした。従来は試験が判定記録全体を使っており、正常な再開も拒否されていた。
- [`crates/awop-control-plane/tests/restore_database.rs`](./20261220T144202Z-R2-W09-restore-test-fixture-slot-1-attempt-01.md) で、完了後のデータを複製した段階で失効済みだった命令と解放済みの枠を含め、復元前に作業を実行中の状態に戻すようにした。

## 検証

- `cargo test --workspace --locked --offline --lib -- --ignored --test-threads=1` で手動・自動処理5件を実行した。復旧4件はそれぞれDBを複製し直し、`--exact` で実行した。すべて成功した。証跡を変更すると再開を拒否し、元に戻すと受理した。再送でも同じ実行IDを返した。
- 同じ試験用サーバーでブラウザなど前段56件を実行し、そのデータを複製して `cargo test --workspace --locked --offline --test restore_database -- --ignored --test-threads=1` を実行した。セッションの失効1件と保存期限の処理2件を含む60件が成功した。前回の82件と一部重複する。
- `cargo fmt --all -- --check`、`cargo clippy --workspace --all-targets --locked --offline -- -D warnings`、`git diff --check` が成功した。GitHubのControl Plane CI（実行番号50639079813）も成功した。DB試験、専用PostgreSQLの停止、最終チェックまで確認した。

## Findings

- [AC-17](../../../../requirements/12-acceptance-scenarios.md#ac-17-backup復元後の旧実行拒否) のうち、復元時にデータが不整合なら変更を取り消すこと、整合した場合は旧実行と命令等を失効させて作業を待機に移すことを確認した。以前から待機中だった別の作業の履歴は変わらなかった。
- 切り分け中に招待確認コードの同時発行試験で2件目の応答が想定と異なることが1回あった。専用DBを作り直した個別試験5回と上記の60件では再現しなかった。原因は未特定。今回、招待処理とその試験は変更していない。

## Follow-up

[実行順](../../../EXECUTION_ORDER.md#r2-w09)に記載した取り込み時の確認と、実環境での復元試験は別に行う。招待の同時発行試験が再び失敗した場合は、応答コードと発行件数を照合する。
