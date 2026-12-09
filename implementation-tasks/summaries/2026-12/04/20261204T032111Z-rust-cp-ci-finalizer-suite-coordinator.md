# FinalizerのPostgreSQL回帰試験 実行Summary

- Task: rust-cp-ci-finalizer-suite
- Worker: Coordinator
- Attempt: 手動実装・検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-04T03:21:11Z

## 実行結果

[Workerが整理した試験](./20261204T031003Z-rust-cp-ci-finalizer-suite-slot-1-attempt-01.md)を既存のRust CIに追加した。移行済みの合成C6試験データを1回用意し、同じPostgreSQLサーバー内で試験ごとのDBを複製する。拒否試験も正常系と同じ受理済みの検証証跡を使い、継続の証跡がない状態で既存の拒否条件を検証する。

## 変更Path

- `.github/workflows/ci.yml`
- `crates/awop-control-plane/src/runner_finalizer_automatic_test.rs`
- `crates/awop-control-plane/src/runner_finalizer_queue_test.rs`
- `crates/awop-control-plane/tests/fixtures/finalizer_ci.sql`

## 検証

- 既存のローカルPostgreSQLで80件のMigrationを適用・照合した。CIから抽出したCargoコマンドで、自動処理の拒否と受理・再送、並行配送、期限切れ割当の再取得、手動操作3段階の5件が成功した。
- 試験後も元の試験DBにFinalizer命令が0件であることを確認した。この実行で作成した試験DB6件を削除した。
- CIのシェル構文と `git diff --check` は成功した。

## Findings

- GitHub Actionsでの実行は未確認。

## Follow-up

- 既存CIへの追加が残るDB試験はローカルバックアップ復元1件。
