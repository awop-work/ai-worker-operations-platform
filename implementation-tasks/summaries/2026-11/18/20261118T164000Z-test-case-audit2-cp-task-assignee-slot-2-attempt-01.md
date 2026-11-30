# test-case-audit2-cp-task-assignee 実行Summary

- Task: test-case-audit2-cp-task-assignee
- Worker: slot-2
- Attempt: fa32190b-7096-484b-bfbb-13e4cd99413c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-18T16:40:00.493Z

## 実行結果

固定リビジョン e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定15宣言を判定した。残す4件、削除可10件、統合後削除可1件。判定は製品経路と限定した近接テストの照合に基づく。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/control-server/task-assignment/queue/queue-admission.test.ts|31|統合後削除可|ProjectのRunnable Queueが上限に達すると投入を拒否し、安定した理由と再試行時刻が必要。実DBテストはProject拒否コードと無書込みを確認し、service拒否では時刻も確認するが、Project拒否の時刻は確認していない。削除前に同テストのProject拒否でretryAtを明示的に確認する。|requirements/06-task-assignment.md:43、src/control-server/task-assignment/queue/queue-admission.ts:559、tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:539、tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:587: 統合後削除可
- CASE|tests/unit/control-server/task-assignment/queue/queue-admission.test.ts|54|削除可|プロセス内controllerの複数資源予約とreleaseを検査するが、指定範囲のsrcではcontrollerに製品呼出元がない。実際の受領はDB上の使用量とtransactionで制御し、並行受領テストが成功側の全資源と拒否側の状態を確認する。|src/control-server/task-assignment/queue/queue-admission.ts:627、src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:153、tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:603: 削除可
- CASE|tests/unit/control-server/task-assignment/queue/queue-admission.test.ts|85|残す|投入対象のProjectまたはserviceの上限設定が欠落すると、計測値を仮定せず非再試行の設定不備として拒否する必要がある。claim側のポリシー自体の省略テストとは異なり、存在するポリシー内の対象dimension欠落を通る。|src/control-server/task-assignment/queue/queue-admission.ts:544、src/control-server/task-assignment/queue/queue-repository-operations.ts:637、tests/unit/control-server/task-assignment/queue/claim-reservation-admission.test.ts:359: 残す
- CASE|tests/unit/control-server/task-assignment/queue/queue-admission.test.ts|109,123,175,196,219|削除可|これらは未使用のプロセス内controllerの安全容量、複数unit、インスタンス分離、メソッド差替えを主に検査する。123のevaluateAdmissionのSAFETY分岐も、指定範囲の製品呼出元はQueue投入と受領のHEAVY経路であり、安全処理は別の永続Queueで実行される。実製品の安全操作維持は安全Queueの製品経路テストで検証される。|src/control-server/task-assignment/queue/queue-admission.ts:527、src/control-server/task-assignment/queue/queue-admission.ts:627、src/control-server/task-assignment/queue/queue-repository.ts:866、tests/integration/awop-06-09-r4-safety-product-paths.test.ts:1247、requirements/05-local-runner.md:90: 削除可
- CASE|tests/unit/control-server/task-assignment/queue/queue-admission.test.ts|143|残す|受領時に他の資源に余裕があってもExecutionのProject上限だけが尽きていれば拒否する。これが壊れると実行枠を超えて受領する。近接の並行受領テストはCLAIM上限で拒否するため、この資源固有の判定の代替にはならない。|src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:185、src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:233、src/control-server/task-assignment/queue/queue-admission.ts:448、tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:629: 残す
- CASE|tests/unit/control-server/task-assignment/queue/claim-reservation-admission.test.ts|316|残す|ProjectのCLAIM使用量が上限に達した受領で、Project理由と再試行時刻を返し、受領関連書込み前に拒否する。近接の実DB並行テストはservice上限を対象とするため、Project側の受領拒否の代替ではない。|requirements/06-task-assignment.md:43、src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:531、tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:603: 残す
- CASE|tests/unit/control-server/task-assignment/queue/claim-reservation-admission.test.ts|335|削除可|容量内の受領で全資源を作成する成功経路を、固定されたdoubleの書込み順で検査する。実DBの並行受領テストは成功側のClaim、Lease、Reservation、Execution、OutboxとTask・Queue状態を確認するため、製品上の成立を代替できる。|src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:153、tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:603、tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:633: 削除可
- CASE|tests/unit/control-server/task-assignment/queue/claim-reservation-admission.test.ts|359|残す|durable Prisma clientで受領ポリシーが省略された場合にfail closedする。これが壊れると容量判定なしで受領し得る。dimension欠落を直接評価する85行のテストでは、durable clientでポリシー自体がない分岐を代替できない。|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:394、src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:432、tests/unit/control-server/task-assignment/queue/queue-admission.test.ts:85: 残す
- CASE|tests/unit/control-server/task-assignment/queue/claim-reservation-admission.test.ts|378|削除可|副作用のあるgetterとDateの差替えによる読取順序を固定するケースであり、通常のadmission判定が生成する値とは異なる。製品上必要な理由コードと再試行時刻の伝播は実DBの受領拒否テストで確認できる。|src/control-server/task-assignment/queue/queue-admission.ts:464、src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-contract.ts:90、tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:627: 削除可
- CASE|tests/unit/control-server/task-assignment/queue/queue-admission-health.test.ts|10|削除可|設定済み診断の固定フラグを検査するが、指定範囲のsrcにこの診断関数の呼出元はなく、公開healthは別の関数を使う。現行製品経路の障害を観測するテストではない。|src/control-server/health.ts:19、src/control-server/health.ts:32: 削除可
- CASE|tests/unit/control-server/task-assignment/queue/queue-admission-health.test.ts|23|削除可|admission拒否からdisabled-state理由への変換を検査するが、指定範囲のsrcに変換関数の呼出元はない。現在の受領拒否は別の経路でエラーを扱い、未接続adapterの変換不具合は現行製品で観測されない。|src/control-server/task-assignment/eligibility-reasons-contract.ts:531、src/control-server/task-assignment/web-self-task-receipt.ts:58: 削除可

## Findings

- 報告（未検証）: 指定された15宣言をそれぞれ1回ずつ判定した。削除可は現行の指定読取範囲で確認できた製品経路に基づく。
- 報告（未検証）: 指定された tests/task-assignment/task-assignment-api.test.ts と tests/task-assignment/receipt-api.test.ts は固定リビジョンの作業ツリーに存在しなかった。代わりに指定範囲内の製品コードと近接するintegrationテストを照合した。
- 報告（未検証）: テストは実行していない。実DB integrationテストには専用DBと明示的な有効化が必要であり、今回の契約は隔離環境の準備なしの実行を禁じている。

## Follow-up

- なし
