# review-verification-snapshot-identity-consumers-dec03u 実行Summary

- Task: review-verification-snapshot-identity-consumers-dec03u
- Worker: slot-1
- Attempt: 54743aed-235e-47ce-b64c-3573e4d6c161
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T07:07:16.080Z

## 実行結果

固定版 26d9455 と 81a55d6 を読み取り専用で照合した。execution.version は検証対象を表す値として snapshot.execution_version に保存され、通常の Finalizer 復旧時に現行 Execution の version と再比較される。Browser 読取や共通 fence では比較条件が異なる。

## 変更Path

- なし

## 検証

- git rev-parse、git show、git grep、指定資料の検索: 両固定コミットの存在と該当ソースを確認。実装・テスト実行は行っていない。

## Findings

- 報告（未検証）: 【旧契約】26d9455 の src/control-server/workflow/verification-snapshot/verification-snapshot-contract.ts:26-40,59-82 では、Execution 側の projectId、taskId、executionId、attemptNumber、version の5成分と、Contract 側の projectId、contractVersionId、versionNumber、contentDigest の4成分をそれぞれ完全一致で比較する。両 projectId は Snapshot の projectId と一致する必要がある（同:351-355）。対象 unit test の tests/unit/awop-04-08-d0-snapshot-identity-contract.test.ts:58-82 は各成分を個別に変更して不一致となることを確認している。
- 報告（未検証）: 【通常入口での生成】81a55d6 の crates/awop-control-plane/src/receipt_workflow_start.rs:181-182,206-218 は、開始 receipt の Project、Task、Execution、attempt と、取得した承認済み契約の番号・digest を IMPLEMENT command に組み立て、初期 execution.version を 0 とする。再計画からの再発行では runner_workflow_replan_implementation.rs:113-120 が現行 DB の execution_version を入力に設定する。
- 報告（未検証）: 【受渡しと検証時点】runner_workflow_implementation.rs:31-45,136-142 は実装結果の Execution 5成分と契約4成分を発行 command と照合し、同:256-275 は実装結果の Execution と発行 command の契約を VALIDATE 入力へ渡す。runner_workflow_validation.rs:130-140,170-176 は返却値を command と照合し、その command 値で検証結果を正規化する。同:265-306 は保存済み実装結果と検証結果の9成分を照合して Evaluation 入力を作る。runner_workflow_evaluation.rs:88-98,143-145 は発行済み Evaluation 入力と返却入力を照合し、発行済み入力を結果に保持する。
- 報告（未検証）: 【保存】runner_workflow_explore_continuation.rs:307-320 は Validation と Evaluation の受理時、それぞれの attemptNumber と version を、その時点の現行 executions 行と比較する。同:367-370 は成功した Evaluation から Snapshot を有効化する。runner_workflow_verified_snapshot.rs:250-277 は実行 Project・Task・Execution を認証済み target から、attempt・version を Evaluation 入力 execution から、契約 ID・版・digest を Evaluation 入力 taskContractVersion から保存する。契約 Project は独立した列ではなく同じ snapshot.project_id で表される。したがって保存 version は検証・Evaluation 入力に束縛され、受理時の現行 Execution と一致した値であり、Snapshot 自身の version や Task の version ではない。
- 報告（未検証）: 【通常の再読込と再照合】runner_workflow_finalizer_recovery.rs:291-323 は pending evidence から ACTIVE Snapshot と現行 Execution を結び、Project、Task、Execution、attempt に加え x.version=s.execution_version を明示的に要求する。一致しなければ行が得られず同:366-367 で復旧対象なしとなる。契約 ID は同:311-322 で照合し、verification_fence.rs:14-16 は契約 Project・ID・版・digest を現行 contract_versions と照合する。共通 fence 自体は同:6-9 で Execution の ID と attempt を比較するが version は比較しない。復旧処理は同:488-497 でこの fence も呼ぶ。
- 報告（未検証）: 【出力の構築と単独 API】runner_workflow_finalizer_queue.rs:104-125 は受理済み Evaluation 入力の attempt・version と契約版・digest、target の Project・Task・Execution を用いて Finalizer の identity を構築する。単独の runner_finalizer_automatic.rs:365-385 は保存行から9成分を復元し、同:267-273,403-411 は各 stage の送信 identity 全体と比較する。さらに同:289-304 は復元した reference.version を現在の executions.version と比較し、automatic 有効時は同:315-320 から通常の pending 復旧にも接続する。
- 報告（未検証）: 【Browser 経路】browser_finalizer_start.rs:138-167 は保存行から identity を再構成し、現行 Execution の ID・attempt と現行契約の ID・版・digest を照合するが、この JOIN は execution.version を照合しない。browser_finalizer_read.rs:109-127,205-222,297-298 は保存 execution_version の非負性を検査する一方、表示可否の Snapshot 一致判定では Execution ID・attempt を比較する。よって『保存後は表示だけ』とも『すべての読取で現行 version を比較』とも言えない。
- 報告（未検証）: 【旧保存実装の注意】26d9455 の src/control-server/persistence/verification-snapshot-repository.ts:498-500,508-534 は保存行から identity を復元し、Validation／Evaluator の参照にその identity を再利用する。これは再読込時に独立した両結果の9成分を再取得して比較する処理ではない。旧 binding の生成時には verification-snapshot-binding-contract.ts:869-899 が双方の結果と identity の9成分を比較し、旧 finalizer-automatic-trigger.ts:205-216 は stage identity と受理済み identity を比較する。

## Follow-up

- なし
