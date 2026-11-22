# test-audit-cp-admission-generated-followup 実行Summary

- Task: test-audit-cp-admission-generated-followup
- Worker: slot-1
- Attempt: a507c450-e6b8-4908-8b6e-f6241a90bd01
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T07:13:34.582Z

## 実行結果

21件すべてを個別に静的調査した。A–Fの定義が契約にないため、分類は全件暫定U。各ケースは拒否後の実DB残存行数を検査する設計だが、missing-file-impact以外は狙いの拒否段階を観測せず、create内の無関係な早期エラーで通過し得る。特にpartial-writeの内部assert失敗も外側のgeneric assert.rejectsが受理するため、書込み後rollbackへの到達証明にならない。テスト・DB接続・外部接続は実施していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象integration、producer、unit、formal ticket、requirements、CI定義: 完了。テスト、実DB接続、外部接続、ファイル変更は未実施。

## Findings

- 報告（未検証）: 共通観測: tests/integration/awop-04-13-initial-plan-admission.test.ts:456-514 はケース別fixture変更後、repository.createの任意の拒否を受け入れ、同ファイル:411-420でTaskPlan、Task、TaskRepository、TaskImpact、TaskQueueEntry、ConflictDecision、Task所有Evidenceのproject内行数0を検査する。これは実DB上の残存効果の検査であり、当該transactionで書込みが発生してrollbackされたことの証明ではない。setup失敗はassert.rejectsの外なのでテストを失敗させるが、create内の解析・認可・保存・DB等の早期失敗は対象guardをマスクし得る。以下のUはA–F定義不在による暫定分類であり、固有価値なしの判断ではない。
- 報告（未検証）: 1. relation — U。入力: 関連edge削除（tests/integration/awop-04-13-initial-plan-admission.test.ts:461）。観測は共通。狙いは根拠associationの欠落拒否、対象候補はsrc/control-server/persistence/task-plan-workflow-impact.ts:139-161。先行create失敗または別の根拠不備でも通過する。
- 報告（未検証）: 2. old-graph — U。入力: graphをSUPERSEDED（tests/integration/awop-04-13-initial-plan-admission.test.ts:462）。観測は共通。graph現行性を狙うが、先行失敗またはBaseline不足でも拒否され得る（src/control-server/persistence/task-plan-workflow-impact.ts:67-72,128-133）。
- 報告（未検証）: 3. old-impact — U。入力: Impact MapをSUPERSEDED（tests/integration/awop-04-13-initial-plan-admission.test.ts:463）。観測は共通。現行Map検査を狙うが、先行失敗やBaseline不足でマスクされ得る（src/control-server/persistence/task-plan-workflow-impact.ts:55-72）。
- 報告（未検証）: 4. old-root — U。入力: Map Root versionを2へ変更（tests/integration/awop-04-13-initial-plan-admission.test.ts:466）。観測は共通。version一致検査を狙うが、先行失敗でマスクされる（src/control-server/persistence/task-plan-workflow-impact.ts:65-66）。
- 報告（未検証）: 5. old-commit — U。入力: repository currentCommitShaを変更（tests/integration/awop-04-13-initial-plan-admission.test.ts:467）。観測は共通。commit整合を狙うが、先行失敗でマスクされる（src/control-server/persistence/task-plan-workflow-impact.ts:55-57）。
- 報告（未検証）: 6. unconfirmed — U。入力: edgeをPROPOSEDに変更（tests/integration/awop-04-13-initial-plan-admission.test.ts:468-471）。観測は共通。confirmed association不足を狙うが、先行失敗や別のproof不備でも通る（src/control-server/persistence/task-plan-workflow-impact.ts:139-161）。
- 報告（未検証）: 7. wrong-repository — U。入力: 別repositoryを作成しgraph所属を変更（tests/integration/awop-04-13-initial-plan-admission.test.ts:472-478）。観測は共通。repository整合を狙うが、先行失敗や現行Baseline不足でも拒否される（src/control-server/persistence/task-plan-workflow-impact.ts:67-72,128-133）。
- 報告（未検証）: 8. old-node — U。入力: graphのversion nodeをRETIRED（tests/integration/awop-04-13-initial-plan-admission.test.ts:464-465）。観測は共通。現行endpoint検査を狙うが、先行失敗や他のproof不備でマスクされる（src/control-server/persistence/task-plan-workflow-impact.ts:147-161）。
- 報告（未検証）: 9. wrong-requester — U。入力: workflowSourceのrequester変更（tests/integration/awop-04-13-initial-plan-admission.test.ts:479）。観測は共通。本人bindingを狙うが、admission前を含む任意のcreate内失敗でも通る（src/control-server/persistence/task-plan-workflow-admission.ts:122-128）。
- 報告（未検証）: 10. wrong-project — U。入力: proposal project変更（tests/integration/awop-04-13-initial-plan-admission.test.ts:480）。観測は共通。project bindingを狙うが、入力解析や保存の先行失敗でも通る（src/control-server/persistence/task-plan-workflow-admission.ts:79-98,122-128）。
- 報告（未検証）: 11. generation — U。入力: restoreGenerationを増加（tests/integration/awop-04-13-initial-plan-admission.test.ts:481）。観測は共通。generation fenceを狙うが、source・request・membership等の先行失敗でマスクされる（src/control-server/persistence/task-plan-workflow-admission.ts:122-151）。
- 報告（未検証）: 12. old-contract — U。入力: proposalのcontractVersionNumberを1に変更（tests/integration/awop-04-13-initial-plan-admission.test.ts:482）。観測は共通。承認versionとの一致を狙うが、先行parserや保存エラーでも通る（src/control-server/persistence/task-plan-workflow-admission.ts:129-132）。
- 報告（未検証）: 13. old-request — U。入力: proposal requestVersionを3に変更（tests/integration/awop-04-13-initial-plan-admission.test.ts:483）。観測は共通。現行request version照合を狙うが、先行source・DB失敗でマスクされる（src/control-server/persistence/task-plan-workflow-admission.ts:122-141）。
- 報告（未検証）: 14. viewer — U。入力: additional REQUEST_CREATORを付けprimary roleをVIEWERに変更（tests/integration/awop-04-13-initial-plan-admission.test.ts:484-487）。観測は共通。権限拒否を狙うが先行失敗でも通る。実装はprimary roleのdefault permissionsを参照しており、additional roleを含む正規認可との整合は別途調査が必要（src/control-server/persistence/task-plan-workflow-admission.ts:142-149、implementation-tasks/04-workflow/tickets/AWOP-04-13-C4-initial-plan-workflow-admission.md:85-87）。
- 報告（未検証）: 15. approval — U。入力: approvalをREJECTEDに変更（tests/integration/awop-04-13-initial-plan-admission.test.ts:488）。観測は共通。承認失効拒否を狙うが、無関係な早期create失敗でも通る。別callbackケースは明示approval codeを検査するが同一producer失敗transactionではない（同ファイル:311-318）。
- 報告（未検証）: 16. missing-impact — U。入力: 2番目taskのplannedImpactを空にする（tests/integration/awop-04-13-initial-plan-admission.test.ts:489）。観測は共通。空draft拒否を狙うが、先行parser・1番目task処理等の失敗でマスクされる（src/control-server/persistence/task-plan-workflow-impact.ts:32-37）。
- 報告（未検証）: 17. missing-file-impact — U。入力: 両taskからFILE impactを除く（tests/integration/awop-04-13-initial-plan-admission.test.ts:490-492）。共通観測に加え同ファイル:510-512でPEER_PHYSICAL／NEEDS_REVIEW／unknown=trueを厳密照合するため、当該診断への到達と物理比較のunknownを確認する。他20件より原因に敏感だが、拒否自体のcodeは照合しない（src/control-server/persistence/task-plan-workflow-admission.ts:204-208）。rollback前の書込み数は明示観測しない。
- 報告（未検証）: 18. policy — U。入力: admission policy未指定（tests/integration/awop-04-13-initial-plan-admission.test.ts:497-500）。観測は共通。policy不足拒否を狙うがsource・request・membership・generation等の先行失敗で通る（src/control-server/persistence/task-plan-workflow-admission.ts:122-155）。
- 報告（未検証）: 19. capacity — U。入力: RUNNABLE_QUEUEのproject上限を1にし2 taskを投入（tests/integration/awop-04-13-initial-plan-admission.test.ts:497-500）。観測は共通。容量超過と部分queue書込みのrollbackを狙うが、queue到達や最初のenqueue成功を記録しないため、早期失敗でマスクされる（src/control-server/persistence/task-plan-workflow-admission.ts:214-223）。
- 報告（未検証）: 20. conflict — U。入力: 2 taskのscopeとplannedImpactを一致（tests/integration/awop-04-13-initial-plan-admission.test.ts:493-496）。観測は共通。実競合を狙うが、先行impact・source・DB失敗や別のunknown判定でも通る（src/control-server/persistence/task-plan-workflow-admission.ts:197-212）。
- 報告（未検証）: 21. partial-write — U。入力: 実producer実行後transaction内queue 2件をassertし意図的throw（tests/integration/awop-04-13-initial-plan-admission.test.ts:502-507）。観測は共通。producer早期失敗だけでなく内側の2件assert失敗も外側generic assert.rejectsに吸収されるため、2件の到達や意図したthrowを証明しない。正常producer別ケースの成功観測はこの失敗transactionの到達証明ではない（同ファイル:422-454）。
- 報告（未検証）: 同境界比較: 同ファイル:280-310の実DB callbackケースもcallback内のassert失敗をgeneric rejectsが吸収し得るが、複数tableの残存0を観測する。同ファイル:422-454の正常producerは同fixture系で4 Impact・2 Queue・実Conflict snapshot hashと並行再送を観測し、変更済みEvidenceの再送は明示codeを検査する。しかし個別の21失敗条件とそのrollback到達を代替しない。tests/unit/awop-04-13-initial-plan-admission.test.ts:265-290,310-335,386-398,415-437にはsource・policy・capacity・conflict・associationの比較がある。幾つかはcodeや診断を照合するがmock transactionであり実DB rollbackの代替ではない。
- 報告（未検証）: 要件: implementation-tasks/04-workflow/tickets/AWOP-04-13-C4-initial-plan-workflow-admission.md:35-52は現行承認・Map・実Conflict・policyと同一transaction、古い根拠・容量超過・部分更新失敗の拒否とRunnable Queueを残さないことを要求する。requirements/04-workflow.md:96-110はSupervisorによるPlanned ImpactとConflict Review、requirements/08-maps.md:156-168はversion再確認とTask Impact情報を規定する。同ticket:14-18には固定distで25件成功の過去記録があるが、今回の実行証拠でもgeneric rejectionの原因特定でもない。
- 報告（未検証）: CI選択の静的証拠: .github/workflows/ci.yml:33-39の通常checkはRUN_DATABASE_INTEGRATION=0、対象テストはtests/integration/awop-04-13-initial-plan-admission.test.ts:18,456-458でskipされる。PR critical gateの明示リスト（.github/workflows/ci.yml:68-105）とworkflow_dispatchのworkflow gate（同:158-195、.github/actions/run-workflow-database-gates/action.yml:7-95）に対象ファイルはない。.github内の対象名検索にも一致なし。これらの設定から対象21件の実DB選択は確認できない。CIの実行結果は調べていない。
- 報告（未検証）: 提案: 意図するerror codeと必要な診断段階をケース別に外側で検証し、partial-writeやcapacityは例外に吸収されない独立観測でtransaction内書込み到達を示したうえで、拒否後のDB残存0を照合する。期待されるcode・段階の互換性を確認してから変更する。B/E/Fや削除・統合は同境界代替の完全性と互換性を調査するまで断定しない。
- 報告（未検証）: baselineは依頼に指定された926772ffe2e8b13644de942190671860012db6c7、開始時statusの短縮表示は926772f。完全hashの独立確認はしていない。

## Follow-up

- ユーザーのA–F分類定義を提示してください。定義不在のため全21件を暫定Uとし、最終分類を保留しています。
- 必要に応じて対象snapshotの完全hashを読み取り専用で確認し、各ケースの期待error code・診断と追加roleを含む認可互換性を調査してください。
