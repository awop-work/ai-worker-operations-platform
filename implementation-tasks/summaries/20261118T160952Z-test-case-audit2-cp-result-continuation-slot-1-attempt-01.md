# test-case-audit2-cp-result-continuation 実行Summary

- Task: test-case-audit2-cp-result-continuation
- Worker: slot-1
- Attempt: aa024296-6384-48d6-aab5-aeceb95ab014
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-18T16:09:52.690Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の45宣言を一覧化し、3件を判定した。残る42件は、製品経路または近接する実DBテストとの観測差の照合が不足しているため未判定とした。実DB版11件すべてとの照合は完了していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 対象の固定コミットと一致。テストや実DB操作は実行していない。
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|49|未判定|不正なadmission policyが本番構成を通ると制限の初期化に影響する。製品経路と代替テストの照合が不足|tests/unit/awop-04-13-result-continuation.test.ts:49: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|60|未判定|正常または省略したpolicyの初期化が拒否されると起動できない。代替テストの照合が不足|tests/unit/awop-04-13-result-continuation.test.ts:60: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|89|削除可|公開parserのexport欠落は同ファイルの静的importおよび実際の呼び出しで検出される|tests/unit/awop-04-13-result-continuation.test.ts:80,570,1597: 削除可
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|105|未判定|claim時にworkflowまたはdigestが変わるとRunnerに異なるcommandが渡る。近接ケースの観測差の照合が不足|tests/unit/awop-04-13-result-continuation.test.ts:105; src/control-server/runner-transport/task-transport.ts:713: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|113|未判定|JSONBのキー順変更でclaimが失敗するとworkflowが停止する。DB読戻しを含む代替の照合が不足|tests/unit/awop-04-13-result-continuation.test.ts:113; src/control-server/runner-transport/task-transport.ts:663: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|143|未判定|Validation Commandの不正入力やdigestの誤処理で検証対象の識別が壊れる。代替の比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:143; src/control-server/workflow/task-workflow-production-input.ts:84: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|153|未判定|不正なValidation Commandの受理やtransaction開始が不正Resultの保存につながる。代替テストの比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:153; src/control-server/workflow/task-workflow-production.ts:249: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|170|未判定|Validation失敗の診断分類を誤ると原因を識別できず、例外由来の情報を信頼する恐れがある。類似診断ケースとの比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:170; src/control-server/runner-transport/task-transport.ts:316: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|261|未判定|空のforbiddenScopeや実行scopeの判定を誤ると正当な実行を拒否するか範囲外実行を許す。実DB版は正常な空配列を確認するが拒否条件の代替確認が不足|tests/unit/awop-04-13-result-continuation.test.ts:261; tests/integration/awop-04-13-result-continuation.test.ts:227: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|271|未判定|Validation claimのwire payloadとOutbox digestの対応が壊れるとRunnerへの配送が失敗する。近接テストとの比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:271; src/control-server/runner-transport/task-transport.ts:713: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|309|未判定|Result内の置換commandを信用すると発行済み条件と異なる結果を受理し得る。代替の具体的な照合が不足|tests/unit/awop-04-13-result-continuation.test.ts:309; src/control-server/workflow/task-workflow-production.ts:109: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|378|未判定|Result検証後の失敗がtransactionを中断しなければResultとEvidenceが部分保存される。実DB版との失敗条件の比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:378; tests/integration/awop-04-13-result-continuation.test.ts:684: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|438|未判定|保留continuationの再開中にValidation Commandが不正な場合、途中の保存が残ると再開状態が不整合になる。実DB版との比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:438; src/control-server/workflow/task-workflow-production-continuation.ts:623: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|479|未判定|Implementation Resultから不適切なValidation Commandを発行すると別の内容を検証し得る。実DB版が検査する入力項目との差の確認が不足|tests/unit/awop-04-13-result-continuation.test.ts:479; tests/integration/awop-04-13-result-continuation.test.ts:227: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|512|未判定|保存されたImplementation Evidenceを正しく復元できないとEvaluatorに誤った入力が渡る。実DB版との項目別比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:512; tests/integration/awop-04-13-result-continuation.test.ts:258: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|545|削除可|保存EvidenceのExecutionが異なる場合にEvaluatorを発行しない保証は実DB版でも同じ不一致と診断を使って検証する。DB版はさらにResult、Evidence、Outbox、Task、Executionのrollbackを観測する|tests/unit/awop-04-13-result-continuation.test.ts:545; tests/integration/awop-04-13-result-continuation.test.ts:283: 削除可。代替は実DB版が有効な環境で実行されることが前提。
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|576|未判定|EvaluatorのPASS・FAILや入力版を誤受理すると誤った後続処理へ進む。実DB版との分岐別比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:576; tests/integration/awop-04-13-result-continuation.test.ts:323; tests/integration/awop-04-13-result-continuation.test.ts:422: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|884|未判定|分類のないEvaluator失敗後に部分保存が残ると再実行が不整合になる。実DB版は実rollbackと診断を検証するが、Unit版の例外情報の観測との差を削除条件として確認し切れていない|tests/unit/awop-04-13-result-continuation.test.ts:884; tests/integration/awop-04-13-result-continuation.test.ts:440: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|940|未判定|stage、Contract、CommandまたはResult IDが変わった結果を保存すると異なる処理に結果が結び付く。各変異について代替の比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:940; src/control-server/workflow/task-workflow-production.ts:82: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|961|未判定|保存commandと異なるtraceのclaimを許すと別Execution等へ配送される。各identityの代替検証の確認が不足|tests/unit/awop-04-13-result-continuation.test.ts:961; src/control-server/runner-transport/task-transport.ts:904: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|968|未判定|claim失敗時の診断からprivate errorが漏れる、または固定分類を失う可能性がある。近接する診断テストとの比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:968; src/control-server/runner-transport/task-transport.ts:351: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1003|未判定|Result認可失敗のDB code分類や拒否が失われると障害判別または認可境界に影響する。近接テストの比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1003; src/control-server/runner-transport/task-transport.ts:351: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1023|未判定|workflow substepの例外からprivate causeを公開すると情報漏えいにつながる。類似診断テストとの比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1023; src/control-server/runner-transport/task-transport.ts:335: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1047|未判定|Task状態変更失敗の診断が未許可情報を含む、または有効な分類を失う可能性がある。直接経路とworkflow causeの代替比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1047; src/control-server/runner-transport/task-transport.ts:335: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1089|未判定|任意例外を正規のValidation Command失敗と誤認すると診断を偽装できる。近接ケースとの比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1089; src/control-server/runner-transport/task-transport.ts:316: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1130|未判定|例外metadataのgetterを評価すると診断生成中に副作用や追加例外が発生する。代替検証の確認が不足|tests/unit/awop-04-13-result-continuation.test.ts:1130; src/control-server/runner-transport/task-transport.ts:321: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1156|未判定|Result traceが発行済みcommandと異なってもdomain ingressに到達すると別処理の結果を受理し得る。近接ケースとの境界比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1156; src/control-server/workflow/task-workflow-production.ts:82: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1175|未判定|Evidenceのcommand identity変更またはJSONB順序変更を誤処理すると誤ったcontinuationか再開失敗が起きる。代替の比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1175; src/control-server/workflow/task-workflow-production-persistence.ts:132: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1190|未判定|無関係なOTHER Evidenceや非server由来の記録をworkflow Evidenceと誤認すると結果の根拠が置換される。代替の確認が不足|tests/unit/awop-04-13-result-continuation.test.ts:1190; src/control-server/workflow/task-workflow-production-persistence.ts:51: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1205|未判定|Evidence分類の保存やreplay衝突の拒否が壊れると保存失敗または異なる結果の混同が起きる。DB制約を含む代替比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1205; src/control-server/workflow/task-workflow-production-persistence.ts:93: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1241|未判定|Evidence identity不一致後の読取りを続ける場合の製品上の影響と代替検証を確認できていない|tests/unit/awop-04-13-result-continuation.test.ts:1241; src/control-server/workflow/task-workflow-production-persistence.ts:103: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1271|未判定|未対応のSupervisor decisionを保存すると後続状態が未定義になる。入口と代替ケースの照合が不足|tests/unit/awop-04-13-result-continuation.test.ts:1271; src/control-server/workflow/task-workflow-production.ts:82: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1287|未判定|未検証metadataでSTARTを作成するとDB操作へ不正入力が到達する。製品入口と代替ケースの照合が不足|tests/unit/awop-04-13-result-continuation.test.ts:1287; src/control-server/workflow/task-workflow-production-input.ts:152: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1300|未判定|START時の現行認可や例外優先順位を誤ると失効済み権限で実行するか診断が変わる。各条件の実経路と代替比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1300; src/control-server/workflow/task-workflow-production-input.ts:152: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1387|未判定|古いTaskや範囲外のreplan proposalを受理すると意図しない作業へ進む。実DB版との入力条件の比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1387; tests/integration/awop-04-13-result-continuation.test.ts:574: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1409|未判定|Finalizerが異なるWorktreeや不安定な操作IDを使うと誤った変更を処理するか再送が重複する。実DB版の観測項目との比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1409; src/control-server/workflow/task-workflow-production-persistence.ts:245: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1431|未判定|scope stopの承認者や要求範囲の扱いを誤ると権限のない拡張が進む。実DB版との分類別観測の比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1431; tests/integration/awop-04-13-result-continuation.test.ts:718: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1459|未判定|JSON receiptだけでImpactの検証証明を偽装できると未検証の変更を承認し得る。実際の証明生成経路と代替の照合が不足|tests/unit/awop-04-13-result-continuation.test.ts:1459; src/control-server/persistence/task-impact-workflow-prisma.ts:413; src/control-server/persistence/task-impact-workflow-prisma.ts:536: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1469|未判定|Impact DraftのExecutionや証明の結合を誤ると別の変更を検証済みとして扱い得る。正常系と不正proofの代替比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1469; src/control-server/analysis/supervisor-impact-draft.ts:141; src/control-server/analysis/change-set-draft-ingress.ts:47: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1506|残す|完了済みResultの再送でsequence、内容またはcontinuation Evidenceが異なる場合、同一replayと誤認すると別結果を受理済みとして扱う。近接する実DB版は同一Resultの再送と別Result IDを確認するが、sequence変更やcontinuation欠落は確認していない|tests/unit/awop-04-13-result-continuation.test.ts:1506; src/control-server/workflow/task-workflow-production.ts:199; tests/integration/awop-04-13-result-continuation.test.ts:244: 残す
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1559|未判定|CheckpointのJSONB読戻し後にcarrierやdigestが変わると停止・再開commandを配送できない。近接するclaimテストとのcarrier別比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1559; src/control-server/runner-transport/task-transport.ts:663: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1581|未判定|未発行kind、自己参照、余分な入力や不正ContractをCheckpointとして受理すると停止処理の境界が壊れる。各変異の代替検証が未確認|tests/unit/awop-04-13-result-continuation.test.ts:1581; src/control-server/runner-transport/task-transport.ts:807: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1603|未判定|Planned Impactの不正入力がscope違反として拒否されなければ他Project等の情報が混入し得る。製品呼出経路と代替の比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1603; src/control-server/persistence/task-plan-workflow-impact.ts: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1621|未判定|Checkpoint保存の再認可失敗が誤分類されるかprivate causeを公開すると障害判別または情報保護に影響する。近接診断ケースとの比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1621; src/control-server/runner-transport/task-transport.ts:351: 未判定
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1662|未判定|Explore Supervisorが別Resultを参照するか別transactionを使うと証拠の取り違えや部分保存が起きる。実DB版のimmutable receiptと後続rollbackについて観測差の比較が不足|tests/unit/awop-04-13-result-continuation.test.ts:1662; tests/integration/awop-04-13-result-continuation.test.ts:504; src/control-server/workflow/task-workflow-production.ts:99: 未判定

## Findings

- 報告（未検証）: 観測事実: 実DB版の不正な保存済みImplementation identityケースは、Unit 545と同じExecution不一致および診断を扱い、実際の複数レコードのrollbackまで確認する。DBテストは環境条件によってskipされるため、削除判断は必須DB検証が有効に実行されることに依存する。
- 報告（未検証）: 観測事実: 実DB版の未分類Evaluator失敗は実際のrollbackとtransport診断を確認する一方、Unit 884は模擬transaction内で書込み後の中断と例外属性も観測する。これだけではUnit全体の削除可否を確定できない。
- 報告（未検証）: 未解決: 指定された実DB版11件それぞれと対応するUnitの全assertion、および残る製品入口から永続化までの照合が必要。

## Follow-up

- 未判定42件について、近接する実DB・Unitケースの入力変異と観測結果を照合し、削除時の代替を具体的に確定する。
