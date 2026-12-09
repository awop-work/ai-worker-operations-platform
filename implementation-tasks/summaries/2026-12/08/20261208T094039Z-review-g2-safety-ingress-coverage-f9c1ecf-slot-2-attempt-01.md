# review-g2-safety-ingress-coverage-f9c1ecf 実行Summary

- Task: review-g2-safety-ingress-coverage-f9c1ecf
- Worker: slot-2
- Attempt: 9a0b970a-206d-4f59-865d-127bb7c9d4e8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:40:39.979Z

## 実行結果

静的調査の結果、指定された旧 Safety ケースの Rust CI 対応は一部に留まり、実 DB での製品入口から処理完了までの証拠が不足しています。テストは実行していません。指定 HEAD と tree の一致は確認しました。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}: HEAD 3b8ce9681b0e376e10e9998071073d170d0bdc92、tree ce546746cb9762a0b8bcbb5063664283bc2466f5。指定値と一致。
- 指定範囲のソース、テスト、CI、要件・Ticket の静的照合: 実 DB テストおよび外部接続は契約に従い未実行。CI selector の存在は確認したが、実行成功は確認していない。

## Findings

- 報告（未検証）: 旧テスト共通: tests/integration/awop-06-09-r4-safety-product-paths.test.ts の対象ケースは .github/workflows/ci.yml:425 の critical database gate に残っている。これは旧 TypeScript 経路の証拠であり、Rust の製品経路の証拠として代用できない。
- 報告（未検証）: Heartbeat identity、旧524: crates/awop-control-plane/tests/liveness_database.rs:9 の concurrent_heartbeats_recover_the_last_committed_session_version は同一 operation ID、version 1→2、recover を検証し、ci.yml:316 の --test liveness_database -- --ignored で選択される。ただし同テストの liveness::record/recover は production 呼出しを確認できず、実 ingress は runner_task_liveness.rs:157,291 の予約 liveness pool 上で Session を直接更新する。したがって Rust 製品入口で旧 worker identity の同等性を示したものではない。要件は予約容量または分離 Queue を許すため、内部 identity 実装の違いだけを仕様違反とは判定しない。
- 報告（未検証）: 通常 Result、旧695: runner_task_liveness.rs:157,188,207 と runner_task_plain_result.rs:178,185 は認証済み入口、Result 保存、durable 設定時の Safety enqueue をつなぎ、runner_result_safety.rs:310 は worker が処理する。ci.yml:343 の queued_safe_stop_survives_restarts_and_releases_the_lease_once は safe-stop の DB 証拠であり、通常 Result の保存・EXECUTION_RESULT ACK を示さない。対象通常 Result の Rust 実 DB 対応は未確認。
- 報告（未検証）: Runner claim の分離、旧954: runner_task_command_claim.rs:89-119 は __awop_queue 行を候補から除外する。runner_result_safety.rs:641 付近の DB ケースは通常 pool を塞いだ CANCEL claim と再配送を確認するが、Safety 行だけを置いて EMPTY を確認する旧ケースには対応しない。単体テスト runner_task_command_claim.rs:368 は payload 順序の検証であり、DB claim 分離の証拠ではない。
- 報告（未検証）: Git report、旧1025: runner_task_liveness.rs:221,238 と git_operation_reports.rs:119,155、runner_result_safety.rs:317-336 は durable enqueue から Audit 保存・ACK までの接続を示す。git_operation_reports.rs:177 の recovers_reports_only_from_the_bound_execution_and_session は単体テストで、ci.yml:113 の通常 cargo test で選択される。認証付き入口、同一再送、異内容拒否、worker 前後の Audit と ACK を一体で示す Rust DB ケースは確認できない。Git Audit report を一般 Execution Result と同一視しないことは AWOP-06-09-R4-safety-product-paths.md:97 と整合する。
- 報告（未検証）: Cancel、旧1111: ci.yml:343 が選択する runner_result_safety.rs:414 の queued_safe_stop_survives_restarts_and_releases_the_lease_once は、同ファイル:641 以降で CANCEL claim・retry と、:700 以降で合成 Safety CANCEL から STOP 生成を検証する。旧ケースの、生成された同じ STOP を claim し、その safe-stop Result を受信して ACK までつなぐ一連の DB 証拠とは部分対応。
- 報告（未検証）: batch 満杯、旧1247: runtime.rs:310 の safety_batch_limits_concurrency_and_leaves_unscheduled_work_on_shutdown は concurrency と shutdown 時の未着手処理をメモリ上で検証し、ci.yml:113 の通常 cargo test で選択される。実 DB で worker batch が占有された状態の通常 Result の受付・永続化・後続処理は示さない。
- 報告（未検証）: 本番配線: main.rs:119,164,250-254,308-320 では service 時に Safety pools、durable report 設定、Cancel／Result worker を接続する。preview では設定に依存する。requirements/06-task-assignment.md:102 は Safety 操作の予約容量または分離 Queue と受理済み操作の非破棄を要求し、AWOP-06-09-R2-pr17-scheduler-atomic-eligibility.md:53,61 は実経路の優先・非飢餓の integration evidence を要求する。配線の静的存在だけでは実 DB での非飢餓や耐障害性は確定できない。

## Follow-up

- 専用に移行済みの隔離 PostgreSQL clone を使う Rust DB fixture を追加し、production 相当の Safety pools と durable 設定を有効にして、認証済み Runner と現行 Session／Generation、対象 Task／Execution、送信済み command を用意する。通常 Result を入口から送信し、operation_results 1件、command ACK、EXECUTION_RESULT Safety 行の PENDING→ACKNOWLEDGED を検証する。
- 同 fixture の独立ケースで、Safety marker 行だけが存在するとき authenticated commands/claim が EMPTY を返すこと、Git report の同一再送と異内容拒否、worker 前 Audit 不在・処理後 Audit 1件と ACK を検証する。
- Cancel は durable CANCEL 行から worker が生成した STOP の operation ID を実 claim で取得し、その ID に対する safe-stop Result を送信して command と Safety 行の ACK を確認する。既存の safe-stop／restart DB 証拠は維持する。
- batch 満杯は worker の処理を同期 barrier で占有し、追加の通常 Result が受付・durable 保存されること、解放後に両方が処理されることを確認する。対象テストを既存 isolated DB CI gate に明示追加し、skip なしの結果を確認する。
- Heartbeat は production の認証済み ingress に対する連続更新と予約 pool の利用を DB で確認し、旧 identity 自体を移植要件にするかは現行契約との差として判断する。Lease expiry ケースの検証は今回の範囲に含めない。
