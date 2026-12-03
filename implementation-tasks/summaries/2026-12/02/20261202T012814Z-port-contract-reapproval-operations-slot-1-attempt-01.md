# port-contract-reapproval-operations 実行Summary

- Task: port-contract-reapproval-operations
- Worker: slot-1
- Attempt: 07f05a32-3115-42b1-96a5-7630b571aec3
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T01:28:14.240Z

## 実行結果

26d9455 と 81a55d6 の再承認要求・承認を読み取り専用で照合した。主要な状態遷移と待機監査は対応しているが、監査の変更フィールド数、重複判定、旧ライブラリの公開能力に差がある。全入力や両版の実行結果を今回比較していないため、完全な同等性は未確定。

## 変更Path

- なし

## 検証

- 指定コミットの git show / git grep と移植調査資料の読取: ソース照合のみ。テスト、DB、実行プロセスは起動していない。
- 既存記録: docs/migrations/rust/2026-11-30-parity/legacy-suite-results.tsv: 旧 awop-03-08 の unit 14件、DB結合6件は成功・skip 0 と記録されている。今回の実行結果ではない。
- 既存記録: docs/migrations/rust/2026-11-30-parity/resume-claim-and-waiting-events.md:31: 契約の再承認が既に承認済みの待機タスクについて、次の対応者5条件で両版とも再開した記録がある。要求・承認操作全体の同等性を示すものではない。

## Findings

- 報告（未検証）: 【操作別・ソース照合】再承認要求の通常構成: 旧 src/control-server/request/request-production-composition.ts:746 の仕様競合用 port と src/control-server/request/request-api.ts:775 から reapproval.ts:216 に接続する。Rust は Runner の結果処理 runner_conversation_delivery.rs:340 → request_specification_intent_question.rs:82 → request_specification_change.rs:75 → request_contract_reapproval.rs:72。Rust の公開 propose は request_contract_reapproval.rs:65 にあるが、この版の製品ソース内に直接呼出は見当たらない。
- 報告（未検証）: 【再承認要求の入力・保存】旧 reapproval-input.ts:32,51 と reapproval-persistence.ts:300 は現契約・新契約、旧版 ID、expectedVersion 等を扱い、承認済み最新版と現契約を照合する。Rust request_contract_reapproval.rs:27,87 は承認済み版 ID、新契約、actor、generation 等を受け、保存済み承認版と所有者の承認を照合する。両版とも goal、acceptanceCriteria、repositoryIds、scope、forbiddenScope の変更を再承認対象とし、不変の契約版を追加して Request を APPROVED から AWAITING_REQUESTER_APPROVAL、version +1 にする。根拠は旧 reapproval-contract.ts:34、reapproval.ts:253,295、reapproval-default-ports.ts:300、および Rust request_contract_reapproval.rs:16,107,123,144。
- 報告（未検証）: 【待機イベント・監査】両版とも対象 Request に結び付く IN_PROGRESS Task を列挙し、Task ごとに CONTRACT_REAPPROVAL、REQUESTER、APPROVE_CONTRACT、NEW_EXECUTION_AFTER_REPLAN を示す監査を保存し、契約単位の要求監査を追加する。旧 reapproval-default-ports.ts:47,90、reapproval.ts:330、reapproval-persistence.ts:576；Rust request_contract_reapproval.rs:160,177、request_contract_reapproval_audit.rs:48。両版の該当処理は Task の状態自体を直接 WAITING に更新するものではない。
- 報告（未検証）: 【保存データの相違】要求監査の changedFieldCount は旧 reapproval-persistence.ts:585,611 では再承認対象フィールドの変更数、Rust request_contract_reapproval.rs:171 と request_contract_reapproval_audit.rs:99 では正規化済み現契約の全変更フィールド数。対象5項目と説明用項目を同時変更すると数値が異なり得る。製品要件上の許容性は未判定。
- 報告（未検証）: 【要求の重複】旧 reapproval.ts:255,287 と reapproval-default-ports.ts:273,134 は指定版または保留版を再利用し、各待機監査の identity・digest・actor・generation を照合して REPLAY / CONFLICT を判定する。Rust request_contract_reapproval.rs:117,266 は保留版の root・content digest・actor と要求監査の件数対 Task 監査件数を照合する。Rust の再送経路では各 Task 監査の payload digest 全体を旧版と同じ方法では照合していない。欠損・不整合データでの実行比較は未実施。
- 報告（未検証）: 【承認】旧の通常 HTTP は src/app/api/projects/[projectId]/requests/[requestId]/approval/route-implementation.ts:145,160 → request-plan-control → request-api.ts:747 → persistence/task-contract-approval/store.ts:575。Rust は browser_requests.rs:64,635 → request_approval.rs:137,236。両版は Requester、対象の最新保留版と expectedVersion を確認し、approvals を追加、Request を APPROVED/version +1 とし、過去の承認から REAPPROVAL 監査を分類する。旧 store.ts:575,591 と Rust request_approval.rs:97,170,197 が根拠。Rust は同一 idempotency key 等から決まる approval ID と更新後 version が一致する場合に再送を返す（同:32,159）。旧の直接 approve は待機状態を要求し、CLI の別経路には独自の重複照合がある（store.ts:503,543,575）。HTTP 全体での重複挙動の同等性は未確定。
- 報告（未検証）: 【旧ライブラリだけの公開能力】旧 reapproval.ts:154,164 は caller-owned transaction、カスタム transaction runner・clock・version store・state/task/event/audit port、明示的な version ID、および待機イベント・監査の in-memory 観測を公開する。旧 reapproval-input.ts:51、reapproval-operation-contract.ts:227,241、reapproval-default-ports.ts:187,216 も参照。Rust の Proposal / PendingApproval は狭い入力・出力で、公開 propose と crate 内 prepare を提供する（request_contract_reapproval.rs:27,38,65,72）。旧結果にある classification、changedFields、イベント ID・EMITTED/REPLAY は Rust PendingApproval にはない。旧 approval store の明示的 reapprove も store.ts:591 にある。これらはライブラリ能力の差であり、そのまま通常 HTTP の欠陥とは判定しない。
- 報告（未検証）: 【旧7ファイルの担当】reapproval.ts は処理本体、reapproval-contract.ts は分類・待機契約、reapproval-input.ts は入力検証、reapproval-operation-contract.ts は入力・結果・port・エラー契約、reapproval-errors.ts はエラー生成、reapproval-default-ports.ts は既定永続化とテスト用 port、reapproval-persistence.ts は版・イベント・監査の補助処理。Rust 側の主対応は request_contract_reapproval.rs と request_contract_reapproval_audit.rs。旧エラーは複数の安定コードを持ち、Rust は ReapprovalError の分類に集約されるため、入口ごとの外部エラー一致は別途確認が必要。
- 報告（未検証）: 【既存試験の限界】旧 tests/integration/awop-03-08-reapproval.test.ts:300,372 と tests/unit/awop-03-08-reapproval.test.ts:538,578,687 は待機イベント、再送、競合を対象とする。Rust の既存成功記録にある requests.rs:142 の試験は純粋な判断関数 requests.rs:105 を対象とし、request_contract_reapproval.rs の DB 処理を直接検証する証拠ではない。仕様競合の通常経路、承認時の各競合・権限失効、および永続監査の全フィールドについて新旧実行比較は未確認。

## Follow-up

- なし
