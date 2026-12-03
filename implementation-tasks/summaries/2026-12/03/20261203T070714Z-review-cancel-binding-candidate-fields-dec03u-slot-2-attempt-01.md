# review-cancel-binding-candidate-fields-dec03u 実行Summary

- Task: review-cancel-binding-candidate-fields-dec03u
- Worker: slot-2
- Attempt: bb5f14ca-ee65-4f09-9453-67d5cd16f36c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T07:07:14.316Z

## 実行結果

固定コードから、旧単独APIと配布Rustの候補項目・既存PENDING再利用条件を照合した。旧通常入口の候補生成元は指定読取範囲外のため確認できず、実測による同等性も未確認。

## 変更Path

- なし

## 検証

- git show 26d9455 および 81a55d6 の指定ソースを読み取り照合: コードを確認。DB・HTTPの実測は行っていない。
- 指定の既存 parity 資料と旧 unit test を確認: 既存資料は状態・件数の観測を示すが、候補の全保存値や既存PENDINGとの項目比較を証明しない。

## Findings

- 報告（未検証）: 【旧単独API】26d9455 の src/control-server/workflow/finalizer/revert-request-terminal.ts:1095-1141,1158-1183 は、確認済み統合証跡から対象を作り、指定または生成した requestId と operationId、snapshot、sourceEvidenceId、任意の remoteTargetBindingId を repository.create に渡す。createRevertRequest は source-symbol-uses.tsv:3999 では通常製品からの呼出元が0件であり、これだけを旧通常入口の挙動とは扱えない。
- 報告（未検証）: 【旧候補の保存元】26d9455 の src/control-server/workflow/finalizer/cancel-revert-evidence.ts:87-150 は request.requestId → revert_request_id、request.integrationTarget の PR番号・repository・branch・両commit・method・content digest → 対応列、source evidence の evidenceId → source_evidence_id、snapshot の executionId・snapshotId → source列、入力 operationId・任意 remoteTargetBindingId → 対応列とする。binding_id は指定値または生成値で、PENDING/version 0、post-Revert項目はnull。request target と source evidence の対象項目は cancel-revert-evidence-input.ts:808-876 で一致を要求する。
- 報告（未検証）: 【Rust候補の保存元】81a55d6 の crates/awop-control-plane/src/runner_remote_cancel_revert.rs:21-75 は、handoff の project・task・execution・operation、関連する integrated target binding の snapshot・repository・remote_evidence_id・binding_id・branch・両commit・PR番号・content_identifier、source evidence summary の method または integrationMethod を保存する。binding_id と revert_request_id はそれぞれ project:operation の hash に接頭辞を付けて生成する。PR番号は正値を要求する一方、旧単独入力の cancel-revert-evidence-input.ts:241-248 は null や省略も許す。対象bindingとsource evidence・result evidence・snapshotのJOIN条件は同Rustファイル:26-51にある。
- 報告（未検証）: 【証跡の区別】Rustの source_evidence_id は統合前の target binding が参照する remote_evidence_id であり、handoff結果の evidence_id と evidence_digest は別物。後者は runner_remote_cancel_revert.rs:85-89 から runner_remote_cancel_terminal.rs:231-250 の終端記録用 proof に渡る。旧 repository は保存済みsource evidenceの識別子、内容、PR番号を再検証する（26d9455 の src/control-server/persistence/cancel-revert-binding-repository.ts:484-572,825-849）。
- 報告（未検証）: 【既存PENDINGへの再送】旧 repository は binding ID、request ID、operation ID、または task/snapshot/repository で競合を探し、request ID と PR番号を含む source identity 全項目が一致すれば既存行を再検証して返す。binding ID 自体は比較項目に含まれない（26d9455 の cancel-revert-binding-repository.ts:901-925,1062-1097,1125-1148）。unit test:401-417 は異なる binding ID での再利用を確認する。Rust は INSERT ON CONFLICT DO NOTHING 後、operation と source identity の一部で既存行を検索するが、その検索条件には revert_request_id、pull_request_number、生成した binding_id が含まれない（81a55d6 の runner_remote_cancel_revert.rs:65-84）。したがってそれらが異なる既存PENDINGに対する扱いはコード上で異なり得るが、実際の競合と応答は未実測。
- 報告（未検証）: 【入口とトランザクション】Rustの post-Revert確認入口では prepare の後に証跡保存と終端処理を同じtransactionで実行してcommitする（81a55d6 の runner_remote_cancel_post_revert.rs:117-170）。prepare 内でINSERTが実行されても、後続失敗時にPENDING行がコミットされたとは限らない。既存の cancel-revert-http.tsv は確認前後の状態を記録しているが、対象の候補値そのものは記録していない。

## Follow-up

- 旧通常入口の実際の候補値を確定するため、26d9455 の src/control-server/persistence/integrated-cancel-revert-readiness.ts と、その呼出元である cancel-review-repository.ts の該当箇所を読取範囲に追加する。
- 専用テストDBで両版を比較する場合、同一の有効な project/task/execution、active snapshot、integrated target binding、confirmed source evidence、成功したCREATE_REVERT_REQUEST handoff/resultを用意し、初回保存後と既存PENDING再送後の binding_id、revert_request_id、operation_id、pull_request_number、source_evidence_id、対象属性、status/versionおよび終端証跡ID・digestを観測する。追加ケースとして既存行の request ID、PR番号、binding ID を一つずつ変え、各版の応答とコミットされた行を比較する。READY再送21組は対象外とする。
