# parity-legacy-scope-and-worker-hooks 実行Summary

- Task: parity-legacy-scope-and-worker-hooks
- Worker: slot-2
- Attempt: 97c6965b-d373-4df8-9bfb-86582c4fab18
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:39:16.099Z

## 実行結果

指定範囲の静的調査では、旧４モジュールの実行時呼出元を確認できなかった。Rust 本番には共通の再開経路があるが、Human Gate 承認後に同一 Runner Session で再開できない具体例がある。４領域すべての製品上の移植完了・未完了を断定するには、対応する状態更新と試験の追加照合が必要。

## 変更Path

- なし

## 検証

- rg による指定範囲のモジュール名・公開関数・関連状態・Rust 本番起動経路の検索: 読み取り専用で実施。テストや実装は実行していない。

## Findings

- 報告（未検証）: 観察: 指定された src、crates、tests、CI 関連範囲で、旧４ファイルのパスと公開関数を検索した。定義元以外の直接参照は tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:16 の timeout-retry-policy の型専用 import のみで、実行時呼出ではない。scope-expansion-resume、blocker-recovery、conflict-review-runner-recovery の直接呼出元も見つからなかった。これだけでは動的読込や指定範囲外の呼出を否定できず、「旧試験専用」とも断定できない。
- 報告（未検証）: 製品上の具体例: crates/awop-control-plane/src/runner_workflow_scope_gate.rs:120 は scope 拡張で Task を HUMAN_GATE 待ちにし、同:169 で Gate を保存する。Gate 承認後の RESUME は crates/awop-control-plane/src/runner_task_receipt.rs:350 から runner_task_resume.rs:85 に進むが、同:100 は同じ Session を ANSWER 待ち以外で拒否する。したがって Runner が接続を維持したまま Scope Gate が承認されても、同一 Session からの再開は EXECUTION_NOT_RESUMABLE となる。requirements/11-release-plan.md:77 は Human Gate 解決後の Checkpoint 再開を掲げる。旧 scope-expansion-resume.ts:839 は同じ Runner の online 状態を確認し、同:862 で新 Execution の checkpoint 再開を返す。
- 報告（未検証）: Blocker の対照: 旧 src/control-server/workflow/blocker-recovery.ts:619 は Runner 再接続、依存完了、承認反映を判定し、同:650 で Queue 再投入か新 Execution を選ぶ。Rust の crates/awop-control-plane/src/receipt_waiting_admission.rs:33 は未解決 Blocker を拒否し、依存・Gate 等の解除条件を照合する。runner_task_resume.rs:177 は Lease と新 Execution を作成し、同:203 で Task を IN_PROGRESS にする。ただし自動 Blocker 解決と Queue 末尾への再投入を同じ状態更新として確認できていない。requirements/07-conflict-and-gates.md:266 はそれらの回復条件を定める。
- 報告（未検証）: Timeout の対照: 旧 src/control-server/workflow/timeout-retry-policy.ts:9 は既定30分・最大3回の retry を定義し、同:253 で失敗分類と回数から新 Execution の可否を返す純粋関数である。Rust の crates/awop-control-plane/src/runner_task_plain_result.rs:25 は TIMED_OUT を FAILED として受け取り、同:177 で Result を保存する。これは旧ポリシーによる期限判定や retry 回数制限の証拠ではない。requirements/04-workflow.md:81 は Run Controller に Timeout と Retry 上限を求めるが、具体的な既定値が現行要件で必須かは未確認。
- 報告（未検証）: Conflict Review の対照: 旧 src/control-server/conflict/conflict-review-runner-recovery.ts:315 は Claim 前後の Runner を選び、同:345 は offline 待ちと Artifact からの再開、同:445 は同じ Runner の新 Session への再結合を表現する。Rust の runner_task_resume.rs:8 は同じ Runner、最新 Execution、権限、Reservation 等を検査し、receipt_conflict_snapshot.rs:316 は現在の Conflict 判定を照合する。ただし、この共通 Task 再開処理から、Review 専用の保存済み Artifact を用いた再開や Claim 前の Runner 選択までの対応は確認できない。requirements/07-conflict-and-gates.md:142 は Claim 前後の実行先と offline 後の再開を規定する。
- 報告（未検証）: Rust の crates/awop-control-plane/src/main.rs:121 と同:337 はサービス起動時に workflow recovery worker を起動するが、runner_workflow_recovery.rs:94 の対象は保存済み TASK_WORKFLOW_RESULT の継続であり、上記４機能すべての回復を意味しない。.github/workflows/ci.yml:65 は Rust の test と release build を実行する構成である。

## Follow-up

- 旧モジュールの動的読込や範囲外の呼出元が存在するか、必要に応じて調査範囲を指定する。
- Scope Gate 承認後の同一 Session 再開について、専用 DB を用いた製品経路の再現試験と、Checkpoint・追加 Reservation の更新までの照合を行う。
- Blocker の Queue 更新、Timeout／Retry の本番制御、Conflict Review の Artifact 再開について、それぞれの入口から DB 更新まで追加照合する。
