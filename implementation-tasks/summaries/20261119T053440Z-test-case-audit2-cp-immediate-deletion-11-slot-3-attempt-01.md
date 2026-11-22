# test-case-audit2-cp-immediate-deletion-11 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-11
- Worker: slot-3
- Attempt: 0369fa11-bc66-4f30-9d4a-950d09f6cc90
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:34:40.347Z

## 実行結果

固定コミットは現在のHEADと一致した。28件すべてを列挙し、現時点で根拠を確認できたケースは残すと判定した。旧入口の本番到達性、固定の代替、入力の到達可能性まで確認できなかったケースは未判定とした。削除可能と確認できたケースはない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git rev-parse e093d39b45979b5e05303a6bb7f6600b8e4b0c6f^{commit}: 両方とも指定コミットに一致。テスト実行、DB操作、ファイル変更は行っていない。
- CASE|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts|137|未判定|旧入口の変換と逐次重複拒否を確認したが、本番到達性と固定の同等代替を確認できていない|src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration.ts:261; tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts:543: 未判定
- CASE|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts|245|未判定|提案内の偽権限情報ではなくsnapshotをGateへ渡す観測がある。候補543も今回の削除候補であり、同時削除に耐える代替を未確認|tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts:543; src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-composition.ts:458: 未判定
- CASE|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts|432|未判定|同時・逐次送信でGate一回を確認するが、候補543も同時削除対象。旧in-memory入口自体の本番上の必要性を未確認|tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts:543; tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:419: 未判定
- CASE|tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts|230|残す|同一IDのfingerprint競合とRELEASED後のSTALEを通常検証で確認する。これら両条件の同等な通常入口の代替は未確認で、再利用や誤った予約を検出できる|src/control-server/persistence/worker-task-proposal-reservation.ts:789; package.json:45; .github/workflows/ci.yml:35: 残す
- CASE|tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts|249|未判定|COMMITTED保存とhandoff例外後のRESERVED維持を確認したが、通常入口で両観測を保持する固定代替との照合が不十分|tests/unit/awop-04-03-r6-task-handoff-integrity.test.ts:216,271; tests/integration/awop-04-03-r4-durable-proposal-reservation.test.ts:445: 未判定
- CASE|tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts|372|未判定|再生成した旧integration間の同時・逐次再送でhandoff一回を観測する。本番入口での同等性と固定代替が未確認|src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-production-composition.ts:414; tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:419: 未判定
- CASE|tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts|452|未判定|handoff例外後に別integrationから再送しても重複拒否されるが、旧入口の本番到達性と同等代替を確認できていない|tests/integration/awop-04-03-r4-durable-proposal-reservation.test.ts:445; src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration.ts:261: 未判定
- CASE|tests/unit/awop-04-03-r6-task-handoff-integrity.test.ts|216|残す|不正・拒否handoff後にTask書込みが巻き戻りRESERVEDが残る。実DBの同入力は手動workflowにあり、削除すると通常PRでこの故障の観測を失う|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:307; .github/actions/run-workflow-database-gates/action.yml:63; .github/workflows/ci.yml:150: 残す
- CASE|tests/unit/awop-04-03-r6-task-handoff-integrity.test.ts|252|残す|別ProjectのTaskをhandoff完了に使う越境を拒否する。実DBの同入力は手動workflowで、通常PRの固定代替は未確認|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:353; .github/actions/run-workflow-database-gates/action.yml:63; .github/workflows/ci.yml:150: 残す
- CASE|tests/unit/awop-04-03-r6-task-handoff-integrity.test.ts|271|残す|同一Projectの完了後再送で保存済みTask IDを維持しhandoffが一回に留まる。実DB代替は手動workflowで、通常PRの固定代替は未確認|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:382; .github/actions/run-workflow-database-gates/action.yml:63; .github/workflows/ci.yml:150: 残す
- CASE|tests/unit/awop-04-03-r6-task-handoff-integrity.test.ts|414|未判定|発行済み例外の識別と偽装例外の非識別を観測する。例外識別は本番で使用されるが、偽装値が実際の境界に到達するかと固定代替を未確認|src/control-server/persistence/worker-task-proposal-reservation.ts:70,948; src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-composition.ts:231; tests/unit/awop-04-03-r6-task-handoff-integrity.test.ts:435: 未判定
- CASE|tests/unit/awop-04-03-r6-task-handoff-integrity.test.ts|448|未判定|Prisma receiver、各repositoryの時計とIDの分離を観測する。本番構成での独立設定の影響と固定代替を確認できていない|src/control-server/persistence/worker-task-proposal-reservation.ts:789; tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:419: 未判定
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|644|未判定|起動後にlive fenceが閉じた場合のBLOCKEDを観測するが、Controller factoryの本番呼出元と同条件の固定代替を確認できていない|src/control-server/workflow/controller-restart-reconciliation.ts:535; tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:620,667: 未判定
- CASE|tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts|112|残す|Claim状態とphaseの矛盾、Claim欠落、異なるRunner bindingを拒否する。selectorはRunner選択から呼ばれ、誤った宛先の選択を検出できる。同入力の固定代替は未確認|src/control-server/request/supervisor/supervisor-routing.ts:300; src/control-server/task-assignment/runner-selection/runner-selection.ts:507: 残す
- CASE|tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts|543|未判定|server snapshotからのGate証拠と同時・逐次再送を確認する。候補245と432も今回対象であり、同時削除に耐える固定代替と旧入口の本番到達性を未確認|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:245,432; src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration.ts:286: 未判定
- CASE|tests/unit/awop-04-04-d0-explore-execution-result.test.ts|320|未判定|ProxyのownKeys例外を固定診断へ変換する。製品Command入力にこの例外が到達しないことを実装経路全体から確認できていない|src/control-server/workflow/task-workflow-production.ts:102; tests/unit/awop-04-04-d0-explore-execution-result.test.ts:320: 未判定
- CASE|tests/unit/awop-04-04-d0-explore-execution-result.test.ts|478|残す|空文字のfactsを固有コードとfieldで拒否し、throwing APIも固定診断を返す。別の受理試験は同じ空文字のcauseCodeを確認するがthrowing APIまでの同等観測は未確認|tests/unit/awop-04-04-d1-explore-accept-next-action.test.ts:644; tests/unit/awop-04-04-d0-explore-execution-result.test.ts:478: 残す
- CASE|tests/unit/awop-04-04-d0-explore-execution-result.test.ts|497|残す|通常配列のexpectedEvidenceが256件で受理され257件で拒否される境界を検査する。356にはこのCommand配列の境界入力がなく、上限の誤変更を検出できる|tests/unit/awop-04-04-d0-explore-execution-result.test.ts:356,516; src/control-server/workflow/task-workflow-production.ts:102: 残す
- CASE|tests/unit/awop-04-04-d1-explore-accept-next-action.test.ts|380|残す|Evidenceの内容、別Implementation Task、DONE条件を通常PRで確認する。実DB試験は存在するが通常PRの必須対象としての同等入口は未確認|tests/integration/awop-04-04-d1/explore-accept-next-action.test.ts:960; .github/workflows/ci.yml:35,150: 残す
- CASE|tests/unit/awop-04-04-d1-explore-accept-next-action.test.ts|596|残す|transaction runner未注入時のPrisma receiver喪失による受理失敗を通常PRで検出する。実DB正常系の通常PR入口は未確認|src/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts:1555; tests/integration/awop-04-04-d1/explore-accept-next-action.test.ts:960; .github/workflows/ci.yml:35,150: 残す
- CASE|tests/unit/awop-04-04-d1-explore-accept-next-action.test.ts|760|残す|Execution変更後の古いResultがEvidenceや遷移を作る故障を通常PRで検出する。実DB代替の通常PR入口は未確認|tests/integration/awop-04-04-d1/explore-accept-next-action.test.ts:1203; .github/workflows/ci.yml:35,150: 残す
- CASE|tests/unit/awop-04-04-d1-explore-accept-next-action.test.ts|869|残す|START receiptとExplore commandの異なるdigestを受理後も保持する。証跡の混同や変更を通常PRで検出し、同等の実DB試験の通常PR入口は未確認|tests/integration/awop-04-13-result-continuation.test.ts:504; src/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts:320; .github/workflows/ci.yml:35,150: 残す
- CASE|tests/unit/awop-04-04-d1-explore-accept-next-action.test.ts|1055|残す|状態遷移とtransaction両境界のTask State failureをcode・field・causeCodeへ変換する。片方の変換漏れによる診断喪失を検出し、同等の固定代替は未確認|src/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts:1034,1423,1614; tests/unit/awop-04-04-d1-explore-accept-next-action.test.ts:1055: 残す
- CASE|tests/unit/awop-04-04-d1-explore-accept-next-action.test.ts|1108|残す|実際の257要素factsを拒否し状態遷移しないことを確認する。過大Resultが受理される回帰を検出し、同入力・同入口の固定代替は未確認|src/control-server/workflow/explore-result-acceptance/explore-result-acceptance-input.ts:173; tests/unit/awop-04-04-d1-explore-accept-next-action.test.ts:1121: 残す
- CASE|tests/unit/awop-04-05-d1-implementation-result-proposals.test.ts|452|未判定|Proxyと疎配列を検査する。JSON境界で疎配列がどの形で到達するか、および同等の実入力検査を確認できていない|src/control-server/workflow/task-workflow-production.ts:122; tests/unit/awop-04-05-d1-implementation-result-proposals.test.ts:452,468: 未判定
- CASE|tests/unit/awop-04-06-d0-validation-command-contract.test.ts|98|未判定|不正projectIdのdigest診断がvalidator診断と同じことを確認する。本番の主な呼出元は先に検証するが、他の有効な呼出経路と診断の必要性は未確認|src/control-server/workflow/validation-command/validation-command-contract.ts:134; src/control-server/workflow/task-workflow-production-input.ts:87,99; src/control-server/workflow/task-workflow-production-continuation.ts:131: 未判定
- CASE|tests/unit/awop-04-07-d0-evaluator-input-result-contract.test.ts|516|未判定|不正versionと埋込みinput、複数不正の診断順を検査する。473はinputVersionを拒否するが、埋込み不正versionとResult versionの全観測を同等に保持するか未確認|tests/unit/awop-04-07-d0-evaluator-input-result-contract.test.ts:473,516; src/control-server/workflow/task-workflow-production-continuation.ts:479: 未判定
- CASE|tests/unit/awop-04-07-d0-evaluator-input-result-contract.test.ts|649|未判定|257件のacceptanceCriteriaResultsは空オブジェクトを使うため要素不正だけでも失敗し得る。残るProxy等の観測が本番到達するか、および有効要素による上限検査の代替を未確認|tests/unit/awop-04-07-d0-evaluator-input-result-contract.test.ts:649,666,710,721; src/control-server/workflow/evaluator-result/evaluator-result-contract.ts:432: 未判定

## Findings

- 報告（未検証）: 前回台帳の移設条件を確認した。通常PRのcheckはDB統合を無効にし、R6の実DBゲートはworkflow_dispatchのworkflowグループで実行されるため、同じDB試験があることだけでは通常PRの代替にならない。
- 報告（未検証）: 今回対象の28宣言のうち、13件を残す、15件を未判定とした。未判定は削除可能を意味しない。

## Follow-up

- 未判定15件について、各入口から本番呼出元まで追跡し、削除候補同士を除いた固定代替と入力の到達可能性を照合する。
