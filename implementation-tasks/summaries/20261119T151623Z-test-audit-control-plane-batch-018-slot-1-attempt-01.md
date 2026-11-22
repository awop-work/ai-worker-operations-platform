# test-audit-control-plane-batch-018 実行Summary

- Task: test-audit-control-plane-batch-018
- Worker: slot-1
- Attempt: 994b9606-091b-4336-baee-c81fce426624
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:16:23.337Z

## 実行結果

静的調査: 18個のtest宣言から38登録ケース。主分類はA=12、D=26、B=C=E=F=U=0。DはCIでの非実行を表し、テスト自体の価値がないという意味ではない。テスト実行・外部接続・ファイル変更は行っていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象4ファイル、package.json、tsconfig.control-plane-tests.json、CI workflow/action、compiled test runner、関連requirements: 実施。テスト・コマンドの実行結果やCI実績は確認していない。

## Findings

- 報告（未検証）: 実行経路: PRの通常checkはRUN_DATABASE_INTEGRATION=0（.github/workflows/ci.yml:33）。PR専用DB gateはresult-continuationを直接指定し、RUN_DATABASE_INTEGRATION=1で実行する（.github/workflows/ci.yml:98、.github/actions/run-database-gate/action.yml:31）。human-gateは対象パス変更のPRだけ別workflowで実DB実行（.github/workflows/task-workflow-continuity.yml:3,42）。
- 報告（未検証）: initial-impact-baselineとinitial-plan-admissionはtsconfig.control-plane-tests.json:38の明示includeおよび .github/workflows/ci.yml と3つのdatabase gate actionの対象に見当たらない。正規テストrunnerはcompiled .test.jsを列挙する（scripts/quality/run-compiled-tests.ts:44,71）。ソース直接指定でローカル実行する可能性までは否定しない。従ってこれらはCI非実行Dとし、DBケースは個別に価値を併記する。診断ケースもcompile対象外のためD。
- 報告（未検証）: 数え方: human-gate 1宣言/1登録、initial-impact 2/2、initial-plan 4/24（うち1宣言が21登録）、result-continuation 11/11。テスト本体内のループは登録を増やさない。基準commitは提供された926772ffe2e8b13644de942190671860012db6c7であり、現HEADを独立検証していない。
- 報告（未検証）: tests/integration/awop-04-13-human-gate-done-fence.test.ts:23 A — DBでOPENのみ未解決、Project/Taskの隔離、APPROVED後の解除を確認。DONE条件との関連はrequirements/04-workflow.md:238。対象パスのPRでのみ専用CI実行。
- 報告（未検証）: tests/integration/awop-04-13-initial-impact-baseline.test.ts:90 D（価値A）— Runner session/binding/analyst拒否、重複、権限喪失、監査失敗時のatomic rollback、競合confirm、同一Root上のGraph/ImpactとEvidence、別Repository追加後の参照維持を実DBで検査。
- 報告（未検証）: tests/integration/awop-04-13-initial-impact-baseline.test.ts:270 D（価値A）— 同一Repository再解析でMERGED/RETIREDのparent・merge参照、追加ノード、旧Version supersedeを実DB検査。
- 報告（未検証）: tests/integration/awop-04-13-initial-plan-admission.test.ts:101 D（価値C）— テスト専用のPrisma診断整形が許可コードだけを保持し、private markerを出力しないことを確認。製品診断ではなくfixtureの補助関数。
- 報告（未検証）: tests/integration/awop-04-13-initial-plan-admission.test.ts:160 D（価値A）— 保存済みTask graphへのadmission callback、拒否時の複数テーブルrollback、並行replayおよびApproval失効時の再検証。callback観測順も含む。
- 報告（未検証）: tests/integration/awop-04-13-initial-plan-admission.test.ts:422 D（価値A）— 実producerの並行replayでPlan/Task/Impact/Evidence/Conflict/Queueを一度だけ保存し、順序、snapshot hash、変更済みEvidenceのstale拒否を確認。
- 報告（未検証）: tests/integration/awop-04-13-initial-plan-admission.test.ts:456-513 D×21（価値A候補）— 各登録名は『real producer rejects <parameter> and rolls back the whole saved graph』。共通でrepository.createの例外とPlan/Task/TaskRepository/Impact/Queue/Conflict/Task Evidenceの不在を検査。特定の拒否コードを検査しておらず、意図しない早期例外でも通り得る点に注意。
- 報告（未検証）: 上記21パラメータ前半: relation=関連Edge削除、old-graph=Graph superseded、old-impact=Impact superseded、old-root=Root version更新、old-commit=Repository commit変更、unconfirmed=Edge proposed、wrong-repository=Graphを別Repositoryに付け替え、old-node=Graph node retired、wrong-requester=要求者変更、wrong-project=proposal Project変更、generation=restore generation増加。いずれもD（価値A候補）。
- 報告（未検証）: 上記21パラメータ後半: old-contract=古い契約番号、old-request=古いRequest version、viewer=権限降格、approval=Approval拒否、missing-impact=Task影響なし、missing-file-impact=File影響なし（このケースのみPEER_PHYSICAL/NEEDS_REVIEW/unknown診断も検査）、policy=admission policy未指定、capacity=Queue容量不足、conflict=範囲とImpact重複、partial-write=実producer書込み後に例外注入。いずれもD（価値A候補）。
- 報告（未検証）: tests/integration/awop-04-13-result-continuation.test.ts:227 A — 実transportでImplementationから独立Validation、同一Result並行・再送の重複抑制、異なるResult拒否、DONE未到達。
- 報告（未検証）: tests/integration/awop-04-13-result-continuation.test.ts:283 A — 保存済Implementation execution identity改変後のValidation result拒否とResult/Evidence/command/Task/Executionのrollback。
- 報告（未検証）: tests/integration/awop-04-13-result-continuation.test.ts:323 A — Evaluator PASS後のVerified Impact前待機、変更・失効拒否、Snapshot後Finalizer、例外・拒否後retryと一度だけの配信。replay認可失効も確認。requirements/04-workflow.md:156-160に関連。
- 報告（未検証）: tests/integration/awop-04-13-result-continuation.test.ts:422 A — Evaluator失敗からSupervisor HUMAN_GATE、WAITING、未Snapshot・未Finalizer。
- 報告（未検証）: tests/integration/awop-04-13-result-continuation.test.ts:440 A — failureClassification欠落のingress拒否・診断とResult/Evidence/outbox rollback。
- 報告（未検証）: tests/integration/awop-04-13-result-continuation.test.ts:469 A — 登録1件の本体内でNO_ACTION、EXPLORE、HUMAN_GATE、IMPLEMENTATIONを反復。Supervisor受理まで進行中、受理後DONE、子Task/Gate、同一・変更replayを確認。requirements/04-workflow.md:134に関連。
- 報告（未検証）: tests/integration/awop-04-13-result-continuation.test.ts:504 A — 実CLI receiptからExploreへ進み、3種digestと不変receipt、子Task作成失敗のrollback、成功とreplayを検査。
- 報告（未検証）: tests/integration/awop-04-13-result-continuation.test.ts:574 A — checkpoint読取障害P2034/P2004を単一登録内で反復し、ingressおよび保存済継続のrollbackと診断の秘匿を確認。
- 報告（未検証）: tests/integration/awop-04-13-result-continuation.test.ts:684 A — 契約identity変更、content identity欠落、後続enqueue途中の強制rollbackを確認。
- 報告（未検証）: tests/integration/awop-04-13-result-continuation.test.ts:700 A — Validation失敗時のEvidence保持、Supervisorへの再計画、Snapshotなし・進行中。名前にrestartとあるが明示的なプロセス再起動はない。
- 報告（未検証）: tests/integration/awop-04-13-result-continuation.test.ts:718 A — 登録1件の本体内でoutsideContract=false/true × queued=false/trueの4組。scope承認target、rollback、checkpoint正当性・再送、Lease解放とClaim/reservation維持、承認者の認可を確認。
- 報告（未検証）: Aは確認できた境界と検出価値に基づく暫定判断で、全テスト群の網羅比較による唯一性の証明ではない。B/Eは同一入力境界・結果・故障を持つ具体的代替を確認できず付けていない。DとA/C相当の価値は重なり得るため別記した。

## Follow-up

- なし
