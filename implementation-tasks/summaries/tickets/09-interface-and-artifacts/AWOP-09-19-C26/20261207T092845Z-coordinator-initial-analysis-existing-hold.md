# AWOP-09-19-C26 実行Summary

- Worker: Coordinator
- Attempt: 停止保留の初期解析と再送条件の照合
- Outcome: partial
- Execution Repository: runner、control-plane、spec
- Updated At: 2026-12-07T09:28:45Z

## 実行結果

同じ依頼に保存済みの結果があれば、Runnerは依頼の相関と復元世代を照合し、その結果を再送できる。未確定の実行記録が残る場合は、Runnerを再起動しても新規受領を保留する。Control Planeは関係するID、Runner、Mapの版を照合した停止結果を受けると、対象の初期解析の割当を失効させる。

## 変更Path

- spec `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- Runner `1699715a3367` の作業ツリーで `crates/awop-runner/src/analysis/transport.rs`（`409a072f`）、`runtime/initial_analysis.rs`（`12c29365`）、`state/journal.rs`（`5cb60cc5`）を読み取った。
- Control Plane `3dc0c7355435` の作業ツリーで `crates/awop-control-plane/src/runner_initial_analysis_messages.rs`（`aa9edbfc`）を照合した。対象の旧実行の記録とVPS側の状態は未照合。実機での再起動、再送と新規依頼は未実施。

## Findings

- `STARTED` は保存の段階を表し、解析の実行有無を確定できない。Runnerが通知済みと記録する前に中断することもあるので、未通知だけでVPS未着とは判断できない。
- Specialistの報告は既存実行の個別照合まで至らず、変更要求で回収した。Jevによる修正要否は停止結果の記録について低確信度の `REQUIRED_FIX`、残りは `UNRESOLVED`。実装・要件確認という補助案内も低確信度だった。Coordinatorは同一依頼を二重に実行しない正式要件と、停止結果を受理したControl Planeが割当を失効させる実装を照合し、現行の保留・再送を維持する判断とした。旧実行の個別判断に必要なRunnerの実行記録とVPSの結果は未照合。
- 以前の実Codex初期化・親プロセスの回収は隔離環境での観察だった。[当時の実行記録](20261207T070626Z-coordinator-codex-native-stop-evidence.md)

## Follow-up

保留中の実行がある場合は、RunnerとVPSの両方で復元世代・依頼と結果の相関・終端状態を確認する。確認済みの結果を再利用し、子孫の停止または実行結果が不明なら保留を維持する。署名済み候補でのStaging停止通知と再接続後の照合が残る。
