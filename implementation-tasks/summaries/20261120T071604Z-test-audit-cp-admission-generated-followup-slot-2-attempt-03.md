# test-audit-cp-admission-generated-followup 実行Summary

- Task: test-audit-cp-admission-generated-followup
- Worker: slot-2
- Attempt: 5f8b9998-2167-4fea-8fbc-3a25959ffee4
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T07:16:04.358Z

## 実行結果

21件を独立に静的評価した。共通の汎用拒否・事後DB検査は、対象分岐到達や各ケースでのロールバックを一般には証明しない。missing-file-impactのみ診断値で対象判定への到達を観測する。CI選択と内在価値を分離し、削除可能性は推定しない。指定baselineとの実際のHEAD一致は読み取り可能なgitコマンドがなく未検証。

## 変更Path

- なし

## 検証

- 静的なファイル閲覧・検索のみ: 完了。テスト、外部接続、変更は実施していない。指定commitと現checkoutの一致は検証できていない。

## Findings

- 報告（未検証）: 共通観測: tests/integration/awop-04-13-initial-plan-admission.test.ts:456-514 の21件は独立fixtureを用い、509行の assert.rejects はエラー種別・code・到達地点を検証しない。assertNoProducerEffects（同:411-420）は拒否後の実DBでPlan、Task、TaskRepository、TaskImpact、Queue、ConflictDecision、Task付きEvidenceが0と検査するが、事前にそれらが書き込まれたことは一般に証明しない。TaskGroup、依存など全テーブルの不在も検査していない。独立した正常例（同:422-454）は同fixtureの健全性を支えるが、個別ケースの到達を保証しない。以下、Dはこの観測上の弱点、Uは同境界での独自性・代替の結論保留を意味する。各名前の完全な形式は `real producer rejects <名前> and rolls back the whole saved graph`。
- 報告（未検証）: relation — U; D: MapEdge全削除（テスト:461）。本来は確認済み関連の欠落を拒否するが、汎用拒否とゼロ件だけでは証明できず、先行エラーでマスク可能。対象条件は src/control-server/persistence/task-plan-workflow-impact.ts:115-161。
- 報告（未検証）: old-graph — U; D: graph VersionをSUPERSEDEDにする（テスト:462）。古いCode Graphを拒否する意図だが、事前の認可・保存等の失敗で通る。Impact側で必要なCURRENT baseline一覧を検査するため、graph固有の後段検査到達も不明（task-plan-workflow-impact.ts:65-73,128-133）。
- 報告（未検証）: old-impact — U; D: Impact VersionをSUPERSEDEDにする（テスト:463）。stale Impactの拒否が意図だが、先行エラーと区別できない（task-plan-workflow-impact.ts:48-56）。
- 報告（未検証）: old-root — U; D: Map Root versionを2に変更（テスト:466）。RootとVersionの不一致拒否を狙うが、先行エラーで通る（task-plan-workflow-impact.ts:65-72）。
- 報告（未検証）: old-commit — U; D: 現在Repository commitを変更（テスト:467）。baseline commitの鮮度を狙うが、対象比較以前の失敗でも通り得る（task-plan-workflow-impact.ts:55-57）。
- 報告（未検証）: unconfirmed — U; D: EdgeをPROPOSEDに変更（テスト:468-471）。未確認関連の拒否が意図だが、先行失敗と区別しない（task-plan-workflow-impact.ts:139-161）。
- 報告（未検証）: wrong-repository — U; D: 同Projectの別Repositoryを作りGraph Versionの所属を変更（テスト:472-478）。所属不一致を狙うが、baseline一覧不成立など別の前段で拒否可能で、特定の所属検査を立証しない（task-plan-workflow-impact.ts:67-72,128-132）。
- 報告（未検証）: old-node — U; D: GraphのVersionNodeをRETIREDに変更（テスト:464-465）。関連先の現行性を狙うが、先行失敗を排除しない（task-plan-workflow-impact.ts:139-151）。
- 報告（未検証）: wrong-requester — U; D: workflowSource requesterを別人に変更（テスト:479）。承認者との結合を狙うが、source到達前のエラーでも通る（task-plan-workflow-admission.ts:122-128）。
- 報告（未検証）: wrong-project — U; D: proposalのprojectIdを変更（テスト:480）。Project境界を狙うが、parseや保存など他の早期エラーでも通る（task-plan-workflow-admission.ts:122-128）。
- 報告（未検証）: generation — U; D: workflowSource restoreGenerationを増加（テスト:481）。世代fenceを狙うが、SOURCE、REQUEST、MEMBERSHIPその他の先行失敗でも通る（task-plan-workflow-admission.ts:122-151）。
- 報告（未検証）: old-contract — U; D: proposalのcontractVersionNumberを1に変更（テスト:482）。承認Versionの鮮度を狙うが、別の早期エラーを排除しない（task-plan-workflow-admission.ts:129-132）。
- 報告（未検証）: old-request — U; D: proposalのrequestVersionを3に変更（テスト:483）。Request Versionの鮮度を狙うが、REQUEST到達前の失敗で通る（task-plan-workflow-admission.ts:135-141）。
- 報告（未検証）: viewer — U; D: additional REQUEST_CREATORを追加し基本roleをVIEWERに変更（テスト:484-487）。現在の権限判定を狙うが、MEMBERSHIP到達は未証明。実装は基本roleのREQUEST_CREATEとTASK_PLAN_REVIEWを検査する（task-plan-workflow-admission.ts:142-149）。
- 報告（未検証）: approval — U; D: ApprovalをREJECTEDに変更（テスト:488）。失効承認拒否を狙うが、期待codeを照合せず別の失敗で通る。同ファイル:316-318は既存Planのreplay上でAPPROVAL_REQUIREDを特定するものの、初回create・実producerの同一ケースではない。
- 報告（未検証）: missing-impact — U; D: 2番目のTaskのplannedImpactを空配列にする（テスト:489）。最初のTaskのImpact保存後に2番目で拒否することを狙えるが、その地点への到達を観測しない（task-plan-workflow-admission.ts:156-165、task-plan-workflow-impact.ts:32-37）。
- 報告（未検証）: missing-file-impact — A; D（部分的）: 両TaskのFILE Impactのみ除去（テスト:490-492）。同:510-512はPEER_PHYSICAL/NEEDS_REVIEW/unknown=trueを明示検査し、他の20件と異なり対象判定への到達を観測する。現行実装ではその前に両TaskのImpactとEvidenceがDBへ書かれるため（task-plan-workflow-admission.ts:156-165,197-208）、事後ゼロ件検査はこれらのロールバックに実質的な感度を持つ。ただし汎用rejectは診断後の別エラーを許し、実際にその判断が拒否理由だったことを単独では証明しない。unit test :471-499はConflict計算を検査するが、実DB producer transactionを代替しない。
- 報告（未検証）: policy — U; D: admission設定をundefinedにする（テスト:497-501）。設定欠落のfail-closedを狙うが、POLICYに達しなくても成功する（task-plan-workflow-admission.ts:150-155）。unit :310-321はADMISSION_POLICY_INCOMPLETE codeを検査するがモックtransactionである。
- 報告（未検証）: capacity — U; D: RUNNABLE_QUEUEのProject上限を1に変更（テスト:497-498）。2件目enqueueのcapacity超過と先行書き込みの取消しを狙うが、QUEUE到達・1件目書込み・上限理由を観測せず、別の先行エラーでも通る。unit :324-328は模擬countとcodeを検査するが実DBトランザクションではない。
- 報告（未検証）: conflict — U; D: 2番目のTask scopeとplannedImpactを1番目に重ねる（テスト:493-496）。兄弟間競合を狙うが対象判定到達は未確認。unit :386-398はPEER_PHYSICALのCONFLICT診断とcodeを検査するが模擬DBである。
- 報告（未検証）: partial-write — U; D: 実producer完了後、transaction内queue count=2をassertし、意図的にthrow（テスト:502-507）。しかしそのassert自体の失敗も509行の汎用assert.rejectsに吸収され、producerの早期失敗でも成功する。事後ゼロ件だけでは実producerの書込み後rollbackを証明しない。診断や到達フラグを拒否後に検査し、注入エラーの識別を併用することを提案する。
- 報告（未検証）: 比較: tests/unit/awop-04-13-initial-plan-admission.test.ts:265-290はrequester/project/contract version等を特定codeで検査し、同:425-437はrelation・version・repository・commit・status等を模擬するが、前者はtransactionをProxy化し後者は模擬DBであり、実DBの入力境界・事後永続状態・同一障害の全てを代替しない。同integration:160-318のcallback注入はtransaction内Task件数を読み、事後ゼロを確認する別の実DBテストだが、そのcallback内部assertも汎用rejectに吸収され得て、実producer書込み後のrollbackは示さない。:422-454は正常producer・replayを扱うが、21の変異それぞれの拒否を代替しない。B/E/Fを確定するための同境界比較および互換性・migration・動的参照調査は完了していないため、いずれも断定しない。
- 報告（未検証）: 正式要件: specの requirements/03-request-contract.md:185-197 はRequester承認、immutable Contract Version、初期Plan生成におけるServer側検証・Task作成を要求。requirements/07-conflict-and-gates.md:98,170-186 はQueue前のPlanned Impact・Conflict再検証と容量超過時の部分状態を残さないtransactionを要求。specの implementation-tasks/04-workflow/tickets/AWOP-04-13-production-workflow-continuity.md:42-53 はC4を初期PlanのImpact・Conflict・Queue接続として列挙する。
- 報告（未検証）: CI選択: .github/workflows/ci.yml:33-39の通常checkはRUN_DATABASE_INTEGRATION=0であり、対象testの:18,456-458によって21件はskipされる。PR専用critical gate（ci.yml:41-105）にも対象ファイルはない。workflow_dispatchのfoundation/workflow/product登録（ci.yml:158-199、.github/actions/run-foundation-database-gates/action.yml、run-workflow-database-gates/action.yml、run-product-database-gates/action.yml）とintake指定（ci.yml:143-151）にもない。通常runnerは登録済みDB gateだけ除外する仕組み（scripts/quality/database-gate-test-paths.ts:4-9,109-123、run-compiled-tests.ts:98-122）だが、対象が発見されてもRUN_DATABASE_INTEGRATION=0ならskipである。CI実行履歴や実行成功は確認していない。

## Follow-up

- 各汎用拒否ケースで期待codeと、対象の判定地点・理由を拒否後に照合する。partial-writeは実producer完了および注入失敗の識別をassert.rejectsの外でも検査する。capacityとmissing-impact等の後段失敗は事前書込み到達を独立に観測する。
- Uの内在価値について、同一入力・実DB境界・永続観測・故障感度を満たす代替を個別比較する。削除候補とする前に公開契約互換性、migrationと動的参照も確認する。
- baseline commitと実際のcheckout一致、および必要に応じたCI履歴は、許可された手段で別途確認する。
