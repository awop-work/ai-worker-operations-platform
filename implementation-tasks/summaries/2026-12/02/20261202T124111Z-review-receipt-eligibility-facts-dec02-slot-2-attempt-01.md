# review-receipt-eligibility-facts-dec02 実行Summary

- Task: review-receipt-eligibility-facts-dec02
- Worker: slot-2
- Attempt: f142ff1b-a522-4b33-83ec-0cf0d635dbe7
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T12:41:11.405Z

## 実行結果

固定版の旧実装 26d9455 と Rust 実装 81a55d6 を Git オブジェクトから直接照合した。以下は通常の新規受領経路で観測できる条件であり、任意の入力を受ける旧独立関数の全入出力契約が Rust に存在するという判定ではない。旧側の基準は src/control-server/task-assignment/eligibility-facts.ts:3 と src/control-server/conflict/conflict-eligibility-contract.ts:141。Rust の主要な入口は crates/awop-control-plane/src/runner_task_receipt.rs:288、共通判定は同:181、Web からの利用は crates/awop-control-plane/src/browser_task_receipt.rs:188。

12条件: 1. ProjectsMatch: runner_task_receipt.rs:187,197,209,223,317 の project 結合と条件に task・membership・permission・map・queue・binding が現れる。旧 adapter は独立行ではなく同じ repository binding から構成されるため、任意の別 project の adapter 入力を比較する独立判定はない。2. MembershipIsCurrent: 同:197-202 で actor、ACTIVE、left_at IS NULL に対応。3. PermissionMatches: 同:197-202 で project・role・TASK_RECEIVE を結合し enabled も要求する。4. TaskGroupMatches: 同:231-235 は project と ID で結合し、ID がある場合 READY かつ version 非負も要求する。旧の単独関数の一致判定より条件が多い。5. DependenciesAreReady: 同:240-242 は対象 project・task の依存先に DONE 以外がないことを確認する。内部結合のため参照先が存在しない異常データはこの SQL 単体では検出しない。6. MapIsCurrent: 同:243-245 は同 project・repository の CURRENT map を要求し、さらに map kind と version を制限する。7. QueueIsNext: 同:223-225,231-235 は project 内 QUEUED の順序先頭を対象とし、eligible_at、generation 等を確認する。旧の通常経路も cli-task-receipt-production.ts:966-969,999-1007 で全 QUEUED の先頭を先に選ぶ。8. RunnerIsAvailable: runner_session.rs:280-290 と runner_task_receipt.rs:301,361-362,251-275 は AVAILABLE を確認する。旧の taskReceiptAllowed に相当する独立した真偽値の照合は通常 CLI 経路で確認できず、Web は browser_task_receipt.rs:149-163 で receipt_intent と setup を追加確認する。9. RunnerBindingIsScoped: runner_task_receipt.rs:209-215,317-320 で project・repository・runner を結び、対象 binding を確認する。10. RunnerBindingAllowsReceipt: 同:209-215,301-312,317-320,361-362 に owner、ALLOWED、repository ACTIVE、runner AVAILABLE、binding ACTIVE が分散する。11. RunnerAdapterIsScoped: 同:209-215 の project・repository 結合が通常経路で使う対応箇所。旧通常経路の adapter も cli-task-receipt-production.ts:1145-1150 で同じ対象から作られ、Rust では別 adapter 入力の整合性を検査しない。12. ExecutionSlotState: runner_task_receipt.rs:251-285,369-370 は利用中 execution と lease を見て1枠の空きを判定する。旧通常経路は cli-task-receipt-production.ts:1012,1152-1163 で最大値・capacity を1に固定するため、この範囲で対応する。旧関数の任意の数値に対する INVALID_LIMIT／UNAVAILABLE／AVAILABLE の3値検査は Rust の slot_is_free にはない。

競合の4状態: 旧 conflict-eligibility-contract.ts:141-175 は transaction-bound application を ELIGIBLE、WAITING、BLOCKED、RECHECK_REQUIRED に変換し、理由と metadata を保持する。Rust の通常受領は receipt_conflict_snapshot.rs:316-375 で最新 decision の妥当性、NO_CONFLICT、generation、snapshot と現在入力・参照の一致を確認し、runner_task_receipt.rs:376-379 で false を TASK_NOT_RECEIVABLE にする。ELIGIBLE は現在の有効な NO_CONFLICT に対応するが Rust は追加検証を行う。WAITING の DEPENDENCY／WAITING_FOR_TURN、BLOCKED の CONFIRMED_CONFLICT／NEEDS_HUMAN_DECISION／DECISION_NOT_APPLICABLE、RECHECK_REQUIRED の stale／reservation-required は、いずれもこの通常受領経路では独立状態・理由として返らず false に集約される。snapshot 不一致も false になるが、予約要件を旧関数と同じ理由に分類する処理はここでは確認できない。旧 evaluateConflictEligibility の独立関数、型・metadata と不正な application に対する TypeError に相当する公開変換は、この経路では確認できない。

照合は静的読取のみで、実 DB の制約や他経路の網羅的な同値性は検証していない。旧独立関数と通常受領での固定入力との差、および上記の状態・理由の集約を区別して記録した。

## 変更Path

- なし

## 検証

- git show 26d9455:<旧対象ファイル>; git show 81a55d6:<Rust受領関連ファイル>: 固定コミットのソースを行番号付きで静的照合。テストと DB 操作は実行していない。

## Findings

- なし

## Follow-up

- なし
