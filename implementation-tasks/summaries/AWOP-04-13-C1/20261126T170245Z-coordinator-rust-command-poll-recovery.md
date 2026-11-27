# Runnerの指示取得時に保存済み結果を再開

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T17:02:45Z

## 実行結果

旧 Control Plane は指示取得時に、現在の Runner Session に属する未継続の Workflow Result を再処理する。Rust の指示取得にもこの処理を接続した。既存の定期回復と同じ永続処理を使い、現在の Runner、Session、Restore Generation、実行中 Task に対象を限定する。回復処理用の Transaction を開始する前に認証の Transaction を閉じ、指示を割り当てる Transaction で再認証する。保存済み結果と続行記録を照合し、同じ結果から後続指示を重複発行しない。

## 変更Path

- `crates/awop-control-plane/src/{runner_task_command_claim,runner_task_liveness,runner_task_workflow_replay,runner_workflow_recovery}.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 空の隔離 PostgreSQL に 79 件を適用した。保存済みの Explore 結果を用い、不正な認証では処理を継続しないことと、同じ Runner が同時にポーリングすると一方にのみ Supervisor 指示が返ることを、macOS と Linux amd64 の HTTP 試験で確認した。元の結果と続行記録の件数は各 1 件だった。
- Rust の通常テストは 140 件成功。隔離環境が前提の 21 件は通常実行とは別に扱った。対象 HTTP 試験は明示して実行した。Rust fmt と全ターゲットの Clippy が成功した。
- Linux amd64 向け配布物の 2 出力は同一。SHA-256 は `12595a05aadee5b547755049e8c057f60049ca2b86add281af6e636361f7ce95`。中央の配布検査で 79 件の SQL を照合した。

## Follow-up

受入範囲は指示取得時の継続と今回の競合ケース。固定カタログで `partial` の操作には別の受入項目が残る。
