# audit-plan-error-callsite-matrix-dec03 実行Summary

- Task: audit-plan-error-callsite-matrix-dec03
- Worker: slot-1
- Attempt: dafb89b4-1f21-4a39-8eec-086beedc82fc
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T15:45:18.340Z

## 実行結果

旧版26d9455の探索結果受付では、指定された2か所に届くTask Plan Repositoryの11種類の専用例外はいずれも同じ受付例外に変換され、通常の結果配送ではHTTP 409になる。Rust 81a55d6には同名の11分類はなく、対応する検査とDB失敗で応答が分かれる。各旧エラーについて同一条件でRustの応答を確定する実測は確認できていない。

## 変更Path

- なし

## 検証

- 固定版ソースの読取りとgit diffによる対象ファイルの照合: 旧版26d9455とRust版81a55d6を参照。テストや実装は実行していない。作業ツリーHEADは固定版と異なるため、旧配送処理はgit showの固定版を使用した。

## Findings

- 報告（未検証）: 観測：旧版の認識済み11コードは TASK_PLAN_REPOSITORY_INPUT_INVALID、PROJECT_SCOPE_VIOLATION、APPROVAL_REQUIRED、APPROVED_VERSION_STALE、SCOPE_VIOLATION、REQUEST_STATE_CONFLICT、PLAN_NOT_FOUND、TASK_NOT_FOUND、VERSION_CONFLICT、STORE_UNAVAILABLE、INVARIANT_VIOLATION（先頭のTASK_PLAN_REPOSITORY_は後ろ10件では省略）。定義は src/control-server/persistence/task-plan-repository-errors.ts:3 と同:27。
- 報告（未検証）: 11コードそれぞれについて、mapNestedErrorまたはacceptの外側catchに専用例外として到達した場合の結果は共通：値を返さず、EXPLORE_RESULT_ACCEPTANCE_IMPLEMENTATION_TASK_FAILEDをthrowし、元のfieldとcodeをそれぞれfieldとcauseCodeに保持する。両catchにはコード別の再送・再読取り分岐はない。根拠は src/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts:1034、同:1594、src/control-server/workflow/explore-result-acceptance/explore-result-acceptance-contract.ts:124。これは11コードすべてが通常のcreateTask経路で発生可能だと示すものではない。
- 報告（未検証）: 旧配送では、この受付例外を含むworkflow失敗は通常 TASK_TRANSPORT_INGRESS_REJECTED となり、messages入口はHTTP 409と同コードのJSONを返す。STORE_UNAVAILABLEでも、受付例外に包まれた後はこの扱いになる。配送側の利用不可判定は直接の取引競合とvalidation受付の永続化エラーを特別扱いするため、別途そこに該当する失敗は503になり得る。固定版 src/control-server/runner-transport/task-transport.ts:2757、同:2822、src/app/api/runner/v1/messages/route.ts:78。
- 報告（未検証）: Rust側の同目的の判定：後続実装タスクの提案形式・group・goal・constraints・ID・親／計画／契約scopeの不一致はRejected、計画状態や実行版の不一致もRejectedとなりHTTP 409。groupの結合不一致や対象repositoryの不足もRejected。直接のSQL失敗はDatabaseとなりHTTP 503。根拠は crates/awop-control-plane/src/runner_workflow_explore_done.rs:49、同:127、同:191、同:247、crates/awop-control-plane/src/runner_task_liveness.rs:41。
- 報告（未検証）: RustはDB競合の場合、入口で最大3回persistを試し、使い切るとUnavailableのHTTP 503を返す。それ以外のエラーはそのまま返す。再送された結果の一致検査ではID・連番・workflow digest・保存されたstatus／summaryを照合し、不一致はRejectedとなる。これは旧11コードそれぞれの再送結果を個別に実測したものではない。根拠は crates/awop-control-plane/src/runner_task_liveness.rs:128、crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:215。
- 報告（未検証）: 既存実測：docs/migrations/rust/2026-11-30-parity/workflow-error-disposition.tsv:32 は旧受付のIMPLEMENTATION_TASK_FAILEDを直接または上位例外の原因として配送へ渡した2条件で結果拒否と記録する。error-contracts-and-responses.md:3 は専用例外の識別、同:7は配送分類の測定範囲を記載するが、11種類を各catchから通したHTTP実測ではない。
- 報告（未検証）: docs/migrations/rust/2026-11-30-parity/workflow-result-replay-http.tsv:1 の初回・再送などは実装結果の比較であり、計画エラー11種類の比較ではない。workflow-result-shapes.md:105 はSupervisorの4判断の初回・再送が両版204だった条件を記録するが、エラー注入結果ではない。

## Follow-up

- 各旧エラーを発生させる具体的な状態と、Rustで同じ状態を再現した場合のHTTP応答の1対1対応は未確定。必要なら専用DBで条件ごとの比較が必要。
