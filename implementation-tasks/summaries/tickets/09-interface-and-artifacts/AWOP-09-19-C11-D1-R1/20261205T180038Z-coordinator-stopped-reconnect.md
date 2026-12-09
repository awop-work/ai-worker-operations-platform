# AWOP-09-19-C11-D1-R1 実行Summary

- Worker: Coordinator
- Attempt: 手動実装・検証
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T18:00:38Z

## 実行結果

通常起動の再接続処理から、停止済みの旧実行を読み取り照合する経路を接続した。認証中のセッション、停止済みCheckpoint、以前の割当、実行枠、Worktreeの許可を確認してから、対象のブランチとPRを読み取る。証拠IDを受け取った場合、元のJournalとCheckpointを保持し、対応する受領証を別に保存する。すでに同じ受領証が保存されていれば、同じGit観測と提出を繰り返さない。

Runnerが結果不明を通知済みでも、正規の `REMOTE_STATE_UNKNOWN` と一致する旧記録は照合候補とする。状態や識別子が異なる場合、または親コミットを独立した記録から確認できないCommitは保留する。

## 変更Path

- `crates/awop-runner/src/runtime.rs`
- `crates/awop-runner/src/runtime/execution.rs`
- `crates/awop-runner/src/runtime/recovery_session.rs`
- `crates/awop-runner/src/runtime/installed_finalizer/claimed.rs`
- `crates/awop-runner/src/transport/finalizer.rs`

## 検証

- `cargo test --offline --locked --lib installed_stopped_finalizer_reconnect` 2件成功。受領証の旧割当不一致と破損を拒否し、読み取り専用の入口からPushとPR作成を起動できないことを確認した。
- `cargo test --offline --locked --lib finalizer_recovery_can_observe_a_reported_unknown` 1件成功。通知済みの結果不明だけを照合対象にし、通知済みで結果なしの場合と別の停止理由を拒否した。
- `git diff --check` 成功。Runnerのビルドには既存の未使用警告が3件ある。

## Findings

- 委任の2試行は対象試験が0件で、実装差分がなかった。Coordinatorが、検証用マニフェストのSourceが所有Repositoryと同じ実体を参照することを確認し、差分を実装した。
- 確認したのは局所試験とControl Plane側の隔離PostgreSQL試験。署名済みRunnerからVPSへの再接続と実作業は未検証。
- Finalizerだけが切断して停止済みCheckpointがない場合の停止証明と、保存した証拠を使って新Executionの未完了段階へ進む処理が残る。配布前の排出条件は満たしていない。

## Follow-up

- 停止証明と保存済み証拠を引き継げる条件を揃え、現行の認可とSnapshotを再確認してから未完了の段階へ進む経路を検証する。
