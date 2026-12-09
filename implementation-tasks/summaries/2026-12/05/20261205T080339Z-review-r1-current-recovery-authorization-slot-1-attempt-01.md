# review-r1-current-recovery-authorization 実行Summary

- Task: review-r1-current-recovery-authorization
- Worker: slot-1
- Attempt: 94f4a11e-2ae1-4b9d-a5ef-313b290107b0
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T08:03:39.822Z

## 実行結果

現行の許可済み閲覧範囲では、recovery_pending 中に typed RUNNER_FINALIZER UNKNOWN の観測結果を同じ Operation に記録できる production command は確認できなかった。既存の観測プリミティブと recovery lane の到達可能性は別であり、Control Plane の read request に対する Operation 所有権検査の実装が閲覧範囲に含まれないため、認可上の最終結論は未確定。

## 変更Path

- なし

## 検証

- 実行なし: 契約に従いテスト、実 Git 操作、外部接続は行っていない。指定 Summary に記録された現行 Rust C2 テスト4件の PASS を既存証拠として参照した。

## Findings

- 報告（未検証）: 確認事実: crates/awop-runner/src/runtime.rs:301 の recovery 処理は受領を閉じ、現行 session の read transport で Task 状態を確認する。crates/awop-runner/src/recovery/reconnect.rs:142 の RUNNER_CLI_TASK_READ_REQUEST は旧 Task と現行 runner/session/project/user/generation を照合し、request に対応する response の Task 状態を読む。これは Task 状態の証拠であり、Finalizer の同一 Operation の Git 結果を記録する経路とは確認できない。
- 報告（未検証）: 確認事実: crates/awop-runner/src/runtime/commands.rs:384 は現行 session の maintenance を継続する。通常の共有 claim は同ファイル:402 で recovery_pending を考慮するが、reconcile 後も ready を要求する。active Task がある場合は cancel 用の polling が継続し、受信 command は Task、Checkpoint、Cancel の slot に分かれる。Checkpoint の source は crates/awop-runner/src/runtime/lease_checkpoint.rs:149 で既存 EXECUTE の AI_CLI または REPOSITORY_COMMAND に限定され、typed Finalizer を source として受け入れない。
- 報告（未検証）: 確認事実: crates/awop-runner/src/runtime/installed_finalizer.rs:79 は UNKNOWN を通知再送候補から除外し、同ファイル:298 の所有者 lane は recovery_pending 中の claim を停止する。crates/awop-runner/src/runtime/installed_finalizer/manual.rs:98 も pending 中の手動 Finalizer を拒否する。
- 報告（未検証）: 確認事実: crates/awop-runner/src/runtime/operations.rs:10 のプリミティブは、同一 command、digest、context の保存済み UNKNOWN から新たな成功観測を送信し、元の結果を通知キーとして保持する。指定 Summary の finalized_unknown_is_observed_without_overwriting_or_repeating_commit の PASS はこの性質の証拠だが、pending 中の実際の認可済み lane への到達を証明しない。Summary は残る3件も PASS と報告し、旧固定 revision の unit/integration 観察と今回の transport・hold 解除の未検証範囲を区別している。
- 報告（未検証）: 確認事実: crates/awop-control-plane/src/runner_task_liveness.rs:138 は接続中 session と有効 device credential を認証し、同ファイル:238 の git-operation-report は実行 scope を認可する。crates/awop-control-plane/src/git_operation_reports.rs:88 は同一 Operation の既存 audit と actor、execution、digest、outcome、generation などの完全一致を要求する。これは CLI Task read の request/response に対する Operation 所有権検査の証拠ではない。
- 報告（未検証）: 確認事実: crates/awop-runner/src/recovery/local.rs:324 は未確認 external Operation が残る場合 ExternalUnconfirmed を返す。hold を安全に解除する受入条件として、元の UNKNOWN を変更せず同一 Operation に結び付いた検証済み証拠を認可された経路で記録した上で、既存の停止、Worktree、journal 整合条件を満たし、未確認 external が空であることを確認する必要がある。現行コードがこの条件を typed UNKNOWN に対して満たせるとは確認できていない。

## Follow-up

- Control Plane の RUNNER_CLI_TASK_READ_REQUEST の発行・応答と Operation 所有権検査の実装、および Runner の recovery_session と read transport の実装を明示的な read scope に追加し、同一 Operation の証拠記録が認可されるか確認する。
