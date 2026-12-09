# AWOP-09-19-C11-D1-R1 実行Summary

- Worker: `coordinator`
- Attempt: StagingのFinalizer復旧・初期解析停止の前提確認
- Outcome: `completed`
- Execution Repository: `runner`、`control-plane`、`spec`
- Updated At: 2026-12-08T01:15:08Z

## 実行結果

StagingのRust Control Plane `ecd2b5c7` とRunner 0.2.6を対象に、既存経路と `awop-demo` の実行対象を確認した。Finalizer復旧は通常起動から利用できる。現行Stagingには復旧対象がなく、正規の経路で新たに復旧対象を作るには一般Task実行と検証が要る。そのため、Finalizer復旧のStaging実機試験を第2フェーズの一般Task実行と合わせて扱う。移植した復旧処理には、既存の局所HTTPSと実DBの重複防止試験を採用した。[局所検証](./20261207T064444Z-coordinator-runner-finalizer-db-reconciliation.md)

## 変更Path

- specの `docs/migrations/rust/compatibility-matrix.md`
- Rust移植実行計画

## 検証

- 既存SSHで稼働リリースとサービスを確認し、読み取り専用で `awop-demo` を集計した。Task 0件、Lease 0件、初期解析は過去1件・実行中0件・Draft 0件、接続中Runner 1台。
- Finalizer開始に必要な既存Task、検証済みCheckpointと有効なVerification Snapshotをコードで確認した。Snapshotは成功したWorkflow評価結果に依存する。Runnerの復旧処理は、停止済みCheckpointと旧命令を照合する。Reviewerの初回範囲外だったSnapshot・Checkpointの書き込み元はCoordinatorが補足照合した。[復旧経路のレビュー](../../../2026-12/08/20261208T010837Z-review-g1-finalizer-live-input-phase-slot-1-attempt-01.md)
- 前回の局所復旧試験と現行版を照合した。Runnerの `reconcile_checkpoint` と `recovery_session.rs` は同一。0.2.6では、その呼出しを含む定期処理が更新されている。Control Planeの復旧保存コードの差は内部型名の変更だった。実機での動作は未確認。
- 初期解析の通常経路は一般Taskの実行ホストと独立して有効。GitHubの `awop-demo/main` は前回と同じ `9d00a17263a6`。前回の固定ツリーで未解決呼び出し19件が記録され、意味提案を開始できなかった。[初期解析の経路](../../../2026-12/08/20261208T010851Z-review-g1-initial-analysis-live-input-phase-slot-2-attempt-01.md) [現行main](https://github.com/awop-work/awop-demo/commit/9d00a17263a64569039483fca5c6ff91b0f75961)
- リポジトリの残り2ブランチも比較した。一方は `main` と同じ内容、もう一方との差は撤去済みの試験用マーカーとシェルスクリプトの2件だけ。どちらもTS／JSの解析対象は変わらない。初期解析APIは登録済みの基準ブランチを参照する。以前同じコミットで成功した試験は静的Draftの作成・提出・確定までを扱っており、Codexの意味提案を起動していない。[既存の固定Demo試験](../../11-release-plan/AWOP-11-02-C1/20261207T054854Z-coordinator-rust-fixed-demo-analysis.md)

## Follow-up

- G1では、意味提案を開始できる既存の承認済み解析対象で、署名済みRunnerのCodex停止・再接続を確認する。同じツリーを使った前回の解析を再実行していない。
- 第2フェーズでは、実際の作業で作られた検証済みCheckpointと完了済み操作を使い、StagingのFinalizer復旧と重複防止を確認する。
