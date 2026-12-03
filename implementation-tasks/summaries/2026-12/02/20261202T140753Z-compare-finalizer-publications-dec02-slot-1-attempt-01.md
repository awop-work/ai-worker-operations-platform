# compare-finalizer-publications-dec02 実行Summary

- Task: compare-finalizer-publications-dec02
- Worker: slot-1
- Attempt: 467f4f27-5391-4dd8-b3e0-18c883cba30f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T14:07:53.369Z

## 実行結果

保存済み比較結果と対象11ソースの公開関数、Rust側の主要入口を確認した。初回発行、再送、段階ごとの設定変更、結果配送について既存の観測値を整理できたが、全exportの独立した責務と保存効果の照合は完了していない。製品の同等性も、旧単独ライブラリの全入力との同等性も確定できない。

## 変更Path

- なし

## 検証

- read-only: finalizer-active-execution-read.ts と Rust の Finalizer 読取・キュー経路を照合: 旧 createFinalizerActiveExecutionReadPort（src/control-server/workflow/finalizer/finalizer-active-execution-read.ts:981）。Rust の候補経路は browser_finalizer_read.rs:198 read_view と runner_finalizer_queue.rs:239 execution_current。保存済み finalizer-handover.md では、期限切れ命令を別セッションで再取得する条件で旧 CLAIMED、Rust EMPTY。公開関数が返す全拒否理由と入力組合せの対応は未確認。
- read-only: finalizer-automatic-continuation.ts と保存済み継続経路を照合: 旧 parseFinalizerAutomaticContinuation（同名ファイル:262）。Rust の候補は runner_workflow_finalizer_queue.rs:104 continuation、:202 prepared_continuation、runner_workflow_finalizer_recovery.rs:121 resume_saved_continuation。旧パーサー単独の受理・拒否条件と保存済み継続データの全フィールドについて対応は未確認。
- read-only: finalizer-automatic-trigger.ts と保存済み初回・再送比較を照合: 旧 createFinalizerAutomaticTrigger:265、createFinalizerAcceptedVerificationAutomaticCaller:315、createFinalizerAutomaticContinuationResumer:334。Rust の入口は runner_finalizer_automatic.rs:191 handle、runner_workflow_finalizer_recovery.rs:247 start_accepted_finalizer、:121 resume_saved_continuation。finalizer-start-roundtrip.tsv の有効Snapshot・操作ID省略では再送後の命令数が旧2、Rust1。固定操作IDでは再送が旧409、Rust200で命令は双方1件。検証受入れ直後の自動開始条件と継続先の全分岐は未確認。
- read-only: finalizer-browser-contract.ts と Browser 入口・既存試験を照合: 旧 parseFinalizerBrowserVersion:196、parseFinalizerBrowserOperation:201、validateFinalizerBrowserView:249、firstIncompleteFinalizerBrowserOperation:301、decideFinalizerBrowserStart:325、normalizeFinalizerBrowserState:350。Rust の候補は browser_finalizer_start.rs:74 requested、:87 precondition、browser_finalizer_read.rs:198 read_view、:381 step。Rust の :451 start_requires_the_current_version_and_first_pending_stage と旧 tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts:240,276 が順序と版を対象とする。保存済み http.tsv のCSRFなしPOSTは双方403。全表示値・不正入力の同等性は未確認。
- read-only: finalizer-commit-command-contract.ts と命令発行・digestを照合: 旧 createFinalizerCommitCommand:414、validateFinalizerCommitCommand:480、computeFinalizerCommitCommandPayloadDigest:498。Rust の候補は runner_finalizer_automatic.rs:437 validate_commit_input、:464 validate_commit_worktree、runner_finalizer_queue.rs:153 command_digest。finalizer-start-roundtrip.tsv では有効Snapshot・自動Commit ONの初回発行で双方COMMITを1件保存。単独の検証関数・digestの全入力対応は未確認。
- read-only: finalizer-commit-result-reconcile.ts と配送経路を照合: 旧 validateFinalizerCommitResult:331、createFinalizerCommitResultProjection:421、reconcileFinalizerCommitResult:461、requestFinalizerCommitReconciliation:509、classifyFinalizerCommitCommandDuplicate:523、createFinalizerCommitResultReconciler:641。Rust の候補は runner_finalizer_queue.rs:157 result_digest、:366 deliver、:479 delivery_once。finalizer-and-restore-tests.md は同一結果の並行配送を一度だけ保存し再送できたRust DB試験を記録する。旧の各失敗分類・再照合要求とRustの保存値の個別対応は未確認。
- read-only: finalizer-production-composition.ts と自動段階の保存済み比較を照合: 旧 createFinalizerProductionComposition:620。Rust の候補は runner_workflow_finalizer_queue.rs:432 advance と runner_workflow_finalizer_recovery.rs:86 recover。finalizer-settings-by-stage.tsv では設定固定の8通りは同じ段階で停止。先行段階完了直後に後段設定を変えた6条件では、同一呼出し中に処理する段階が異なり、待機後の再呼出しでは一致した。実際のGit送信や複数トランザクション間での設定変更時刻はこの比較では測定されていない。
- read-only: finalizer-push-pr-result-reconcile.ts と結果配送経路を照合: 旧 validateFinalizerPushResult:407、validateFinalizerDraftPrResult:435、両 reconcile:622,633、両 projection:628,639、両 reconciliation request:644,648、digest:659,664,669、重複判定:735,740、reconciler:775。Rust の候補は runner_finalizer_queue.rs:153,157,366,479。保存済み finalizer-and-restore-tests.md には手動3段階と自動後続配送のRust DB試験成功があるが、Push・Draft PRそれぞれの不正結果、未知結果、重複分類の旧新保存値は未確認。
- read-only: finalizer-push-pr-sequencing-contract.ts と段階順序を照合: 旧 validateFinalizerPushCommand:609、createFinalizerPushCommand:715、createFinalizerDraftPrCommand:742、validateFinalizerDraftPrCommand:772。Rust の候補は browser_finalizer_start.rs:212 predecessor、runner_workflow_finalizer_queue.rs:317 stage、:432 advance。保存済み finalizer-and-restore-tests.md のRust DB試験は自動化OFFでも手動COMMIT・PUSH・DRAFT_PRの3段階を受け付けた。先行結果の不一致や不正命令の全分岐の対応は未確認。
- read-only: finalizer-safety-audit.ts と保存済み監査観測を照合: 旧 evaluateFinalizerGitOperation:280、createFinalizerGitOperationAuditInput:424、createFinalizerSafetyAuditBoundary:594。finalizer-start-roundtrip.tsv の7条件では初回・再送時の監査件数は双方0。Rust DB試験 runner_finalizer_automatic_test.rs:94 は拒否された自動後続処理で命令・監査・タスクを変更しない条件を対象とする。force push・mergeの拒否、成功・失敗時の監査内容と保存のRust側対応は未確認。
- read-only: finalizer-settings-execution.ts と設定読取・段階別比較を照合: 旧 createFinalizerSettingsExecutionBoundary:357。Rust の自動開始は runner_finalizer_automatic.rs:224 apply、継続は runner_workflow_finalizer_recovery.rs:121 と runner_workflow_finalizer_queue.rs:432。finalizer-and-restore-tests.md の保存済み比較では通常DB由来の設定について旧55入力を調査し、固定設定8通りで停止段階が一致した。設定変更を同一継続呼出し中に観測する位置には、production-composition欄に記した差がある。旧の差替え可能な設定port単独の全挙動がRust製品に存在するとは確認していない。

## Findings

- なし

## Follow-up

- 全exportについて、旧関数から通常の製品呼出しをDB mutationまで追い、Rustの対応関数と既存試験の具体的な入出力・保存値を個別に照合する必要がある。特に結果の失敗分類、監査の保存内容、継続データの不正入力が残る。
- 固定版 26d9455 / 81a55d6 の実測として示した値は保存済み比較資料に基づく。この調査ではGit操作とテスト再実行を行っておらず、現在読み取ったソースが各固定版と一致することも独立には確認していない。
- findingsを空にしたのは新規の挙動差を確定していないため。初回再送、段階間の設定変更、期限切れ割当の差は既存資料の観測として記載した。
