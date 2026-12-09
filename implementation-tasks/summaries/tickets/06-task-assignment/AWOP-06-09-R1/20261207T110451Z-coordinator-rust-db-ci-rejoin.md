# AWOP-06-09-R1 実行Summary

- Worker: `coordinator`
- Attempt: 同時受領・Finalizer復旧の統合実DB検証
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-07T11:04:51Z

## 実行結果

PR #179の `38a5020` で成功していた同時受領1試験とFinalizer復旧4試験を、Control Plane `3dc0c73` 上の作業ツリーへ戻した。既存の復元拒否試験と一緒にRust CIの実DBステップを回し、PostgreSQL 16で移行SQL 81件を適用した。50試験が成功し、失敗・スキップは0件だった。

## 変更Path

- `.github/workflows/ci.yml` — 移行済みの試験DBから同時受領専用DBを複製し、認証済みの受領試験を選択する。Finalizer復旧は各ケースの直前に同じ専用DBを健全なfixtureから再作成する。追加した5件は個別の成功行を確認する。
- `crates/awop-control-plane/src/runner_task_receipt.rs` — 既存の依存・再送試験を保持し、同時受領を戻した。製品コードの内容は変わっていない。

## 検証

- 更新後の `Run Rust database contract tests` を一つの専用PostgreSQLで実行。異なるProjectの認証済みRunnerをサービス上限1で競合させ、受理が1件、拒否側の対象副作用が0件で、TaskとQueueが更新されないことを確認した。
- Finalizerの旧割当の照合、結果不明の報告、手動再開、改変した再開証拠の拒否、復元の正常系と拒否系、バックアップ保持が成功した。実行後に対象コンテナの削除を確認した。
- `git diff --check`、対象Rustファイルの `rustfmt --edition 2024 --check`、対象runブロックの `bash -n` が成功した。CIのblobは `b5569be7`、受領ソースはPR #179と同じ `1960db43`。

## Findings

- Workerの[受領試験の実行Summary](./20261207T110125Z-slot-1-attempt-02.md)と[Finalizerの実行Summary](../../09-interface-and-artifacts/AWOP-09-19-C11-D2/20261207T105553Z-slot-1-attempt-01.md)を、現行の差分と検証結果で確認した。
- Runner CLIの上限拒否は、旧TSとRustの両方が理由コードを返す。再試行時刻を返すBrowser受付は別の契約で、今回の回帰の範囲外とした。

## Follow-up

- 統合版をGitHub Actionsで再検証する。現在の作業ツリーで未追跡の `crates/awop-control-plane/tests/fixtures/finalizer_ci.sql` はCIが読むため、公開する版に含める。
