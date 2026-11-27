# rust-r4-runner-worktree 実行Summary

- Task: rust-r4-runner-worktree
- Worker: slot-2
- Attempt: 068afa9d-a319-439f-b9ca-0a6195dd2944
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-24T07:49:49.999Z

## 実行結果

指定の fixture root patch を適用し、実 checkout で対象の合成テスト4件が成功しました。

## 変更Path

- crates/awop-runner/src/repository/worktree.rs

## 検証

- shasum -a 256 [local path omitted] 指定 SHA-256 b90527291c7e58b941aef4bf8e249441907e2ce08c88ff09b5a78a438eb9c22b と一致。
- git apply --check --whitespace=error [local path omitted] 成功。同一 artifact を git apply --whitespace=error で適用。
- shasum -a 256 crates/awop-runner/src/repository/worktree.rs: 指定 SHA-256 1037c35bb81c241f48b91ebc75f9d347d90db051c9df9429c7b1beba93674fa5 と一致。
- git diff --check: 成功。対象ファイルは既存の未追跡ツリー内にあるため、このコマンドの検査対象外。
- env CARGO_HOME=target/awop-rust-r3-service-cargo CARGO_TARGET_DIR=target/awop-rust-r3-service-build cargo +stable test --offline --locked -p awop-runner repository::worktree:: -- --test-threads=1: 成功、4 passed: owns_only_the_registered_binding_reuses_and_revokes_without_deleting、replacement_and_branch_collision_do_not_acquire_execution、uncertain_creation_is_observed_without_a_second_effect、checkpoint_requires_known_fields_and_correct_types。既存の dead_code 警告1件。
- rustfmt +stable --edition 2024 --check crates/awop-runner/src/repository/worktree.rs: 成功。

## Findings

- 報告（未検証）: 実削除と実際の worktree add は実行していません。R4 の実 runtime 選択は後続作業です。

## Follow-up

- なし
