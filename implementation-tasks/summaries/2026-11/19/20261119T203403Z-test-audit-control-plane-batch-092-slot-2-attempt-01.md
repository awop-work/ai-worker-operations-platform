# test-audit-control-plane-batch-092 実行Summary

- Task: test-audit-control-plane-batch-092
- Worker: slot-2
- Attempt: 6e72a4c4-2770-4cfe-b8e0-2e53e1172415
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:34:03.692Z

## 実行結果

静的調査のみ。対象は25個の静的test宣言、登録予定35ケース。主分類は実行ケース単位でA 32、B 1、C 2、D/E/F/U 0。静的宣言単位ではA 22、B 1、C 2。分類はテストが実際に検出する振る舞いに基づき、網羅的な重複不存在の証明ではない。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、package.json、tsconfig、CI workflow、compiled-test runner、関連テスト・要件: 完了。テスト実行・外部接続なし。登録数はソース上の静的算定で、実行結果ではない。

## Findings

- 報告（未検証）: CI到達性: .github/workflows/ci.yml:3-5,33-39 のPR・手動実行のcheckは npm run check を呼ぶ。package.json:51-53 で対象テストをビルドし regular runnerを起動、tsconfig.control-plane-tests.json:69 が対象を含む。scripts/quality/run-compiled-tests.ts:44-53,81-86,98-122 と scripts/quality/database-gate-test-paths.ts:11-13,126-151 により unit はDB gate除外対象ではない。実行成功は未確認。実行状態と価値分類は重複し得るが、対象に実行不能や無意味なアサーションを根拠づけるDは確認できない。
- 報告（未検証）: 仕様根拠: requirements/04-workflow.md:100,109 は本人とRequest/Taskの関係・Contract範囲の検査とPlanned Impactを規定。requirements/07-conflict-and-gates.md:98,122,170-172 はQueue前の競合判定、Project境界、物理・意味双方の独立性を要求。以下の全パスはcontrol-plane相対。
- 報告（未検証）: tests/unit/awop-04-13-initial-plan-admission.test.ts:55 A — transactionとContractを含む入力を同一参照で渡し、保存順と提案順の差を保持する。
- 報告（未検証）: 同:64 A — producer例外を同一のまま伝播し、呼び出し側が失敗を認識できることを検出。実DB rollback自体は検証しない。
- 報告（未検証）: 同:70 C — replayフラグとモック呼出し回数だけを検査し、名前にあるqueue/impact副作用は観測しない。
- 報告（未検証）: 同:90 A ×6 — 動的登録パラメータ project、request、contract、task、order、duplicate。各々別Project、異なるRequest、旧Contract、異なるPlan所属Task、外部Task順序、重複Task順序について、invariant違反とproducer呼出しゼロを検証。
- 報告（未検証）: 同:98 A — PLANNING状態ではproducerを起動しない。
- 報告（未検証）: 同:107 C — 内部repository構築時の不正な依存注入の即時エラーを検証。外部境界や実フローへの影響はこのテストからは確認できない。
- 報告（未検証）: 同:113 A — 偽造ProjectContextを原因情報なしで拒否しproducerを動かさない、Project scope境界。
- 報告（未検証）: 同:122 A — Queue拒否のreasonとretryAtをPlan書込み境界で保持し、同じ例外を再送出する。
- 報告（未検証）: 同:162 A — Supervisor proposalでsemantic Impactを保持し、未信頼taskIdを拒否し、Impactなしlegacy Planも受理する互換境界。
- 報告（未検証）: 同:173 B — cross-project evidence、不正accessMode、getter入力の拒否とgetter非実行は、同じserver parser境界で tests/unit/awop-04-13-result-continuation.test.ts:1598-1613 が同一入力条件・拒否・getter回数ゼロをより厳格なエラーコード付きで検出する。
- 報告（未検証）: 同:184 A — source不在・別requesterをproduction admissionがscope違反として拒否。空のtransaction fixtureでDB操作に至らないことも暗黙に検出する。
- 報告（未検証）: 同:265 A — 1登録ケース内の逐次ループ7条件: requester、project、request、contract、contract version、plan、task count。各々foreign sourceをscope違反で拒否しDBアクセスゼロ・effects全空を検証。これは7登録ケースではない。
- 報告（未検証）: 同:293 A — モックtransaction上でImpact・Evidence・Conflict Decision・Queueを連携し、NO_CONFLICT/hash/queue順序とreplay後のImpact・Queue重複なしを確認。Evidence/Decisionのreplay個数や実DB原子性までは検証しない。
- 報告（未検証）: 同:310 A — superseded Map、superseded Evidence、不完全policyを拒否し、それぞれImpactまたはQueue不作成を確認。例外型未指定の2条件は誤った例外でも通る限界がある。
- 報告（未検証）: 同:324 A — project容量超過と変更されたreplayを特定コードで拒否し、Queue追加なし・既存Impact保持を検証。
- 報告（未検証）: 同:340 C — repository.createがworkflowSourceを含む入力でtransaction処理に到達することのみ確認し、任意のエラーを受け入れる。sourceがproducerに正しく渡ったことは検証しない。
- 報告（未検証）: 同:354 A — membership離脱とgeneration更新とBaseline不足を拒否、Impactなしを検証。併せてrole permission無効時のQueue作成を現状の振る舞いとして固定するが、このアサーションだけから権限要件適合性は断定しない。
- 報告（未検証）: 同:373 A — semantic state不明のImpactでversion conflictを返し、DecisionとQueueを作らない。
- 報告（未検証）: 同:386 A — sibling Taskの衝突でQueue/Decisionを作らず、診断を許可キーのみに制限しProject IDを含めない。モックeffectsにImpact 2件が残るためrollbackは検証しない。
- 報告（未検証）: 同:415 A — current Baseline上のCode Graph evidenceからImpact・Queueを作り、replayでQueue重複を防ぐ。
- 報告（未検証）: 同:426 A ×6 — 動的登録パラメータ relation、version、repository、commit、generation、status。各々association欠如、graph version・repository・commit・generation・statusの不整合を拒否しImpact/Queueなしを確認。例外型は未指定。
- 報告（未検証）: 同:440 A — Repository所有semantic Nodeを拒否しImpact/Queueを生成しない。例外型は未指定。
- 報告（未検証）: 同:448 A — 確認済みsource content変更後のreplayをversion conflictで拒否しQueueを1件に保つ。
- 報告（未検証）: 同:457 A — 初回に保存したConflict Decision hashが最終Queue snapshotのinput hashと一致することを検証。
- 報告（未検証）: 同:471 A — producerが作ったsibling snapshotから、FILE Impact不足では物理・意味ともNEEDS_REVIEW、独立FILE Impact補完時には両方NO_CONFLICTを検証。snapshot後の改変はテスト内手作業であり、完全なproductionフローではない。
- 報告（未検証）: tests/integration/awop-04-13-initial-plan-admission.test.ts:160,422,458 には実DBの関連テストがあるが、各unit入力・観測結果と同一とまでは確認できず、他のケースのB根拠にはしていない。Eは対象がモックtransactionのunitテストであり該当しない。Fも互換性や動的参照を含む廃止・到達不能の証拠がない。
- 報告（未検証）: 指定baselineは926772ffe2e8b13644de942190671860012db6c7。提示された開始時git statusの短縮HEADは926772fで一致し、後続変更の証拠は見ていない。ただし現在のHEADや作業ツリーの独立検証は行っていない。

## Follow-up

- なし
