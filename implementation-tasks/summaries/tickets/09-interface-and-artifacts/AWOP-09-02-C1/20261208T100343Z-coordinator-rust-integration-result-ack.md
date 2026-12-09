# AWOP-09-02-C1 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v7`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T10:03:43Z

## 実行結果

Control Plane `f9c1ecf` で、統合確認専用Resultにも送信元CommandのACKが欠けていた。通常Resultと同じACK処理を使い、結果保存と同じTransactionで元のCommandを確定する。結果だけが保存された旧 `SENT` 行も、保存済み結果とCommandの識別情報が一致すれば取得候補から外れる。

隔離PostgreSQLでBrowserが統合確認を発行し、Runnerが取得した。未統合のResultでも元CommandがACKされ、同一Resultの再送で保存行は増えなかった。旧 `SENT` 行の再取得も防げた。Browserで改めて確認を要求すると別のOperationが発行され、その結果の統合Evidenceを使ってブラウザからDONEに移行した。 `baselineMapUpdated=false` と既存のCURRENT Map行は保持された。

## 変更Path

- `crates/awop-control-plane/src/runner_integration_result.rs`
- `crates/awop-control-plane/src/runner_task_liveness.rs`
- `crates/awop-control-plane/src/runner_task_plain_result.rs`
- `crates/awop-control-plane/src/runner_task_command_claim.rs`
- `crates/awop-control-plane/src/runner_safety_ingress_test.rs`
- `crates/awop-control-plane/src/runner_safety_integration_test.rs`
- `.github/workflows/ci.yml`

## 検証

- Migration適用済みの専用PostgreSQLで `integration_results_acknowledge_commands_and_preserve_the_current_map` は1件成功・失敗0・スキップ0。最初の未修正コードでの試験は、FixtureがRunnerの送信形式と異なり409で停止した。送信形式を合わせた最終候補で、受理とDBの状態を確認した。
- Rustフォーマット、Clippy、CIのYAMLとシェル構文、基準ツリーへのパッチ適用検査は成功。パッチのSHA-256は `4ac8d23612f51f3b1acf362bfac11221f7932d926d936e822346e666934d4c19`。

## Findings

- BrowserのDONE遷移は終端Executionを用意して検証した。通常ワークフローがExecutionを終端にする処理は今回の試験範囲外。
- 移植基準の `runner@84ab9b8` は、通常TaskでOperation IDから1つのResult IDを生成し、Result Sequenceを送らない。旧DBは同じCommandに複数のSequenceを保存できるが、確認した通常経路はこの機能を使用しない。異なる内容を受理するようRustを広げる根拠は確認できなかった。[照合記録](../../../2026-12/08/20261208T095840Z-review-g2-result-sequence-contract-f9c1ecf-slot-1-attempt-01.md)

## Follow-up

- 最終PRの必須CIで、統合確認・通常Result・Safetyの回帰試験を確認する。
