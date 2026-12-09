# Rust Control Plane CIの試験選択

- Task: rust-cp-ci-selection-parity
- Worker: coordinator
- Attempt: manual-ci-selection-check
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-04T02:33:31Z

## 実行結果

旧比較版 `81a55d6` にある `#[ignore]` 32件のうち、当時のCIで選択される24件と未選択8件は、`3dc0c73` を起点とする現行作業ツリーでも同じだった。現行の40件は、CIの対象27件と未選択13件に分かれる。

## 変更Path

- なし

## 検証

- `81a55d6` のテストソースと `.github/workflows/ci.yml`、現行作業ツリーの同じ対象を照合した。現行のライブラリ試験はビルド済みのテスト実行ファイルで `--ignored --list` を実行し、ソースにある対象26件と一致した。結合試験14件はソースとworkflowの `--test` 指定を照合した。
- CIで選択される27件はライブラリ14件、結合13件。未選択はライブラリ12件、結合1件。今回実行したのは登録一覧の取得まで。GitHub Actionsでの実行や実DB試験はこの調査に含まない。

## Findings

- 旧比較版から未選択の8件は、Finalizer自動2件、Finalizerキュー3件、バックアップ2件、旧Artifactボリューム1件。現行版で増えた未選択5件は、Artifact補償、依存タスクの版照合、増分Mapと完了の2件、Checkpoint保存と再送。
- 現行CIの基本経路は `.github/workflows/ci.yml` のRust契約ジョブにある。Finalizerの5件は `runner_finalizer_queue_test.rs` と `runner_finalizer_automatic_test.rs` にある。既存テストはC6の承認済みSnapshotを必要とし、手動と自動の正常完了には専用のPostgreSQLクローンが必要。
- バックアップの2件は `backup_generation.rs` と `backup_local_test.rs` にある。後者は単一Projectを含むDB、空の復元先、ローカルPostgreSQLのアーカイブ操作を呼ぶ試験用ツール、専用Artifactディレクトリを要求する。旧Artifact互換テストは `tests/artifact_volume_compat.rs` にあり、旧版で作成したbodyを入れた専用ボリュームを使う。
- Specialistの初回報告は旧8件を特定した。現行登録一覧の確認は未完了だったため変更要求で回収し、上記の件数をCoordinatorが追試した。

## Follow-up

- 各試験の必要な初期状態を既存Rust契約ジョブで準備し、対象のテストが実行されることを専用DBで確認する。旧結果継続ゲートの対応可否は別に照合する。
