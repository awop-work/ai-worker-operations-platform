# review-g2-fair-and-waiting-production-boundary-v24 実行Summary

- Task: review-g2-fair-and-waiting-production-boundary-v24
- Worker: slot-2
- Attempt: 30dee2fb-9349-412b-8e1f-58aed5de445b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T15:55:58.012Z

## 実行結果

旧 Scheduler の通常 dispatch と Safety Worker の本番接続を区別し、Rust の公平選択と WAITING Lease 解放条件を静的に確認した。旧2ゲートの全ケースと v24 の版同一性は確定できていない。

## 変更Path

- なし

## 検証

- 指定ディレクトリのソース、旧テスト、要件、Ticket、v17 Summary の読み取りと呼出元検索: 静的確認のみ。テスト再実行、DB・外部サービスへの接続、ファイル変更は行っていない。
- 指定ディレクトリの Git 版確認: 指定ディレクトリは独立した Git チェックアウトではなく、Git は親リポジトリを参照した。したがって、その HEAD や object 検索を指定版の証拠には使えず、Rust 候補の v24 SHA 22166eedb76d の同一性を確認できなかった。

## Findings

- 報告（未検証）: 観測・公平性: 要件 requirements/06-task-assignment.md:102 と implementation-tasks/06-task-assignment/tickets/AWOP-06-09-R2-pr17-scheduler-atomic-eligibility.md:52 は、サービス全体の候補選択と実運用 dequeue／dispatch に Project 間公平性と Project 内 FIFO を要求する。CLI や Web の明示的な個別 Task 受領を公平 Scheduler に必ず通す、とまではこの文言から導けない。
- 報告（未検証）: 観測・旧版の呼出境界: c1-develop-integration/src/control-server/task-assignment/queue/queue-repository.ts:1120、:1238 の通常 dispatch は公平選択を持つが、指定 src 内の検索では本番呼出元を確認できなかった。src/auth/server-runtime-owner.ts:670 は Queue Repository を生成するものの、同:166 の Safety Worker が使うのは claimSafetyOperations／processClaimedSafetyOperation であり、通常 dispatch の本番接続を示さない。Dashboard 側は listQueuedEntries の読取である。
- 報告（未検証）: 観測・Rust の公平性: g2-f9c1ecf-batched-tests/crates/awop-control-plane/src/assignment.rs:128 の fair_project_selection は同ファイル内の純粋関数テストからのみ呼ばれていた。runner_task_receipt.rs:223 は指定 Project 内の先頭 Queue を読むが、Project 間の選択は示さない。提案: サービス全体で候補を選ぶ製品入口とその所有者を確定し、存在する場合はそこに公平選択とカーソル永続化・原子的 handoff を接続して製品経路で検証する。旧 dispatchNext をそのまま移植する必要性までは確定していない。
- 報告（未検証）: 観測・WAITING Lease: Rust の runner_result_safety.rs:179 は成功した STOP／CHECKPOINT、または開始済み INTERRUPTED の START 失敗と停止証拠を要求する。解放時は WAITING Task・最新 WAITING Execution、対応する active Claim、同一 Runner／Session／Generation の最新 Lease、未解放 Reservation、有効な waitingInfo、HELD Lease の ID・version を再照合する。受理後に状態が変わった場合は新しい状態を変更せず Queue 処理を終える。単に Result が受理済みというだけでは解放条件を満たさない。
- 報告（未検証）: 観測・WAITING の製品試験: runner_result_safety.rs:770 以降には Web 受領由来の START Result を認証付き入口で受理し、重複結果を1件に収束させ、Safety Worker 後に Lease が解放される試験がある。ただし fixture が Task／Execution を直接 WAITING に設定するため、公開入口から WAITING 遷移までの一連の証拠ではない。既存成功記録と該当 snapshot の対応は今回確定できていない。
- 報告（未検証）: 観測・旧 WAITING の3ケース: 旧 awop-06-06-waiting-lease-release.test.ts:915、:943 は不完全 projection が他 Project の Queue を止めないことと、Assignee 単位の公平 dispatch を確認する。同:994 は Project をまたぐ Claim 時 fence を確認する。v17 Summary は後者に対応する Rust の waiting_assignee_fence_applies_across_projects_at_receipt の隔離 DB 成功を記録するが、前2件の Scheduler 経路をその受領試験だけで代替したとはいえない。
- 報告（未検証）: 観測・旧 admission の残件: admission-transaction.test.ts:540 は Queue 投入時の上限競合、:604 は同時受領、:671 は確定済み再送、:735／:829 は Permission／Conflict 更新との競合、:925／:1114／:1184／:1321 は公平 dispatch・atomic handoff・失敗後 rollback／復旧、:1246 は Safety と重い処理の順序を扱う。v17 の同時受領成功は Queue 投入や dispatch 復旧の証拠にはならない。Rust の receipt_dependency_versions_match_legacy_eligibility も、旧競合と保存行不変の全条件への対応を今回確定できていない。
- 報告（未検証）: 提案・検証の切り分け: 既存製品試験で条件と成功記録が一致するものは再利用し、未証明の Permission／Conflict 競合、確定再送の全保存行不変、Queue 投入時の上限と敗者行不在、受理後の WAITING 解放・stale version の各条件は該当製品入口と実 DB 証拠を照合する。公平 dispatch の製品所有者が確認できた後、その接続がない箇所は実装差として扱う。再試行可能時刻は assignment.rs:369 に内部表現があるが、公開応答まで保証されるかは未確認。

## Follow-up

- 候補ディレクトリと f9c1ecf＋v24 SHA 22166eedb76d を結び付ける manifest または対象 patch の所在を提示し、版同一性を確認する。
- 旧2テストの全ケースについて、現行製品入口、既存成功記録、未検証条件を一対一で照合する。特に Queue admission・dispatch 復旧、Permission／Conflict 競合、公開 retryAt と WAITING 解放の stale 条件が残る。
- サービス全体の候補選択を実際に起動する本番入口と所有責務を確定し、公平 Scheduler の接続要否と必要な製品試験を決める。
