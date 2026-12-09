# g2-runner-journal-checkpoint-test-parity 実行Summary

- Task: g2-runner-journal-checkpoint-test-parity
- Worker: slot-1
- Attempt: 55976e7c-7971-4f9f-940a-04a9ed809ae4
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T11:27:11.032Z

## 実行結果

旧 Journal 4 件と Checkpoint 12 件を照合した。指定の Rust テストは 12 件成功したが、いずれも CLI task state のテストで、旧 Journal／Checkpoint の各動作を直接検証する証拠にはならない。対応する実装箇所と未検証条件を報告する。製品ファイルの変更はない。

## 変更Path

- なし

## 検証

- cargo test --locked --offline -p awop-runner --lib state::: 成功。12 passed、0 failed、0 ignored、305 filtered out。既存ビルド出力を保持するため一時ターゲットディレクトリを使用。未使用コードの警告が 3 件出た。実行されたテストはすべて state::cli_task 内: tests::{legacy_fixture_and_repository, read_is_read_only_and_fails_closed, rejects_invalid_and_inconsistent_authority, waiting_projection_fails_closed, cli_task_resume_preserves_old_notifications_and_moves_to_the_new_execution, cli_task_receive_preserves_journal_and_preserves_waiting_on_exact_replay, cli_task_watch_projects_only_current_owner_and_waiting_decision, cli_task_watch_projects_bounded_recent_worker_history}、write_tests::{cli_task_state_stale_and_redirected_write_do_not_change_existing_data, cli_task_state_writer_conflicts_with_legacy_sqlite_lock, worker_event_identity_and_workflow_provenance, worker_event_partial_and_decision_replay}。
- git diff --check: 成功。

## Findings

- 報告（未検証）: 旧ソースの基準は baseline.json の Runner commit 84ab9b88b281af2aac237c1239f0b1e0951f273a。tests/unit/awop-05-06-operation-journal.test.ts の blob は 4adab5fbed44de0608dc05ab61df962ba2899a98、tests/unit/awop-05-09-checkpoint-state.test.ts は e580eb0292f8bb7c9336c44a91fb65893e312cfa、journal-outcome-assertions.ts は 395a2c260afbb971c1cd3acbb6ec282b8fe613c5。以下の J/C 番号はそれぞれ旧ファイルの宣言順。
- 報告（未検証）: 現行ソース blob: state/journal.rs a39729816c3e4df24442a2e0704b50403a6833e9、journal_document.rs 5241d4e8a76f7dbe3cfbed36143924333fb6f61c、checkpoint.rs 2288f16aafc77051c28188ccf774cb83939964fa、legacy_codec.rs 51333bb6fdb919c5f6316a7d9ec719fd717c273b、state/mod.rs e459aca2a22177d46fe93c5bff005f95f43de9e0、実行された state/cli_task.rs 2ab8bb33e1529d71a094d8826e167ebd15d94e1f。HEAD は 1699715a3367d5f2b5e7314d115b98911a1da718。既存の未コミット差分を含む snapshot であり、過去の同一ソース・同一テストの実行証拠は提供されていない。
- 報告（未検証）: J1（旧 70 行、identity と全 lifecycle status）: journal.rs:51 の validate_record が identity と status を検証する。全 status の受理と identity の保持を直接実行した Rust assertion は今回なし。Object.isFrozen は TS オブジェクト固有。
- 報告（未検証）: J2（87 行、不正 status・execution identity・generation・逆順 timestamp）: journal.rs:51 の envelope、status、timestamp 検証が対応する実装境界。各入力と旧エラー分類を直接実行した証拠はなし。
- 報告（未検証）: J3（98 行、偽装例外と循環 intent）: Proxy の getter 例外、循環 JS object、投げられた code の扱いは TS オブジェクト固有で JSON／serde_json::Value には直接再現できない。永続 JSON の安全な解析は journal_document.rs と legacy_codec.rs が別境界となる。
- 報告（未検証）: J4（112 行、作成・読取・intent/result 更新・identity・重複）: journal.rs:337、350、509、622 に対応する read/create/record_result/record_intent がある。時刻設定、identity 保持、重複拒否を一連の操作で確認した Rust assertion は今回なし。
- 報告（未検証）: C1（旧 110 行、version・resume identity・状態・時刻・checksum）: checkpoint.rs:715 create_checkpoint と :701 validate_checkpoint が対応する実装境界。全フィールドの作成と往復検証の実行証拠はなし。
- 報告（未検証）: C2（123 行、不正 runner ID・危険 JSON・command digest）: checkpoint.rs:561 validate_record と legacy_codec.rs の JSON 検証が対応する。runner ID と不正 digest の実行証拠はなし。循環 object と undefined は TS 固有の入力で JSON 文字列には存在しない。
- 報告（未検証）: C3（150 行、保存レコードの安全な診断と hostile Proxy）: checkpoint.rs:561 の Invalid(field) と :754 の StorageInvalid が関連するが、保存データの不正値を返さないことの実行証拠はなし。Proxy 例外と forged field は TS 固有、例外メッセージの文言は診断詳細。
- 報告（未検証）: C4（176 行、内部フィールド別診断）: checkpoint.rs:561 がフィールド別 Invalid を構築する。旧ケースはエラーメッセージのフィールド名という診断詳細であり、Rust の型付きエラーを同じ入力群で比較した証拠はなし。
- 報告（未検証）: C5（191 行、summary 改ざんの checksum 拒否）と C6（200 行、キー順に依存しない checksum）: checkpoint.rs:399 checksum と :701 validate_checkpoint が共通境界。改ざん拒否と入れ子キー順の等価性を直接実行した証拠はなし。
- 報告（未検証）: C7（213 行、部分書込み後に旧 checkpoint 保持・一時ファイル掃除）と C8（234 行、rename 失敗時の保持・掃除）: checkpoint.rs:767 と legacy_codec.rs:200 の atomic_write が共通境界。両失敗を注入して主ファイルと一時ファイルを確認した実行証拠はなし。コード上はエラー時に一時ファイルの削除を試みるが、成功は保証・検証されていない。
- 報告（未検証）: C9（248 行、壊れた保存データの拒否）と C10（263 行、checksum 不一致の分類）: checkpoint.rs:754 は StorageInvalid と ChecksumMismatch を区別する。実ファイルを使った拒否・分類および旧 WAITING candidate への対応を検証した証拠はなし。
- 報告（未検証）: C11（282 行、checkpoint 不在）と C12（290 行、読取 I/O 障害の区別）: checkpoint.rs:754 は Empty と ReadFailed を区別する。不存在と I/O 障害を checkpoint 境界で直接実行した証拠はなし。CLI task の read_is_read_only_and_fails_closed は別ストアのテストで代用できない。
- 報告（未検証）: 上記は確認できた実行証拠の不足であり、実装不具合の観測結果ではない。R1 の recovery authority と R7 の process stop は別の判断であり、この検証から一方の成否を他方へ推定しない。

## Follow-up

- 後続の検証では state/journal.rs の公開 Journal 操作を対象に J1・J2・J4 の入力と一連の永続操作を実行する。
- state/checkpoint.rs の create/validate/read/save と state/legacy_codec.rs の atomic_write を最小境界として、C1・C2・C5〜C12 の実 JSON、実ファイル、書込み・rename の障害注入を検証する。C3 の機密値を含む不正保存データの分類も確認する。
