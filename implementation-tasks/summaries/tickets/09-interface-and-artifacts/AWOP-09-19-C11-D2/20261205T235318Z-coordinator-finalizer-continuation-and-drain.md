# AWOP-09-19-C11-D2 実行Summary

- Worker: `coordinator`
- Attempt: 手動検証
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-05T23:53:18Z

## 実行結果

再接続後の新Executionで最新の検証Snapshotと旧操作の確定証拠を照合し、完了済み段階を継続画面に表示する。Pushまで完了していればDraft PRだけを担当者が明示開始でき、Draft PRまで完了していれば新たな操作を出さない。親の旧Commit証拠がない場合や証拠の欠落・不一致では安全停止する。旧Finalizerの状態と結果は元の行に保持する。

## 変更Path

- `crates/awop-control-plane/src/browser_finalizer_read.rs`
- `crates/awop-control-plane/src/browser_finalizer_resume.rs`
- `crates/awop-control-plane/src/browser_finalizer_start.rs`
- `crates/awop-control-plane/src/runner_workflow_finalizer_queue.rs`
- `crates/awop-control-plane/src/runner_finalizer_queue.rs`
- `crates/awop-control-plane/src/runner_finalizer_queue_test.rs`
- `crates/awop-control-plane/src/runner_session.rs`
- `crates/awop-control-plane/src/bin/awop-db.rs`

## 検証

- 既存のローカルPostgreSQLの隔離DBで80件のマイグレーションを適用し、`finalizer_resume_requires_intact_evidence` が成功。Push、Draft PR、前段の欠落、内容差、証拠の改変・欠落、新しい未完了行を同じ試験に含めた。専用DBとロールを破棄した。
- `awop-db` を対象に含めて成功。変更差分の空白検査も通過した。

## Findings

- `check-drain-local` は、担当者の再開に適用された証拠まで一致する旧行だけを排出対象から外す。別操作、新しい実行、Lease、未処理の安全処理の排出条件を保持する。
- Stagingと本番のRust配布スクリプトは、対象配布物から検査済みの `awop-db` を選ぶ。現行のStagingデータでの実行と署名済みRunnerを用いた通し試験は残る。

## Follow-up

- 同じProtocol契約版を参照するControl Planeと署名済みRunnerをStagingで組み合わせ、既存の通常Taskの実行と再接続を確認する。
