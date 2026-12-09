# review-g2-rust-runner-installed-lifecycle-retirement 実行Summary

- Task: review-g2-rust-runner-installed-lifecycle-retirement
- Worker: slot-2
- Attempt: cfeec116-819b-4263-a50d-b2e3c6c005f9
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-08T17:31:42.344Z

## 実行結果

候補コピーの静的調査では、旧インストール試験の主要な責務を現行Rust試験に対応づけられた。一方、macOS実境界の保証と一部の旧試験条件は対応を確認できず、一括撤去を無条件に承認する根拠は不足している。試験や実機操作は実行していない。

## 変更Path

- なし

## 検証

- 候補コピーのsrc、tests、crates、native、xtask、scripts、CI定義、および指定された要件・互換性マトリクスを静的に検索・閲覧: 参照関係と試験名・実装の一部を確認。テストは依頼の制約により未実行。

## Findings

- 報告（未検証）: 【対応：導入・更新】旧 tests/unit/awop-05-08-runner-installation-lifecycle.test.ts の導入、起動延期、更新失敗時の保全は、Rust crates/awop-runner/src/installation/install.rs の installation_installs_once_and_defers_launch、installation_rejects_failed_verification_without_adding_current、cli_install_activates_only_the_verified_version_and_preserves_an_uncertain_start、および update.rs の uncertain_old_stop_keeps_the_old_link_and_does_not_publish_candidate、rollback_requires_confirmed_stop_and_absence_of_operations、uncertainty_preserves_candidate_and_latest_state に対応する。これらはRustのファイル操作と模擬ホストによる検査であり、署名済み配布物の実機導入そのものの証拠ではない。
- 報告（未検証）: 【対応：LaunchAgent・CLI】旧 tests/unit/awop-05-04-launchagent.test.ts と runner-command-registration.test.ts は、Rust installation/mod.rs の existing_version_launch_and_cli_registration_are_idempotent、invalid_plist_is_never_passed_to_launchctl_and_foreign_cli_is_preserved、bootstrap_failure_restores_previous_plist_only_when_unloaded、および launch_stop.rs の lost_response_never_clears_completed_pid_evidence_early、new_loaded_pid_is_persisted_before_an_uncertain_exit に部分対応する。Rustがユーザー単位のplist、CLI登録、launchctl停止確認と永続PID記録を担当する。実launchdでのログイン・クラッシュ再起動、シェル設定のシンボリックリンクやユーザーによる後続編集の全条件は、今回対応試験を確認できなかった。
- 報告（未検証）: 【対応：登録解除・Keychain】旧 tests/unit/runner-app-uninstall.test.ts の中核は、Rust installation/uninstall.rs の registered_cleanup_and_unregistered_repeat_preserve_worktree_and_user_shell、failure_or_missing_receipt_preserves_owned_payload_for_retry、redirected_state_and_foreign_current_fail_before_stop と、revocation.rs の lost_response_retries_old_pending_without_deleting_credential、missing_credential_and_rejected_responses_never_record_receipt、mismatched_and_changed_binding_are_refused に対応する。uninstall.rs:212以降は停止後に登録の変化を再確認し、サーバー解除を確認してから対象Device Credentialと所有ファイルを削除する。これらの試験の模擬境界は実Keychain、実サーバー、実launchctlの成功を意味しない。
- 報告（未検証）: 【Swift側で残す検査】tests/unit/runner-onboarding-uninstall.test.ts の native uninstall confirmation, cancel, busy, failure, retry, success and Finish use actual actions と tests/unit/runner-app-removal.test.ts の actual uninstall action trashes only verified copies after local success, and retries after deleting its runtime、および signed disposable copies pass real distributor validation and macOS Trash, while tampered copies remain は、Node製のテストハーネスから現行Swiftをコンパイルして検査する。Nodeを使うという理由だけで旧実装専用とは判断できず、Swiftの確認・再試行・検証済みAppのTrash移動の保証を維持する必要がある。
- 報告（未検証）: 【旧Node専用として撤去候補】旧 src/installation/{installation-lifecycle,launch-agent,launch-agent-plist,runner-command-registration}.ts と、それを直接試験する tests/unit/awop-05-08-runner-installation-lifecycle.test.ts、awop-05-04-launchagent.test.ts、runner-command-registration.test.ts、runner-app-uninstall.test.ts、tests/integration/awop-05-10-c1-macos-installation.test.ts、および専用 tests/fixtures/awop-05-10-c1-macos-installation は旧実装の撤去候補。ただし保証の未対応部分を記録・移管し、参照元を同じ撤去単位で解消することが条件であり、これらを無条件に削除可能と結論していない。
- 報告（未検証）: 【参照の残存】旧 src/installation は src/runtime/main.ts、runner-app-uninstall.ts、runner-local-control.ts、installation-composition.ts、runner-ai-agent-settings.ts、remote-cancel-production-host.ts、remote-cancel-loop.ts、src/credentials/runner-registration-state.ts、src/cancel/remote-cancel-runtime-state.ts、remote-cancel-repository-binding-state.ts、および tests/fixtures/runner-start-transition.ts から参照される。これらの利用側を含む撤去または参照解消の範囲は別途確定が必要。
- 報告（未検証）: 【実機・CIの限界】指定の docs/migrations/rust/compatibility-matrix.md:23 はmacOS、署名、導入試験を実機・Releaseに残し、同:149は旧版からの更新と登録・Journal・Checkpointの保持及び切戻しを記録する。その記録は今回の候補treeの全インストール・アンインストール保証ではない。.github/workflows/ci.yml:96、114、124はRust workspace試験、Swiftを含むNode unit試験、integration試験を実行する定義だが、今回CI結果は確認していない。

## Follow-up

- 現行RustまたはSwiftの試験で、旧CLI登録のシンボリックリンク拒否・ユーザー編集保護、LaunchAgentの実OS挙動、および実Keychainの対象限定削除と失敗時保持がどこまで保証されるかを確認し、未対応の具体条件を移管する。
- 旧インストールintegration fixtureが担うbootstrap応答喪失・所有権不明時の保全、署名・プラットフォーム拒否、固定ライフサイクル全体の保証を現行試験または別途承認済みのmacOS Release検証へ対応づける。
- 旧srcの全利用側と共有fixtureの依存関係を撤去計画に含め、Swiftを検査するNodeハーネスは保持または同等の現行ハーネスへ移す。
