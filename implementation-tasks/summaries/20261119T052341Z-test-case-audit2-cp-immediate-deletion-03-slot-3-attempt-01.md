# test-case-audit2-cp-immediate-deletion-03 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-03
- Worker: slot-3
- Attempt: c8ab0187-324e-428d-bd9f-b6f0c892ec14
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:23:41.848Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定29宣言を静的に照合した。削除可22件、残す7件。旧台帳の移設条件は現状の判定根拠として扱わず、実際の呼出元と既存の観測を確認した。ファイル変更、テスト実行、DB・実機操作、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは指定コミットと一致し、作業ツリーはクリーン。
- CASE|tests/integration/awop-04-10-d1-finalizer-idempotent-reconcile.test.ts|245,261,288,321,352,369,390,407,423|削除可|各宣言は同一Resultの重複・競合、保存例外、receipt照合、sequence、digest、Operation・Snapshot・Branch不一致を旧reconcilerとメモリrepositoryで観測する。createFinalizerPushPrResultReconcilerに本番呼出元はなく、保存競合やgetter順の回帰は現行処理を壊さない。現行受付の追加試験をこれらの削除条件にする必要はない。|src/control-server/workflow/finalizer/finalizer-push-pr-result-reconcile.ts:775; tests/integration/awop-04-10-d1-finalizer-idempotent-reconcile.test.ts:141; src/control-server/runner-transport/finalizer-command-queue-transport.ts:151: 静的照合
- CASE|tests/integration/awop-04-10-d1-finalizer-idempotent-reconcile.test.ts|274,448,514,528,546,574|削除可|複合失敗優先順位、SHA・PR識別子、通知喪失、認証失敗、URLおよびDraft成功時の旧reconcile出力を直接検査するが、これらのPush/Draft reconcile関数にsrc内の本番呼出元はない。現行の故障を検出する観測としての移設は不要。514の近接代替には対象外のfinalizer-restart-snapshot-faults.test.ts:929,996もある。|src/control-server/workflow/finalizer/finalizer-push-pr-result-reconcile.ts:622; src/control-server/runner-transport/finalizer-runner-transport.ts:269; tests/integration/awop-04-12/finalizer-restart-snapshot-faults.test.ts:929: 静的照合
- CASE|tests/integration/awop-04-10-d1-finalizer-idempotent-reconcile.test.ts|504|削除可|異なるOperationをNEWと分類する単独関数は本番から呼ばれず、テスト内の分類結果は現行queueの挙動に影響しない。|tests/integration/awop-04-10-d1-finalizer-idempotent-reconcile.test.ts:504; src/control-server/workflow/finalizer/finalizer-push-pr-result-reconcile.ts:735; src/control-server/runner-transport/finalizer-command-queue-transport.ts:151: 静的照合
- CASE|tests/integration/awop-04-10-d1-finalizer-idempotent-reconcile.test.ts|589|削除可|旧reconcilerのメモリ保存projectionを介した連結は本番受付を通らない。現行Compositionの固定代替はCommit・Push・Draft PRの実行順と各前段SHAの引継ぎを通常実行で確認する。|tests/integration/awop-04-10-d1-finalizer-idempotent-reconcile.test.ts:592; tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts:1587; tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts:1654; src/control-server/workflow/finalizer/finalizer-settings-execution.ts:310: 静的照合
- CASE|tests/integration/awop-04-11-d3-done-negative-integration.test.ts|374|残す|PR番号を持つ統合証拠が確認済みでもFinalizer未完了ならDONE対象にしない。252はCommit候補で同じ条件を検査するが、PR候補の入力と選択番号を通す観測はない。PR分岐の回帰で誤完了し得る。|tests/integration/awop-04-11-d3-done-negative-integration.test.ts:252; tests/integration/awop-04-11-d3-done-negative-integration.test.ts:374; src/control-server/workflow/integration-confirmation-contract.ts:795; src/control-server/workflow/integration-confirmation-contract.ts:1164: 静的照合
- CASE|tests/integration/awop-04-12/done-condition-fault-evidence.test.ts|331|残す|各未充足条件でDONEを拒否し、統合候補・証拠なしの場合はWAITINGのTask状態も確認する。D3の252は各条件を、407は証拠なしのWAITINGとdoneEligibleを確認するが、同じ入力でTask状態までの同等観測は確認できない。合成Evidence配列の自己検査自体は製品Evidence保存の証拠ではない。|tests/integration/awop-04-12/done-condition-fault-evidence.test.ts:331; tests/integration/awop-04-11-d3-done-negative-integration.test.ts:252; tests/integration/awop-04-11-d3-done-negative-integration.test.ts:425: 静的照合
- CASE|tests/integration/awop-04-12/done-condition-fault-evidence.test.ts|395|削除可|旧Evidence workflowはTask・Snapshot不一致、保存、危険なsummary、世代・Execution失効をDBで検査するが、そのworkflowと専用repositoryの生成元は本番に接続されていない。現在の実行入口への新規試験を旧経路の削除条件にしない。|tests/integration/awop-04-12/done-condition-fault-evidence.test.ts:427; tests/integration/awop-04-12/done-condition-fault-evidence.test.ts:482; src/control-server/workflow/integration-confirmation-evidence-workflow.ts:217; src/control-server/persistence/workflow-evidence-repository.ts:387: 静的照合
- CASE|tests/integration/awop-04-12/finalizer-restart-snapshot-faults.test.ts|748|削除可|メモリoutboxのrecoverableとcompleteはテスト内実装。通知喪失後にCommitを再実行せずinspectionで復旧する通常実行の観測は、同一ファイルの対象外929が維持する。DB再読込783はopt-inのため通常実行の代替として単独では数えない。|tests/integration/awop-04-12/finalizer-restart-snapshot-faults.test.ts:748; tests/integration/awop-04-12/finalizer-restart-snapshot-faults.test.ts:783; tests/integration/awop-04-12/finalizer-restart-snapshot-faults.test.ts:929; .github/workflows/ci.yml:33: 静的照合
- CASE|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts|562|削除可|Runner実行回数とpayload競合はテスト専用Mock Runner自身の振る舞いで、旧replayとreadForReplayに本番呼出元はない。実repositoryの同一Result再送後に一件だけ保存される観測は、同じDB gateの現行Task transportテストに残る。|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:569; tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:617; tests/integration/awop-05-11-c1-task-transport.test.ts:601; tests/integration/awop-05-11-c1-task-transport.test.ts:707; tests/integration/awop-05-11-c1-task-transport.test.ts:759; src/control-server/runner-transport/task-transport.ts:2919: 静的照合
- CASE|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts|640|削除可|古いExecution・Task Version・Restore Generationを旧readForReplayの返す適用判定として検査している。同メソッドにsrc内の呼出元はなく、その返却値は現行の状態更新を制御しない。|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:660; tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:683; tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:703; src/control-server/persistence/command-outbox/command-result-repository.ts:419; src/control-server/workflow/task-workflow-production-continuation.ts:623: 静的照合
- CASE|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts|716|残す|Mockによる順序検査は製品入口の観測ではないが、実DBに同じExecution Eventを二度挿入して拒否と一件保持を検査する。イベント一意制約の欠落で重複保存が生じる故障を拾い、この宣言と同じ重複入力・DB観測の固定代替は確認できていない。|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:729; tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:753; tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:765; .github/actions/run-workflow-database-gates/action.yml:73: 静的照合
- CASE|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts|801|削除可|Executionはテスト自身が挿入しており、実際の再試行停止を観測しない。旧timeout policyには本番生成元がなく、同じ期限とretry上限の判定は通常実行のunit testでも検査する。|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:801; tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:841; tests/unit/awop-04-02-D1-timeout-retry-policy.test.ts:13; tests/unit/awop-04-02-D1-timeout-retry-policy.test.ts:85; src/control-server/workflow/timeout-retry-policy.ts:231: 静的照合
- CASE|tests/integration/awop-04-13-continuity-validation.test.ts|121|残す|Finalizer ClaimにTask transportの版を渡すと拒否し、正しい版のEMPTY応答を公開parserで受理する。版の取り違えはRunnerの受信を妨げる。continuityの実transportは正しい版のCLAIMEDを扱うが、異なる版の拒否とEMPTYを同じ通常入口で確認しない。|tests/integration/awop-04-13-continuity-validation.test.ts:121; tests/integration/awop-04-13-continuity-validation.test.ts:924; src/control-server/runner-transport/finalizer-command-queue-transport.ts:78; src/app/api/runner/v1/finalizer/claim/route.ts:37: 静的照合
- CASE|tests/integration/awop-04-13-continuity-validation.test.ts|200|残す|二つのGit fixtureのcanonical originが異なり、それぞれ実Git configに一致することを通常実行で確認する。seedの378はDB上の識別子とbindingを確認するが、Git configとの一致を検査せず、DB opt-inでもある。不一致はWorktree検証のfixtureを誤らせる。|tests/integration/awop-04-13-continuity-validation.test.ts:200; tests/integration/awop-04-13-continuity-validation.test.ts:378; tests/fixtures/task-workflow-continuity.ts:73; tests/fixtures/task-workflow-continuity.ts:94: 静的照合
- CASE|tests/integration/awop-04-13-continuity-validation.test.ts|213|残す|Evidenceを欠くImpactの公開proposal parse拒否と、承認済みEvidence・READ Impactの形を通常実行で確認する。欠落Evidenceを受理すれば根拠のないImpactが渡り得る。近接128は正常なplannedImpactの保持を確認するが、この異常入力は確認しない。fixture自身の承認済みEvidence検査と製品parserの検査は区別する。|tests/integration/awop-04-13-continuity-validation.test.ts:128; tests/integration/awop-04-13-continuity-validation.test.ts:213; tests/integration/awop-04-13-continuity-validation.test.ts:240; tests/fixtures/task-workflow-provider.ts:56: 静的照合
- CASE|tests/integration/awop-05-10-r7-signed-onboarding.test.ts|557|残す|署名・公証済みAppによるproduction pairing route、登録とOwner Session接続を実際に通す受入で、削除するとその実機観測が失われる。現行fixtureはApp 0.1.7に固定されopt-inのため、現行Runner版や通常CIでの成功を証明するものではない。|tests/integration/awop-05-10-r7-signed-onboarding.test.ts:129; tests/integration/awop-05-10-r7-signed-onboarding.test.ts:322; tests/integration/awop-05-10-r7-signed-onboarding.test.ts:557; tests/integration/awop-05-10-r7-signed-onboarding.test.ts:610; .github/workflows/ci.yml:33: 静的照合

## Findings

- 報告（未検証）: 通常CIはRUN_DATABASE_INTEGRATION=0で実行される。一方、AWOP-04-12の3ファイルはworkflow DB gateにも指定されているため、DB gate上の代替を通常実行の代替と混同しない。
- 報告（未検証）: 旧Finalizer Push/Draft reconciler、旧Evidence workflow、readForReplayについては、対象宣言が実際に呼ぶ関数とsrc内の生成・呼出箇所を照合した。現行経路の保証不足を、未接続の旧テストを残す理由にはしていない。

## Follow-up

- なし
