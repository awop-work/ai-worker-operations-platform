# review-receipt-full-predicate-dec02 実行Summary

- Task: review-receipt-full-predicate-dec02
- Worker: slot-1
- Attempt: 110c6b6a-ca96-4b1b-aa89-bf14fc1dcc2d
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T13:09:36.546Z

## 実行結果

固定版 26d9455 と 81a55d6 を読取比較した。旧の3つの実行時 export は、15項目の固定配列 ELIGIBILITY_VERSION_FIELDS、各項目を比較する eligibilityVersionFieldMatches、evaluateTaskReceiptEligibility。版照合は各 projection と厳密一致し、TaskGroup は null 同士、依存は全要素が単一の dependencies 版に一致する必要がある。空の依存配列は真となる。通常 CLI は依存先頭の版を代表値にし、他の多くの版は同じ読取値から入力と projection を組み立てる（26d9455:src/control-server/task-assignment/eligibility-input-predicate.ts:204、cli-task-receipt-production.ts:1041）。

判定順は Project、全版、担当者・所属・権限、Group 対応、Task／Group・依存・Queue、Conflict・Map、Runner・Binding・Adapter・枠。短絡評価されるが、evaluate 自体は拒否理由を返さず、false と null ID、入力版の凍結コピーを返す。通常 CLI はこの false を TASK_NOT_RECEIVABLE に集約する（同 predicate:324、cli-task-receipt-production.ts:1167）。

既存12述語の Project・所属・権限・Group・依存・Map・Queue は Rust の結合と eligibility SQL に、Runner 可用性・Binding 対象／状態は入口と SQL に、枠は slot_is_free に対応する。Adapter の独立入力と任意上限の3値判定は Rust にない。旧通常 CLI は Adapter available=true、最大・容量=1 を構築する（26d9455:src/control-server/task-assignment/eligibility-facts.ts:3、cli-task-receipt-production.ts:1121、81a55d6:crates/awop-control-plane/src/runner_task_receipt.rs:181,251,301）。Rust は任意の旧版ベクトル比較 API を提供せず、DB の現行行、復元世代、Task／Queue の期待版等を使う。

依存の異版差は既報：旧は拒否、Rust は DONE だけを見て受理した実測がある。receipt-dependency-versions.tsv と source-decisions-plan-session.tsv:12 を参照。Rust の通常 CLI は可用性、eligibility、枠、Conflict の順に判定し、Browser は eligibility、Conflict、枠の順（runner_task_receipt.rs:361、browser_task_receipt.rs:188）。

## 変更Path

- なし

## 検証

- git show 26d9455 / 81a55d6 の対象ソースを行番号付きで照合し、既存 parity 記録を参照: 読取比較を実施。依頼どおりテストは再実行していない。任意入力全体や競合時の実行結果は今回実測していない。

## Findings

- 報告（未検証）: 通常 CLI の複合拒否の優先順位に新たな差がある。Runner gate と Task が正常、所属が有効で、担当者不一致と TASK_RECEIVE 権限の無効・欠落が同時に成立すると、旧 readEligibilityInput は ASSIGNEE_MISMATCH を先に返し、Rust eligibility は PROJECT_ACCESS_DENIED を先に返す（26d9455:src/control-server/task-assignment/cli-task-receipt-production.ts:937,992、81a55d6:crates/awop-control-plane/src/runner_task_receipt.rs:197）。これはソース上の応答差であり、今回の実行検証や正式要件に基づく優先順位の正誤判定は行っていない。

## Follow-up

- なし
