# Rust Control Plane CIのDB試験4件を登録

- Task: rust-cp-ci-shared-db-cases
- Worker: coordinator
- Attempt: manual-ci-shared-db-cases
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-04T02:44:39Z

## 実行結果

既存のRust DBジョブに、Artifact補償、Checkpoint結果の再送、依存タスクの版確認、バックアップ世代の検査・保持の4件を追加した。既存ジョブが作成する専用DBを共用する。Checkpoint試験では従来のローカル試験DB名に加え、CI専用の `awop_cp_fixture` を認める。

## 変更Path

- `.github/workflows/ci.yml`
- `crates/awop-control-plane/src/runner_task_checkpoint_store.rs`

## 検証

- ワークフローをYAMLとして読み、既存ジョブから抽出したシェルを `bash -n` で検証した。
- 既存のローカルPostgreSQL内に今回専用のDBを作成し、マイグレーション80件を適用・照合した。ワークフローから抽出した4件のCargoコマンドは4件成功、失敗0、未実行0。終了後に今回のDBを削除した。
- 対象の `git diff --check` が成功。

## Findings

- `3dc0c73` を起点とする作業ツリーのCI設定で、未選択の既存試験は13件から9件に減った。GitHub Actionsでの実行は未検証。
- 条件付きの互換性差は、移植計画の表では当初30項目、現在23項目。これらを個々の条件として数えると54件が残る。CIの試験数は別集計。

## Follow-up

- 旧Artifactボリューム、Finalizer用の初期データ、単一Projectの復元、Map適用の残る試験を組み込む。
