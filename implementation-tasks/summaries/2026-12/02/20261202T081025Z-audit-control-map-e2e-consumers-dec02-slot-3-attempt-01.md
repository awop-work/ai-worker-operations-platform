# audit-control-map-e2e-consumers-dec02 実行Summary

- Task: audit-control-map-e2e-consumers-dec02
- Worker: slot-3
- Attempt: a89fedb7-b7d6-4ad9-8fed-06b654d3f306
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T08:10:25.556Z

## 実行結果

旧26d9455のMap結合試験と既存の配布81a55d6比較資料を照合し、9ソースを以下に対応付けた。旧試験の成功は配布版の合格とは扱っていない。各ソースの全製品呼出元、配布版の同一条件での副作用・失敗時ロールバックの照合は完了していないため、受入条件全体は部分達成。新規テスト、環境変更、外部接続は行っていない。

## 変更Path

- なし

## 検証

- 既存記録と旧固定版テストの読取り: 旧 tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:270 はDB利用を明示的に有効にした場合の1試験。legacy-suite-results.tsv:105 に旧試験1件の成功記録がある。旧版の直接サービス呼出しを含み、配布版の同一経路実行の証拠ではない。
- change-set-draft-ingress.ts: 旧製品経路は task-workflow-production-continuation.ts → task-impact-workflow-prisma.ts → ingress。旧結合試験:293–315は認可と影響コンテキストを代用し、保存草案の基準版とPROPOSEDを検査。配布側の対応候補は crates/awop-control-plane/src/runner_workflow_impact_review.rs:190。source-behavior-index.tsv:196 は同じDB表への作成操作を確認するが、認可・保存の全副作用の同値性は未確認。
- change-set-draft.ts: 旧結合試験:285–315,452–458は初回・増分結果から草案を作り、保存結果と後続適用を検査。旧製品の呼出経路の一例は baseline-draft-lifecycle.ts → baseline-map-draft.ts。配布側候補は baseline_draft_content.rs:301 と runner_workflow_explore_continuation.rs:125。map-domain-comparisons.md の既存比較では4欄のパス168条件が一致したが、草案生成全体の同値性は示さない。
- map-change-approval.ts: 旧結合試験:498–514,560–734は承認要否、承認後の古い状態・リモート変更による再計算、再計算後のAUTO_APPLYを検査。旧製品からの参照と配布側候補 runner_workflow_scope_gate.rs:74、browser_dashboard_map_approval.rs:549 は source-behavior-index.tsv:215 に記録される。全条件・副作用の同値性は部分照合。
- task-impact.ts: 旧結合試験:361–413はPLANNEDで証跡がないこと、検証後VERIFIEDとなることを検査し、同ファイルのparseとdigestを使う。旧製品ではtask impact workflow関連の処理が利用する。配布側候補は map_incremental_consistency.rs:473。saved-impact-handover.md の既存実測では旧の3段階遷移9組中5組を許可し、失効保存は両版ともVERIFIEDからPLANNEDへ戻す。Rustの通常保存入口で9組すべてを実測した証拠ではない。
- map-change-approval-reader.ts: 旧製品経路の一例は project-dashboard-read-model-reader.ts → map-change-approval-reader.ts。旧結合試験:792–799,897–905,1011–1019は保存済み状態からAUTO_APPLYまたはAPPROVAL_REQUIREDを検査。配布側の読取り候補は browser_dashboard_map_approval.rs:67,82,378–390。source-behavior-index.tsv:355 の9表操作の対応はSQL操作の存在を示すにとどまり、同一状態での全判断や読取り副作用の一致は未確認。
- map-constraints/input.ts: 旧結合試験:323–333は古いMap版の保存失敗を mapConstraintFailureCode でMAP_VERSION_CONFLICTに分類。旧製品のMap永続化入力検査に使用され、配布側候補は baseline_draft_content.rs:153、conflict_physical.rs:133。map-draft-and-git-analysis.md の版照合33条件は両版で一致したが、旧エラー分類全体や公開応答の一致を意味しない。
- map-change-set-impact-scope.ts: 旧製品経路の一例は project-dashboard-read-model-reader.ts → map-change-approval-reader.ts からの利用。旧結合試験:897–905,1011–1019は影響欠落や操作不一致で承認が必要となることを検査するが、このソースを直接呼ぶ試験ではない。配布側候補は baseline_draft_content.rs:114、browser_dashboard_map_approval.rs:223。source-behavior-index.tsv:358 は19項目の表記を確認しており、判断結果の網羅的比較は未確認。
- task-state-repository.ts: 旧製品経路の一例は runner commands claim route → task-transport.ts → task-state-repository.ts。旧結合試験:1260–1282,1306–1362,1373–1519はトランザクション内のDONE条件、失敗時状態、最終DONEとMap更新を検査。配布側候補は task_state_store.rs:33 と map_incremental_application_write.rs:144。旧試験の結果は配布版で同じタスク状態・履歴・証跡が保存されたことを示さない。
- verification-snapshot-content-contract.ts: 旧製品経路の一例は integration-confirmation route → integration-confirmation-contract.ts → content-contract。旧結合試験:86–117,417–445はファイルのdigestとCOMMIT・REMOTEの正規化内容を後続の増分解析に渡す。配布側候補は browser_integration_confirm.rs:53、runner_workflow_verified_snapshot.rs:261。source-behavior-index.tsv:645 の14項目の表記一致はdigest計算や不正入力全体の実測一致ではない。

## Findings

- 報告（未検証）: 既存比較では、最後の完了条件が揃ったMap適用について、旧 map-change-set-apply-repository.ts:1457 はタスクをDONEにする一方、配布版 map_incremental_application_write.rs:144 は基準Map更新の記録までとされる。旧結合試験:1515–1518はDONE、完了日時、baselineMapUpdatedを検査するため、この差は完了処理の対応確認・修正候補となる。ただし通常の配布版後続処理で別途DONEになるかは、この調査では確認できていない。根拠: docs/migrations/rust/2026-11-30-parity/all-findings.md:230。

## Follow-up

- 各ソースの旧製品直接呼出元と配布側の到達経路を固定版原典で完了させ、既存実測を個々の旧アサートに結び付ける。
- Map適用後の配布版の通常後続処理を追跡し、DONE、状態履歴、証跡、監査、失敗時ロールバックがどこまで既存実測で確認されているかを特定する。
