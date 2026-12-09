# review-g2-safety-lease-coverage-f9c1ecf 実行Summary

- Task: review-g2-safety-lease-coverage-f9c1ecf
- Worker: slot-1
- Attempt: 6519a42f-2185-4f98-bef5-956727878e38
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:32:22.499Z

## 実行結果

指定された固定 checkout の HEAD と tree が一致することを確認し、旧 Safety テストの対象10ケースを Rust テストと CI の選択範囲に照合した。現在有効な Lease の safe-stop 成功、Lease expiry の主要状態、更新後 version の保護には関連する DB テストがある。期限切れ WAITING の停止証明、拒否4ケース、実際の更新を挟む競合などには追加の DB fixture 検証が必要。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}: HEAD 3b8ce9681b0e376e10e9998071073d170d0bdc92、tree ce546746cb9762a0b8bcbb5063664283bc2466f5。テストは契約に従い実行していない。

## Findings

- 報告（未検証）: CI 上の対応: crates/awop-control-plane/src/runner_result_safety.rs:414 の ignored DB テスト queued_safe_stop_survives_restarts_and_releases_the_lease_once は .github/workflows/ci.yml:343-344 の同名 filter で選択される。以下の『CI 選択』は workflow の定義を意味し、実行成功の確認ではない。通常の非 ignored unit test は .github/workflows/ci.yml:113 の cargo test --workspace --locked --offline で選択される。
- 報告（未検証）: 旧テスト :583 Lease expiry: 上記 DB テストの runner_result_safety.rs:831-886 が実 worker による expiry を起動し、Task WAITING／RUNNER_RECONNECT、Execution WAITING、Lease HELD・version 不変、queue ACK を確認する。旧テストの Task version、Claim／Reservation 保持、再 enqueue なしの全 assertion は同箇所では確認しない。追加 DB assertion が必要。
- 報告（未検証）: 旧テスト :645 enqueue 後の Lease renewal: lease_expiry_worker.rs:304 の expiry_snapshot_is_fenced_to_the_original_lease_version_and_session は payload の整合性を検証する unit test で、実 DB の enqueue→renew→dispatch は検証しない。通常 workspace test で選択。旧ケースに対応する DB テストは確認できなかった。
- 報告（未検証）: 旧テスト :695 authenticated ordinary Result: runner_result_safety.rs:414 の DB テストは safe-stop の永続化と ACK を検証するが、EXECUTION_RESULT の分岐ではない。runner_task_plain_result.rs:67 の record は command kind を START／VALIDATE／OTHER に限定し、旧 fixture の STOP（旧テスト :338）とは入力条件も異なる。ordinary Result の永続化と EXECUTION_RESULT ACK を確認する対応 DB テストは特定できなかった。
- 報告（未検証）: 旧テスト :748-750 current Lease safe-stop: runner_result_safety.rs:414 の DB テストは認証 ingress 後、dispatch 前の HELD、Safety queue ACK、dispatch 後の RELEASED と version +1、Claim ACTIVE／Reservation HELD、再実行時の一回限りの解放を確認し、CI filter の対象。旧 STOP／SUCCEEDED と異なり START／INTERRUPTED／started=true を使い、Task assignee と released_at の旧 assertion は直接確認しない。
- 報告（未検証）: 旧テスト :751-753 expired WAITING Lease safe-stop: 上記 DB テストの成功時 Lease は now()+5 minutes（runner_result_safety.rs:462-467）。後半の expiry ケースは停止証明の ingress と解放ではないため対応しない。expired HELD のまま停止証明を受理し、worker だけが解放する DB ケースが必要。
- 報告（未検証）: 旧テスト :834-897 current／missing、current／invalid、expired／missing、expired／invalid の4ケース: runner_task_stop_results.rs:400 の forged_or_incomplete_stop_summaries_are_rejected は不正な stop summary を検査する unit test で、missing、両 Lease 状態、ingress rollback と DB 無変更を網羅しない。通常 workspace test で選択。4組の DB ケースが必要。
- 報告（未検証）: 旧テスト :900-950 ingress 後の Lease 更新: runner_result_safety.rs:611-633 は受理済み queue entry を再び PENDING にして Lease version を変更し、worker が HELD のまま ACK することを確認し、CI filter の対象。ただし一度解放した Lease を fixture で HELD に戻すため、旧テストの ingress→実際の renewed_at／expires_at 更新→最初の dispatch をそのまま証明せず、expiry 値や released_at を確認しない。
- 報告（未検証）: 追加 fixture の提案: runner_result_safety.rs:414-503 の専用 PostgreSQL clone、既存 Runner／Task／Execution／Claim／Reservation、認証済み router と durable Safety pools を再利用する。旧 STOP／SUCCEEDED を直接照合する場合は SENT の STOP command と対応する Result を用意する。ordinary Result は現行 ingress が受け付ける START／VALIDATE／OTHER で別に検証し、旧 STOP 入力との差を明示する。
- 報告（未検証）: expiry の追加 DB ケースは lease_expiry_worker.rs:112 enqueue、:210 process、:168 apply、:227 run_batch を対象にする。期限切れでは Task／Execution WAITING、Task version、Lease HELD／released_at NULL／version、Claim ACTIVE、Reservation HELD、ACK と再 enqueue なしを確認する。enqueue 後更新では更新後 expiry／version を保持し、Task IN_PROGRESS、Execution RUNNING、Lease HELD、古い entry ACK を確認する。
- 報告（未検証）: Result の追加 DB ケースは runner_task_liveness.rs:105 handle→:157 persist、runner_task_stop_results.rs:177 record または runner_task_plain_result.rs:67 record→runner_result_safety.rs:35 enqueue→:310 run_batch→:280 process→:179 release_waiting を対象にする。expired safe-stop は ingress 後の Result 1件・queue PENDING・Lease HELD、dispatch 後の queue ACK・Lease RELEASED／released_at・version +1、Task／Claim／Reservation 維持を確認する。拒否4組は ingress 前後の OperationResult、CommandOutbox、TaskQueueEntry、Lease を比較し無変更を確認する。更新競合は Result 受理後に Lease expiry と version を更新してから dispatch し、更新値・HELD／released_at NULL と queue ACK を確認する。ordinary Result は Result 1件と EXECUTION_RESULT entry の ACK を確認する。
- 報告（未検証）: 可視の実装差として、旧 ordinary Result fixture の STOP は現行 plain-result ingress の許可 command kind に含まれない。ただし対象要件 requirements/06-task-assignment.md:102 は Result の予約容量または分離 Queue と受理済み操作の保持を規定しており、この旧入力を受理すべきとまでは特定できないため、仕様違反とは判定しない。同 :84-86 と implementation-tasks/06-task-assignment/tickets/AWOP-06-06.md:44-45 は完全停止後の実行枠解放と占有維持を要求するが、今回確認した範囲では確定的な production discrepancy は見つかっていない。

## Follow-up

- なし
