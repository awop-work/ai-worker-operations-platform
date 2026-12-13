# 構成マップを再解析するRunnerの実行経路

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-10T16:05:47Z

## 実行結果

[前回の検討記録](./20261210T160248Z-phase-2-bulk-analysis-and-runner-capacity-coordinator.md)で挙げた端末負荷によるWorker数の調整は、現行の解析処理にも合意済み要件にも根拠がないため、検討稿を訂正した。複数リポジトリを一度に指定する案を残し、並列実行の方式は未決とした。

## 変更Path

- `requirements-phase-2-draft.md`

## 検証

手動再解析の受付、Runnerの要求取得、Gitによる読み取り、解析器の実行、Supervisorの呼出条件、下書きの返送をソースで照合した。実機計測は行っていない。

## Findings

`awop-control-plane` の `82266be`、`browser_baseline_analysis_start.rs` はリポジトリ単位に読み取り専用の解析を発行する。`awop-runner` の `9e82198`、`runtime.rs` と `runtime/initial_analysis.rs` は解析専用の処理を起動し、1件の処理を待って次の要求を取得する。`analysis/handler.rs` と `analysis/initial_impact.rs` では、静的な解析結果から条件付きでCodex CLIに影響範囲の提案を依頼する。

## Follow-up

一度に指定した各リポジトリの解析を同時に進める要件と、通常のTaskでWorkerを起動する仕組みを個別に扱う。
