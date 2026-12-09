# AWOP-09-19-C11-D2 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-05T23:27:59Z

## 実行結果

手動Finalizerが再接続待機に入った場合、Task Assigneeの再開要求を受理する直前に旧Executionの確定証拠を再照合する。証拠が欠落、不一致、または競合する場合は再開しない。受理した場合は、元の証拠への参照を新Executionのトランザクションに保存する。

## 変更Path

- `crates/awop-control-plane/src/runner_finalizer_queue.rs`
- `crates/awop-control-plane/src/runner_finalizer_queue_test.rs`
- `crates/awop-control-plane/src/runner_session.rs`
- `crates/awop-control-plane/src/runner_task_resume.rs`

## 検証

- 既存のローカルPostgreSQLの専用DBでマイグレーション80件を適用し、`finalizer_resume_requires_intact_evidence` が1件成功。判定の欠落、不一致、失効を拒否し、認証済みRESUMEが有効な証拠で受理されることを確認した。再送時も同じ新Executionを返し、証拠の参照は1件だった。専用DBとロールは破棄した。
- `git diff --check` が成功。

## Findings

- 旧Finalizer割当は試験の前後で同一だった。証拠を改変した要求で新Executionや実行命令が増えなかった。
- 自動Finalizerと通常の手動Finalizerによる後続段階の選択、実配布は別途検証する。

## Follow-up

- 確定した前段の証拠を、最新検証を経た新Executionの段階選択で使う。覚えのない完了を前提に外部操作を進めない。
