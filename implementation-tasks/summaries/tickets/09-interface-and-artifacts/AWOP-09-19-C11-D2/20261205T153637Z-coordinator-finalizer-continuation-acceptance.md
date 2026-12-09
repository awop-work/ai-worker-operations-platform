# AWOP-09-19-C11-D2 完了を確認したFinalizerの引き継ぎ条件

- Worker: Coordinator
- Attempt: 旧割当の制約と再開・配布前の受入境界を確認
- Outcome: partial
- Execution Repository: control-plane、runner
- Updated At: 2026-12-05T15:36:37Z

## 実行結果

旧割当の行をそのまま残す場合、既存の継続処理済みフラグは使えない。DB制約はこのフラグを通常の受付済み結果を持つ `DELIVERED` 行に限定している。現行のRunnerの再開も、現在のJournal投影と保存済みCheckpointの双方を照合するため、未確認の印だけを消しても再開できない。

## 変更Path

- 製品ソース、API、DB定義の変更なし。

## 検証

- Migration `00000000000049_awop_09_19_c11_finalizer_command_queue@f5910976:32–61` と `runner_workflow_finalizer_queue.rs@6c3d29e8:318–429` で、元の成功結果と継続処理の束縛を確認した。
- `browser_finalizer_start.rs@e3a5baff:212–259` は、手動Finalizerの前段結果を現行Snapshotと現行Executionの組み合わせから読む。Runnerの `recovery/local.rs@a6963257:207–219,324–336` は、未確認の外部操作と旧Checkpointとの違いをそれぞれ確認する。

## Findings

- 残る作業は、観測を記録した後の引き継ぎ。現在の認可と検証Snapshotで対象を照合し、完了を確認した操作だけを次の段階の前提に使う。Runnerは古いCheckpointとJournalを保持し、観測の受領を照合する際に元の操作を二重実行しない。配布前の排出には、観測だけでなく、安全な引き継ぎまたは後続を保留した状態が永続化済みであることが必要。

## Follow-up

- 保存・観測の両実装がそろったら、独立した観測と引き継ぎの証跡で未処理を判定できるか、現行の認可失効・次段起動・排出の試験を同じ隔離DBで実行する。
