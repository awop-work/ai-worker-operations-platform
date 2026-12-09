# review-g2-legacy-restore-generation-gate-f9c1ecf 実行Summary

- Task: review-g2-legacy-restore-generation-gate-f9c1ecf
- Worker: slot-1
- Attempt: fec86237-e08f-4e51-8e42-e6d7214cbccc
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T11:08:20.846Z

## 実行結果

旧ゲート4ケースとRustの復旧試験を照合した。復旧成功時の主要な状態変更と途中失敗のロールバックには先行実DB記録がある。一方、旧ゲートのDB制約違反とトランザクション内fence可視性に対応するRustの直接証拠、および復旧後の旧Result再送の網羅的な照合は確認しきれていない。

## 変更Path

- なし

## 検証

- git diff --stat ce546746 f9c1ecf -- crates/awop-control-plane/src crates/awop-control-plane/tests: 差分なし。旧テスト対象ファイルも両版間で差分なし。
- 静的読取と既存実DB記録の照合: テスト実行、ファイル変更、ネットワーク接続は行っていない。指定候補ディレクトリはGit worktreeではないため、版の差分はcontrol-planeリポジトリの固定commitで確認した。

## Findings

- 報告（未検証）: 旧版26d9455のtests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:123は、世代降格後の外部キー制約違反で全世代行が元に戻り、復旧処理がunsafeに移ることを検証する。Rustのce546746およびf9c1ecfのcrates/awop-control-plane/tests/restore_database.rs:10は、不整合による途中失敗後にcurrent generation、Browser Session、Runner credentialが元の値であることを検証するが、INSERTの外部キー違反そのものやunsafe通知との同等性は証明しない。Rustの処理はcrates/awop-control-plane/src/restore.rs:75で降格し、:84で世代を挿入する。
- 報告（未検証）: 旧テスト:219は、同一トランザクション内で新世代を受理し前後世代を拒否し、外側からは未コミット変更が見えずrollback後に全世代行が不変であることを検証する。Rust側の該当する直接テストは本調査では確認できず、同等と断定できない。旧fixtureのcleanup試験:302は、旧テスト固有の一時世代復元を検証しており、独立した製品要件として再実装する根拠は見当たらない。
- 報告（未検証）: 旧テスト:275の世代更新成功について、Rust restore_database.rs:116はprevious=current+10からgeneration=current+11となることを確認し、:165でBrowser Session=REVOKED、Runner Session=CLOSED、Runner credential=REVOKED、Execution=INVALIDATED、Lease=RELEASED、Queue=INVALIDATED、Command=INVALIDATEDを正確に確認する。既存WAITING Taskの情報・版・履歴は不変、旧ExecutionはINVALIDATEDとなる。Result行や復旧後Result再送についてこのテストは直接assertしていない。
- 報告（未検証）: 同じ固定版のcrates/awop-control-plane/tests/runner_session_http.rs:35は復旧後の旧credential接続をUNAUTHORIZED、新credentialをOKとし、credentialのACTIVE 1件・REVOKED 1件と新世代のCONNECTED Session 1件を確認する。ignoredの専用DB試験であり、テストの存在だけを実行成功や必須CI実行の証拠とは扱えない。
- 報告（未検証）: 先行記録spec/implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-04-C1/20261205T114500Z-coordinator-restore-waiting-postgresql.mdは、restore_databaseの該当ケースを専用PostgreSQL 16で1件成功・skip 0と報告している。記録のsource識別子9c876541と今回の固定commitの完全な同一性は確認できていないため、既知条件の有力な局所証拠として扱い、今回のcommitでの実行証拠とは区別する。
- 報告（未検証）: Rustのcrates/awop-control-plane/src/runner_task_workflow_replay.rs:26は世代一致とHELD Lease等を照合し、:335には保存証拠と正確なResultを要求する単体試験がある。crates/awop-control-plane/src/runner_result_safety.rs:147も現行世代を照合するが、これらの静的条件だけでは実際の復旧後に旧Result再送が拒否され、Result・Command・Leaseが変更されないことのDB試験を証明できない。

## Follow-up

- 最小追加候補として、専用ローカルDBで復旧後に旧Resultを再送し、拒否とResult・Command・Leaseの不変を確認する既存試験・実行記録を先に特定する。存在しなければ1ケースにまとめる。
- 旧fenceと同じ保証が現行Rustの公開境界で必要かを確認し、必要なら世代降格後のDB制約違反によるrollbackを1ケースで検証する。旧トランザクション内fence試験は、対応する現行境界の特定後に必要性を判定する。外部バックアップ取得・復元の再検証は提案しない。
