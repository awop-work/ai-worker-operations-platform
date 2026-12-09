# G1 試験専用Transportとタスク状態の検証範囲

- Worker: `coordinator`
- Attempt: Worktree・判断待ち・通常Checkpointの配布元照合
- Outcome: `partial`
- Execution Repository: `spec`、`runner`、`control-plane`
- Updated At: 2026-12-08T03:32:57Z

## 実行結果

G1の既存試験専用経路について、Worktree紐付け、判断待ち通知・回答、通常Checkpointに対応する既存の試験結果と、配布元に含まれる検証を照合した。局所の互換性は既存証拠を使い、今回再実行しなかった。

| 対象 | 確認した範囲 | 根拠 |
| --- | --- | --- |
| Worktree紐付け | 保存済み同意との一致、識別・root・remote・基準Branchの不一致拒否。Runner 0.2.7検証ツリーの `runtime/worktree_host.rs` に期限切れLease拒否と正当なWorktreeの発行、`repository/worktree.rs` に同意済み設定の試験がある。 | [既存のWorktree試験22件](../../tickets/05-local-runner/AWOP-05-07-C0/20261203T135029Z-slot-1-attempt-01.md) |
| 判断待ち通知と回答 | Runnerが保存済み待機を同じ本文で再送し、現セッションの204後に記録する。Control Planeは局所HTTPと実DBでWAITING、停止結果、判断回答の再送を確認。Runner 0.2.7検証ツリーにも通知再送の試験がある。 | [判断待ちと実DB試験](../../tickets/09-interface-and-artifacts/AWOP-09-22-C3-D0/20261203T164348Z-coordinator-worker-decision-delivery-correction.md) |
| 通常Checkpoint | 自然終了・停止確認後の保存、停止未確認拒否、再送、前のExecutionを返す場合の拒否、新Execution応答後の同じWorktree再取得を局所で確認。現行Control Plane `ecd2b5c7` の必須CI定義はCheckpoint保存・同一再送の実DB検査を指定している。 | [Runnerの停止と保存](../../tickets/04-workflow/AWOP-04-13-R3/20261203T224049Z-coordinator-rust-summary-correction.md) · [Control Planeの保存](../../tickets/04-workflow/AWOP-04-13-C1/20261203T154248Z-coordinator-rust-checkpoint-result-http.md) · [旧Worktreeの再取得](../../tickets/05-local-runner/AWOP-05-09-C2/20261204T165420Z-coordinator-legacy-checkpoint-resume.md) |

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`

## 検証

- Runner 0.2.7の配布版と同じGit tree `0b07d9d` のテスト定義、現行Control Plane `ecd2b5c7` のCI定義と公開結果処理を確認した。Runnerの対象試験はmacOSの既存 `cargo test --locked --workspace` で対象となる。[0.2.7の配布元とCI](../../tickets/09-interface-and-artifacts/AWOP-09-19-C26/20261208T021952Z-coordinator-staging-project-analysis-retry.md)
- 旧TSとRustの隔離比較で、VPS上の保留済みOAuthのレコードを版の切替後も保持した記録がある。現行Stagingへの更新記録では受付停止、排出、起動、受付再開を確認した。更新時に処理中のTaskを新規投入して維持を試す作業は行っていない。[VPSの隔離切替](../../2026-11/29/20261129T175545Z-vps-g1-g2-rehearsal.md) · [現行版のStaging切替](../../tickets/11-release-plan/AWOP-11-02-R2/20261207T151834Z-coordinator-control-plane-merge-staging.md)

## Findings

- 既存の局所試験と署名済みRunner／Stagingでの一連の実行は証明範囲が異なる。試験専用Transportを配布版・現行Stagingと組み合わせ、受領から再接続まで観測した実測はまだない。通常起動の一般Task実行、稼働中Codexの切断停止、Finalizerの実機再現は第2フェーズ。登録された本番稼働先はなく、現行の受入はStagingと署名済み配布物を対象とする。
- 並行レビューはWorktree、判断待ち、Checkpointの局所証拠が不足した部分報告だったため `changes_requested` とした。Coordinatorが上表の旧記録と現行ソースを補った。[並行レビュー](./20261208T032834Z-review-g1-acceptance-evidence-dec08-slot-1-attempt-01.md)

## Follow-up

- G1で残る試験専用Transportの組合せ、配布済み変更の網羅的な追跡、CI全体の同条件比較を確認する。既に取得した局所試験とQueue計測は再利用する。
