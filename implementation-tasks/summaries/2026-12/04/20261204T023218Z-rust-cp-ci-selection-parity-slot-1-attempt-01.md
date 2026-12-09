# rust-cp-ci-selection-parity 実行Summary

- Task: rust-cp-ci-selection-parity
- Worker: slot-1
- Attempt: b07a3d14-abae-4d5e-96f5-53f746cb6772
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-04T02:32:18.247Z

## 実行結果

固定 workflow 81a55d6 と 3dc0c73 の未コミット作業ツリーでは、Rust DB テストの選択コマンドに差分はない。従来の未選択8件をソースとフィルターから特定した。コンパイル済みテスト登録一覧と全 ignored テストの網羅的な差分は確認できていない。

## 変更Path

- なし

## 検証

- git diff 81a55d6 -- .github/workflows/ci.yml: check ジョブに差分あり。Rust contract ジョブのテスト選択部分に差分なし。
- 既存実行ファイルの --list --ignored: 選んだ実行ファイルはテストハーネスではなくアプリ本体だったため、登録一覧を取得できなかった。DB、Docker、CI は起動していない。

## Findings

- 報告（未検証）: 通常の cargo test は ignored を実行しない。DB ジョブは名前フィルター付き --lib と指定した integration test に限定するため、ローカルで成功したことと CI に選択されることは別である（.github/workflows/ci.yml:67、.github/workflows/ci.yml:131）。
- 報告（未検証）: 未選択8件のうち Finalizer 5件は concurrent_identical_deliveries_commit_once_and_replay、finalizer_reclaims_expired_claim_and_keeps_unknown_remote_outcome、manual_finalizer_runs_all_three_stages_when_automation_is_off、rejected_automatic_followups_do_not_enqueue_or_change_task、starts_and_replays_the_accepted_automatic_sequence。いずれも CI の --lib フィルターにない。前2件と rejected は database-url が必要で、manual と starts はそれぞれ awop_cp_manual_preview、awop_cp_auto_preview の専用 clone を要求する（crates/awop-control-plane/src/runner_finalizer_queue_test.rs:73、:167、:392、crates/awop-control-plane/src/runner_finalizer_automatic_test.rs:93、:431、.github/workflows/ci.yml:137）。
- 報告（未検証）: 残る3件は postgres_snapshot_and_artifact_restore_leave_no_old_browser_session、stored_generations_are_inspected_without_restoring_and_retained_atomically、artifact_volume_round_trips_legacy_files。最初の2件は --lib フィルターにない。前者は restore-database-url、AWOP_TEST_PG_TOOLS、AWOP_TEST_ARTIFACT_DIRECTORY と所定の単一 Project fixture を要し、CI の database-restore やバックアップ用変数とは名前・fixture が異なる。stored_generations は database-url を使う。最後の integration test は --test 指定に含まれず、旧 TypeScript 実装で作成した private volume を AWOP_TEST_ARTIFACT_VOLUME で指定する必要がある（crates/awop-control-plane/src/backup_local_test.rs:42、crates/awop-control-plane/src/backup_generation.rs:384、crates/awop-control-plane/tests/artifact_volume_compat.rs:12、.github/workflows/ci.yml:133）。
- 報告（未検証）: queue_keeps_exact_operation_on_replay_and_rejects_replacement は明示的に --lib フィルターで選択され、database-url を使う。2 Project の operator CLI backup も別の明示フィルターで選択され、専用3 DB・backup directory・CLI と PostgreSQL ツールの wrapper を CI が準備する。これらの選択を、上述の未選択テストの実行と混同できない（crates/awop-control-plane/src/runner_workflow_finalizer_queue.rs:527、.github/workflows/ci.yml:107、:131、:142、crates/awop-control-plane/src/backup_local_test.rs:278）。
- 報告（未検証）: 現在のソースにはほかにもフィルターに含まれない ignored テストがある。例として artifact compensation、receipt dependency、incremental map の2件、checkpoint store がある。これらを固定時点の8件に加算した総数や、変更前後の登録状況は未確定（crates/awop-control-plane/src/artifact_recovery.rs:313、crates/awop-control-plane/src/runner_task_receipt.rs:486、crates/awop-control-plane/src/map_incremental_application.rs:153、crates/awop-control-plane/src/map_incremental_application_write.rs:469、crates/awop-control-plane/src/runner_task_checkpoint_store.rs:738）。
- 報告（未検証）: G2 の記録は既定147件・ignored 32件のローカル実行、Finalizer 5件と単一 Project backup の成功、旧ソース部分照合534件（CP 442、Runner 92）を報告する。これは固定当時の実測であり、現行 CI の選択数や現行ソースの完全な対応数を証明しない。旧結果返送ゲート11件中8件の直接対応が未特定という別の G2 記録も維持する（spec/implementation-tasks/summaries/2026-12/01/20261201T070937Z-runner-state-and-control-plane-tests.md:5、spec/docs/migrations/rust/feature-inventory.md:141）。
- 報告（未検証）: CI の setup action にある RUN_DATABASE_INTEGRATION=1 は DB setup の検証条件であり、上記8件の Rust テストを選択するフィルターではない（.github/actions/setup-database-integration/action.yml:99、.github/workflows/ci.yml:131）。suite-empty と明示的な環境変数による opt-out の全件分類は、登録一覧を確認できていないため未確定。

## Follow-up

- 将来の最小変更案は、必要な8件を明示的に選択し、Finalizer 用 clone、単一 Project backup 用の名前とツール、旧形式 artifact fixture をそれぞれ隔離して準備すること。共有 fixture の順序と破壊的な相互作用を検証し、選択件数が0の場合に成功扱いしない確認を加える。
- 適切な既存テストハーネスの登録一覧と固定ソースを照合し、追加の ignored テスト、suite-empty、明示的 opt-out を確定する。今回のレビューでは実DBでの成功や CI 実行結果を確認していない。
