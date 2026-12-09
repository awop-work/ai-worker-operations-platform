# AWOP-10-04-C1 復元後の既存WAITING維持

- Worker: Coordinator
- Attempt: `5625a66e-725b-4b7a-8dfa-a1a3351fe8fa` の実DB検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-05T11:45:00Z

## 実行結果

旧版 `26d9455` のRestore試験にあった、すでに待機中のTaskの保持を、既存Rust試験に追加した。実DBで、待機理由 `DEPENDENCY`、待機情報、Taskの版・更新時刻・履歴を保持し、旧Executionだけが一度失効すると確認した。同じ試験で、実行中のTaskは `RUNNER_RECONNECT` 待機に移り、旧Browser・Runnerセッションと資格情報が失効した。復元前の不整合時には、新世代に進まず変更を巻き戻した。[Worker実行記録](20261205T114254Z-slot-1-attempt-01.md)

## 変更Path

- `crates/awop-control-plane/tests/restore_database.rs`。Rust製品コードとCIの選択条件の変更なし。

## 検証

- Workerの `cargo test --locked --offline -p awop-control-plane --test restore_database --no-run` は成功した。Coordinatorは同じソース `9c876541` から生成された実行ファイルで、専用PostgreSQL 16の `restore_rolls_back_conflicts_and_invalidates_old_work_atomically` を実行した。1件成功、失敗・スキップ0件。
- 既存のローカルPostgreSQL内で、専用DBに80件のマイグレーションを適用して復元試験用に複製した。最初の試行で合成資格情報の形式と合成Claim IDが既存制約・試験定義に合わなかったため、専用データだけを修正した。検証後は今回のDB 2つ、専用ロール、一時接続ファイルを片付けた。
- `git diff --check` 成功。バックアップ世代の整合検査・保持は同じRust実装を含む先行実DB試験の記録を使用した。[先行の試験結果](../../../2026-12/04/20261204T024439Z-rust-cp-ci-shared-db-cases.md)

## Findings

- Worker報告は実DBの実行前に提出された部分報告。ここに記載したPostgreSQLの結果はCoordinatorが取得した。
- 実際のBrowser再ログイン、外部バックアップの取得、配布版の実行はこの検証の対象外。
