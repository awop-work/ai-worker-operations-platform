# test-case-audit2-cp-immediate-deletion-13 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-13
- Worker: slot-2
- Attempt: 64bd615b-9f4c-4b29-a3ec-ec3fe0350f21
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:35:58.015Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定30宣言を静的に照合し、10件を削除可、20件を残すと判定した。旧 Evidence helper と単純 Pairing consume の製品呼出元、通常PRとDBテストの実行条件を区別した。判定は現状のままでの削除可否であり、テストや実装は変更していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは指定コミットと一致。読み取り専用の静的調査を実施。テスト、DB操作、外部接続は実行していない。
- CASE|tests/unit/awop-04-12-workflow-evidence-guard.test.ts|85|削除可|旧RepositoryのTask・Execution不一致拒否を検査するが、製品側の唯一の呼出元である旧integration-confirmation workflow自体に製品呼出元がない。現行continuationは別経路のため旧helperの観測移設は不要。|src/control-server/workflow/integration-confirmation-evidence-workflow.ts:217; src/control-server/persistence/workflow-evidence-repository.ts:387; src/control-server/workflow/task-workflow-production-continuation.ts:392: 静的照合
- CASE|tests/unit/awop-04-12-workflow-evidence-guard.test.ts|124|削除可|正常bindingで旧Repositoryが1件書く観測は、製品から呼ばれない旧workflowの動作である。現行Evidence保存の代替追加はこの宣言の削除条件にならない。|src/control-server/workflow/integration-confirmation-evidence-workflow.ts:199; src/control-server/workflow/integration-confirmation-evidence-workflow.ts:217; src/control-server/workflow/task-workflow-production-persistence.ts:93: 静的照合
- CASE|tests/unit/awop-04-12-workflow-evidence-guard.test.ts|147|削除可|同一Evidence再利用は製品呼出元のない旧Repositoryの観測であり、現行保存の再送検査とは別実装。旧経路を維持するための移設は不要。|src/control-server/workflow/integration-confirmation-evidence-workflow.ts:217; src/control-server/workflow/task-workflow-production-persistence.ts:93; tests/unit/awop-04-13-result-continuation.test.ts:1205: 静的照合
- CASE|tests/unit/awop-04-12-workflow-evidence-guard.test.ts|164|削除可|DB例外文字列と競合例外の区別は製品呼出元のない旧Repositoryの観測。現行入口への移設を削除条件とする必要はない。|src/control-server/workflow/integration-confirmation-evidence-workflow.ts:217; src/control-server/persistence/workflow-evidence-repository.ts:387: 静的照合
- CASE|tests/unit/awop-04-12-workflow-evidence-guard.test.ts|182|削除可|不正creatorやProxy例外は製品から呼ばれない旧Repositoryの返却行に対する観測であり、現行製品経路の観測ではない。|tests/unit/awop-04-12-workflow-evidence-guard.test.ts:183; src/control-server/workflow/integration-confirmation-evidence-workflow.ts:217: 静的照合
- CASE|tests/unit/awop-04-13-checkpoint-receipt.test.ts|75|残す|状態読取前の同一checkpoint鍵によるlockとPrismaが読めるscalar投影を通常PRで検査する。lock欠落やvoid結果への変更は並行Receiptの不整合や受信失敗につながる。実DB並行試験は通常PRで有効でない。|src/control-server/persistence/task-checkpoint-receipt-repository.ts:159; tests/integration/awop-04-13-checkpoint-receipt.test.ts:163; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-04-13-finalizer-continuation-jsonb.test.ts|340|残す|既存行を最初の読取で発見した逐次再送でcontinuation変更を拒否する。313行は最初の読取をnullに偽装しinsert競合後に再読取するため、既存行の直接分岐が誤って重複成功を返す故障を検出しない。|tests/unit/awop-04-13-finalizer-continuation-jsonb.test.ts:188; tests/unit/awop-04-13-finalizer-continuation-jsonb.test.ts:313; src/control-server/persistence/runner-finalizer-command-queue.ts:435: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|55|残す|承認Contract、所有transaction、提案順をadmissionへそのまま渡すことを通常PRで検査する。誤った対応や順序でImpactを作る故障に対し、台帳記載の実DB callback検査は通常PRで有効でない。|src/control-server/persistence/task-plan-workflow-admission.ts:50; tests/integration/awop-04-13-initial-plan-admission.test.ts:280; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|64|残す|admission例外が呼出元に伝播しなければPlanが部分確定し得る。実DB rollback検査は通常PRでは有効でなく、同じ伝播を通常入口で確認する固定代替は確認できない。|src/control-server/persistence/task-plan-workflow-admission.ts:68; tests/integration/awop-04-13-initial-plan-admission.test.ts:289; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|70|残す|replayedフラグをproducerへ渡す検査が失われると再送を新規admissionとして扱う故障を通常PRで拾えない。実DBの並行再送はDB有効化が必要。|src/control-server/persistence/task-plan-workflow-admission.ts:68; tests/integration/awop-04-13-initial-plan-admission.test.ts:312; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|184|残す|source欠落の拒否が壊れると認証済みSupervisor sourceなしでadmissionを開始し得る。265行はrequester等の不一致を検査するがsource欠落は含まず、実DB版は通常PRで有効でない。|tests/unit/awop-04-13-initial-plan-admission.test.ts:265; tests/integration/awop-04-13-initial-plan-admission.test.ts:298; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|293|残す|実producerによるImpact、Evidence、Conflict、Queue作成と再送時の位置維持を通常PRで検査する。実DB代替を通常PRで有効にしなければ、欠落や重複を通常検証で失う。|tests/unit/awop-04-13-initial-plan-admission.test.ts:293; tests/integration/awop-04-13-initial-plan-admission.test.ts:449; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|340|残す|repository入口でworkflowSourceを含む入力が閉じたPlan入力の検証を通りtransactionに到達することを検査する。誤ってsourceを未知フィールドとして拒否すると正当なPlanが停止し、実DB代替は通常PRで有効でない。|tests/unit/awop-04-13-initial-plan-admission.test.ts:340; src/control-server/persistence/task-plan-repository-storage.ts:944; tests/integration/awop-04-13-initial-plan-admission.test.ts:390: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|415|残す|確認済みCode Graph Evidenceと現行Baselineの関連付けからImpactとQueueを作り再送を収束させる。正当なEvidenceを拒否する故障に対する実DB代替は通常PRで有効でない。|tests/unit/awop-04-13-initial-plan-admission.test.ts:415; tests/integration/awop-04-13-initial-plan-admission.test.ts:371; tests/integration/awop-04-13-initial-plan-admission.test.ts:449: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|448|残す|確認済みsource Evidenceのdigest変更後に旧Impactを再利用しない。324行はproposalのsemantic内容を変更する別入力であり、DB代替は通常PRで有効でない。|tests/unit/awop-04-13-initial-plan-admission.test.ts:324; tests/integration/awop-04-13-initial-plan-admission.test.ts:477; src/control-server/persistence/task-plan-workflow-impact.ts:11: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|457|残す|最終Queue状態から読み直したsnapshot hashと保存Conflict Decisionを比較する。古い判定を受領時に使う故障の実DB代替は通常PRで有効でない。|tests/unit/awop-04-13-initial-plan-admission.test.ts:457; tests/integration/awop-04-13-initial-plan-admission.test.ts:468; requirements/07-conflict-and-gates.md:178: 静的照合
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|545|残す|保存されたImplementation EvidenceのExecutionが異なる場合にEvaluator発行を拒否し、Outboxを増やさない。実DBの同入力・rollback検査は通常PRで有効でない。|src/control-server/workflow/task-workflow-production-continuation.ts:392; tests/integration/awop-04-13-result-continuation.test.ts:283; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|884|残す|分類のないEvaluator失敗がResult・Evidence書込み後にcontinuationを中止し、例外によるrollbackを要求する。実DBによる同失敗の検証は通常PRで有効でなく、通常検証から拒否と中止の観測が消える。|tests/integration/awop-04-13-result-continuation.test.ts:440; tests/unit/awop-04-13-result-continuation.test.ts:919; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-04-13-result-continuation.test.ts|1241|残す|保存digestは期待値のままでsafeSummaryだけが変わった再送を拒否する。1205行のvalue変更は入力側の変更であり、この保存内容の不整合を検査しない。読取順のProxy観測だけでなく実データ破損時の拒否が残る。|tests/unit/awop-04-13-result-continuation.test.ts:1205; tests/unit/awop-04-13-result-continuation.test.ts:1250; src/control-server/workflow/task-workflow-production-persistence.ts:114: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|625|削除可|送信用serializerはControl Plane製品コードから呼ばれない。余分な所有者等の拒否と無更新は固定代替の登録入口テストが検査する。|tests/unit/awop-05-02-pairing.test.ts:625; src/control-server/pairing-exchange.ts:319; tests/unit/awop-05-02-runner-registration.test.ts:403: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|665|残す|実際に使う発行・再認証発行でstore障害を固定エラーに変換し内部詳細を出さない。単純exchange部分だけは旧経路だが、同宣言の発行側まで削除すると同じ直接検査が失われる。|src/control-server/pairing-exchange.ts:256; src/control-server/pairing-exchange.ts:268; src/control-server/persistence/runner-registration.ts:378; src/control-server/persistence/runner-registration.ts:406: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|737|削除可|storeの発行時DB例外は製品入口のexchangeでも固定エラーに変換され、665行がその発行経路を保持する。残りの不正clockはテスト注入値で、製品構成での固有の観測を確認できない。665行は削除候補だが本報告では残す判定。|tests/unit/awop-05-02-pairing.test.ts:665; src/control-server/pairing-exchange.ts:256; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:126: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|755|削除可|世代変更による登録拒否とRunner・コードのrollbackは固定代替555行が検査する。取得した内部rollback例外を別操作のtransaction失敗として再注入する部分は実呼出経路の入力ではなく、例外のprototype等も製品観測ではない。|tests/unit/awop-05-02-pairing.test.ts:555; tests/unit/awop-05-02-pairing.test.ts:755; src/control-server/persistence/pairing-code-store.ts:773: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|792|削除可|検査対象は単純consumeのtransaction内findUniqueを人工的に改変した経路で、製品登録・再認証は別のatomic consume経路を使う。実登録における別の新規検査をこの旧経路の削除条件にはしない。|src/control-server/persistence/pairing-code-store.ts:547; src/control-server/persistence/pairing-code-store.ts:657; src/control-server/persistence/pairing-code-store.ts:784; src/control-server/persistence/runner-registration.ts:290: 静的照合
- CASE|tests/unit/awop-05-02-runner-registration.test.ts|553|削除可|正常なexchange factoryの戻りunion外のstatusと投げるProxyは人工的な依存先戻り値。現実の発行store障害の固定エラー変換は固定代替521行が実factoryを通して検査する。|tests/unit/awop-05-02-runner-registration.test.ts:521; src/control-server/pairing-exchange.ts:268; src/control-server/persistence/runner-registration.ts:378: 静的照合
- CASE|tests/unit/awop-05-10-r6-c2-download-response-serialization.test.ts|78|残す|検証済み配布metadata全体を両Settings応答で保持する。47行はURLとunavailable状態だけであり、checksum、署名等の欠落を検出できない。|tests/unit/awop-05-10-r6-c2-download-response-serialization.test.ts:47; tests/unit/awop-05-10-r6-c2-download-response-serialization.test.ts:78; requirements/05-local-runner.md:66: 静的照合
- CASE|tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts|128|残す|ClaimのExecutionとSTART Outboxの識別子・Runner・Session・世代を揃える。実DB代替は通常PRで有効でなく、別Executionへの配送や不整合を通常検証で拾えなくなる。|tests/integration/awop-06-02-C1-command-outbox-transaction.test.ts:188; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:654; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts|265|残す|command欠落をtransaction開始前に拒否し部分Claimを防ぐ。252行は不正digestという別入力で、欠落分岐を検査しない。複数の製品呼出元のうち子Task経路は入力を渡すため、この入力の到達不能性は確認できない。|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts:157; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:625; tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts:252: 静的照合
- CASE|tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts|280|残す|STOPをClaim用STARTとして受理せずtransaction前に拒否する。252行は不正digestでありcommandKind分岐を検査しない。子Task経路からの入力の到達不能性は確認できない。|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts:163; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:625; tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts:252: 静的照合
- CASE|tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts|505|残す|成功応答喪失後の同一操作再送で同じReceiptを返し、Claim・Lease・Reservation・Execution・Outboxを増やさない。実DB代替は専用DB条件が必要で通常PRでは有効でない。|tests/integration/awop-06-03-same-task-concurrency.test.ts:1050; tests/integration/awop-06-03-same-task-concurrency.test.ts:1110; .github/workflows/ci.yml:35: 静的照合

## Findings

- 報告（未検証）: 旧台帳の移設条件をそのまま採用せず、製品から呼ばれない旧Evidence workflowと単純Pairing consumeを追跡した。これらの旧経路だけの観測は移設を要しない。
- 報告（未検証）: 通常PRのcheckはRUN_DATABASE_INTEGRATION=0で実行される。実DBテストに同じ観測があっても、その存在だけでは通常PRで実行されるunit testの固定代替にはならない。
- 報告（未検証）: 旧Evidence workflowについての削除可判定は、指定されたControl Planeのsrc、tests、scripts内で製品呼出元がないことに基づく。外部リポジトリや外部サービスは調査していない。

## Follow-up

- なし
