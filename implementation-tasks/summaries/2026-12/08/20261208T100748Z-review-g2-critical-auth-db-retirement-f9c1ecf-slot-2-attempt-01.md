# review-g2-critical-auth-db-retirement-f9c1ecf 実行Summary

- Task: review-g2-critical-auth-db-retirement-f9c1ecf
- Worker: slot-2
- Attempt: ea09f0e8-e5db-4e19-9e5b-87c571f49e1e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T10:07:48.700Z

## 実行結果

固定ベースと候補の主要な Rust ゲートを照合した。旧5ファイルの全ケースについて同等性を確定するには、残る競合・拒否条件の個別照合が必要であり、旧ゲートの撤去可否は判断保留とする。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}: 固定ベースは HEAD 3b8ce9681b0e376e10e9998071073d170d0bdc92、tree ce546746cb9762a0b8bcbb5063664283bc2466f5。
- 固定ベースと候補の対象ファイルを読み取り比較: テストは実行していない。候補ディレクトリは独立した Git checkout として識別できなかったため、対象ファイルを直接比較した。Web は参照していない。

## Findings

- 報告（未検証）: ゲート接続: 固定ベースの .github/workflows/ci.yml:309-317 は browser_auth_http と runner_session_http の ignored DB テストを実行し、同:405-416 は旧5ファイルを Critical DB ゲートに含める。候補は runner_session_http の新規テスト用 DB を作り、同じ Rust DB テスト呼び出しに含めている。定義上の接続であり、今回の実行成功を意味しない。
- 報告（未検証）: Availability: 固定ベースの browser_auth_http::session_http_matches_cookie_csrf_and_persisted_transition → check_lease_http → check_runner_availability（crates/awop-control-plane/tests/browser_auth_http.rs:5705）は、setup、現 Session の reconcile、cleanup 未確認時の PAUSED、旧 Session／Generation 拒否、PAUSE と reconcile の競合、setup 再送後の手動停止維持を検証する。候補はこの関数に追加差分がない。旧 runner-availability.test.ts:115-275, 508-590 の初期 DB default、全 heartbeat 境界と読取時無変更、全権限失効条件、PAUSE 対 Claim の両順序、同時読取、heartbeat の DB 競合 retry については、個別の同等証拠を確定できていない。
- 報告（未検証）: 認証: 固定ベースの runner_session_http::reconnect_validates_device_and_preserves_one_connected_session（tests/runner_session_http.rs:36）は接続検証と単一現行 Session を扱う。候補の runner_session_http::restore_reauthentication_preserves_runner_identity_and_revokes_old_credential（候補 tests/runner_session_http.rs:36）は登録、Restore 後の同一 Runner ID、新旧 credential、旧 credential の接続拒否、新 credential の接続、再認証コード再送拒否を追加する。旧 awop-07-12-r6-runner-authentication.test.ts:86 の credential digest に平文を含めない保証、登録コード再利用、認証済み principal の偽造拒否までの対応は未確定。
- 報告（未検証）: Repository setup: 固定ベースの browser_auth_http::session_http_matches_cookie_csrf_and_persisted_transition → check_lease_http → check_device_repository_setup（tests/browser_auth_http.rs:5598）は catalog、別 Runner 拒否、未接続 context、権限外 Project、初回 authorize と replay、context、失効 edge の同一 ID 再認可を検証する。候補にこの関数の追加差分はない。旧 runner-repository-setup.test.ts:105-211 の期限切れ・各権限拒否、書込み失敗 rollback、authorize と削除／membership exit／credential 失効の競合、context 読取り無変更の全条件は未確定。
- 報告（未検証）: Browser 登録解除: 候補の runner_session_http::browser_removal_is_authenticated_atomic_and_project_wide（候補 tests/runner_session_http.rs:888）は匿名・不正 Origin・他人・存在しない Runner の拒否、複数 Project の解除、失敗 rollback、同時解除と Session 接続、他 Runner の保持、設定画面からの消失を追加する。runner_session_http::browser_removal_racing_reauthentication_cannot_revive_runner（同:1015）は再認証競合と新規登録の別 ID を追加する。旧 runner-registration-removal.test.ts:174 の、credential 発行側が先にロックを保持する順序を明示的に保証した試験との同等性は未確定。
- 報告（未検証）: 自己解除: 固定ベースの runner_session_http::revocation_closes_bindings_and_replay_only_confirms_completed_revocation（tests/runner_session_http.rs:175）は世代・Origin・PREPARED credential の拒否、同時解除、関連 edge の失効、接続拒否、および生存する Project binding がある再送の拒否を検証する。固定ベースにはさらに unregister_mid_transaction_failure_rolls_back_all_edges、session_connect_racing_unregister_leaves_no_usable_session、credential_finalize_racing_unregister_leaves_no_usable_replacement（同:590, 630, 655）がある。旧 runner-self-revocation.test.ts:122-239 の期限切れ・旧 credential、別 Runner と履歴の完全保持、および credential／Session／repository binding の各生存 edge で再送が無変更拒否される条件は、それぞれの対応を未確定とする。
- 報告（未検証）: 仕様上の照合入口: spec の docs/migrations/rust/feature-inventory.md:15-17, 77, 94-106 は該当 Browser／Runner 操作を列挙し、同:139 は自己解除の旧テストとの検証境界を記録する。この記述は今回の実行結果ではない。

## Follow-up

- 各旧テストの全 assertion と固定ベースの Rust テストを個別に照合し、未確定事項を「対応あり」「意味のある証拠不足」に分類する。特に availability と repository setup の競合ケース、および自己解除の各 live edge を確認する。
- 候補の Rust DB ゲートを専用 DB で実行した証拠と最終 CI の結果を、別途確認する。
