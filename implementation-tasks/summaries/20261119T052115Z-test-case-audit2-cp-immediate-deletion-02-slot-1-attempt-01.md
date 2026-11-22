# test-case-audit2-cp-immediate-deletion-02 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-02
- Worker: slot-1
- Attempt: 90cbc4bf-9ef5-42ce-86ec-15045f64da97
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:21:15.934Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認し、指定18宣言を報告した。10件は残す、8件は代替の同等性または製品経路の証拠が不足して未判定とした。現状のまま削除可と確認できたケースはない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEAD は指定コミットと一致し、作業ツリーに変更は表示されなかった。
- 台帳、指定テスト、近接テスト、実装および CI 定義の静的照合: 読み取り専用で実施。テスト、DB、外部サービスは実行・接続していない。
- CASE|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts|81|残す|DB有効時にこのファイル固有のURL検査が失敗すると接続準備とDBケースがskipされる。assertionを除くと単独実行時に設定不良を成功扱いできる。|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts:32,55,81,284; .github/actions/run-workflow-database-gates/action.yml:33: 静的照合
- CASE|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts|179|未判定|正常提案と逐次重複拒否を実Gateで観測する。単体137はGateを注入し、R6は予約Repositoryを直接呼ぶため同じ入口ではない。現行入口で同条件を検査する固定の代替を確認できなかった。|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts:179; tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:137; tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:382; .github/actions/run-workflow-database-gates/action.yml:33: 静的照合
- CASE|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts|203|未判定|古い版と権限無効の拒否を観測する。284行も両条件を検査するが今回の削除候補であり、同時削除後に同じ入口・条件が残るかを確認できなかった。|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts:203,615,645; tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:180; .github/actions/run-workflow-database-gates/action.yml:33: 静的照合
- CASE|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts|263|未判定|executionId付き提案の拒否は単体224行にもあるが、指定ケースの手動DB Gateと単体テストは同一実行入口ではない。現行の製品入口における直接Execution拒否の固定代替も確認できなかった。|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:224; src/control-server/workflow/worker-launch-gate.ts:720; .github/actions/run-workflow-database-gates/action.yml:33; .github/workflows/ci.yml:33: 静的照合
- CASE|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts|284|未判定|永続状態を読み、並行・逐次重複に加え権限失効、古い版、Claim解除、Project越境を拒否する。R6の予約競合はこれらの状態読取を通らず、各観測を同じ入口で担う固定代替を確認できなかった。|tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts:594,615,645,654,672; tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:419; .github/actions/run-workflow-database-gates/action.yml:33: 静的照合
- CASE|tests/integration/awop-04-03-r4-durable-proposal-reservation.test.ts|330|残す|DB有効時にこのファイルの設定検査が不正なら準備がreturnし、後続のDB検査がskipされる。assertionの除去は単独Gateで設定不良を成功扱いにする。|tests/integration/awop-04-03-r4-durable-proposal-reservation.test.ts:20,317,330,336; .github/actions/run-workflow-database-gates/action.yml:42: 静的照合
- CASE|tests/integration/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts|491|残す|このGate固有の127.0.0.1、port、public schema等の設定条件を満たさない場合、後続がskipされる。設定assertionを除くとGate単独で不正設定を失敗と認識できない。|tests/integration/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts:22,30,472,491,499; .github/actions/run-workflow-database-gates/action.yml:49: 静的照合
- CASE|tests/integration/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts|499|未判定|再生成したSupervisor間の並行・逐次再送に加え、DB上の権限失効後の再読取を確認する。R6は同じ予約Repositoryの競合を検査するがSupervisor組立と権限再読取を通らず、同条件の固定代替を確認できなかった。|tests/integration/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts:499,545,590,601; tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:419; src/control-server/request/supervisor/requester-runner-supervisor.ts:184,253: 静的照合
- CASE|tests/integration/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts|625|未判定|fresh snapshot読取例外時の拒否とGate・handoff未呼出をSupervisor組立経由で確認する。単体の失敗検査はあるが、このDB Gateと同一入口での代替および現行製品経路の必要性を確認できなかった。|tests/integration/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts:625,646,661; tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:301; src/control-server/request/supervisor/requester-runner-supervisor.ts:184,253; .github/actions/run-workflow-database-gates/action.yml:49: 静的照合
- CASE|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts|301|残す|不正なDB設定では準備がreturnし、handoff整合性のDBケースがskipされる。このファイル単独のGateで設定不良を失敗させる観測が必要。|tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:17,291,301,307; .github/actions/run-workflow-database-gates/action.yml:57: 静的照合
- CASE|tests/integration/awop-04-03-r7-reserved-reconciliation.test.ts|425|残す|不正なDB設定では準備がreturnし、再起動後の予約収束テストがskipされる。このファイル単独のGateで設定不良を失敗させる観測が必要。|tests/integration/awop-04-03-r7-reserved-reconciliation.test.ts:10,415,425,431; .github/actions/run-workflow-database-gates/action.yml:65: 静的照合
- CASE|tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts|74|残す|DBを有効にしてもURLが不正なら後続のPlan保存テストはskipされる。単独実行時の設定不良を失敗させるassertionを削除すると実DB検査なしで成功し得る。|tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts:17,20,74,80; .github/workflows/ci.yml:33: 静的照合
- CASE|tests/integration/awop-04-04-d1/explore-accept-next-action.test.ts|577|残す|DB有効時にloopback専用DBの設定が無効なら準備はreturnしDBケースがskipされる。このファイルの単独実行で設定不良を成功にしない観測が必要。|tests/integration/awop-04-04-d1/explore-accept-next-action.test.ts:42,45,563,577,960; .github/workflows/ci.yml:33: 静的照合
- CASE|tests/integration/awop-04-04-d1/explore-accept-next-action.test.ts|901|未判定|注入transactionでEvidence一件、Implementation Task、DONE条件を確認する。単体380行は同じ正常経路で二件、実DB960行も二件を確認するが、一件入力と同じ観測の固定代替および通常PRでの入口同等性を確認できなかった。|tests/integration/awop-04-04-d1/explore-accept-next-action.test.ts:901,960; tests/unit/awop-04-04-d1-explore-accept-next-action.test.ts:380; .github/workflows/ci.yml:33,135: 静的照合
- CASE|tests/integration/awop-04-05/worker-contract.test.ts|258|残す|解除済Claimと期限ちょうどのLeaseは単体175行にもあるが、Claim欠落の入力拒否はこのケースにある。欠落を許す退行はCommand生成の境界を損なうため、同入力の固定代替確認または追加assertionが必要。Mock Runner呼出回数自体はローカルhelperの順序による。|tests/integration/awop-04-05/worker-contract.test.ts:235,258; tests/unit/awop-04-05-d0-implementation-command-contract.test.ts:175; src/control-server/workflow/implementation-worker-command/implementation-worker-command-contract.ts:710,723: 静的照合
- CASE|tests/integration/awop-04-05/worker-contract.test.ts|303|残す|契約外execution scopeは単体214行で検査されるが、別ProjectのWorktree拒否はその単体ケースにない。Project不一致を許すと別Projectの作業場所をCommandに結び付け得る。|tests/integration/awop-04-05/worker-contract.test.ts:303; tests/unit/awop-04-05-d0-implementation-command-contract.test.ts:185,214; src/control-server/workflow/implementation-worker-command/implementation-worker-command-contract.ts:606,617,685: 静的照合
- CASE|tests/integration/awop-04-05/worker-contract.test.ts|379|未判定|古いExecutionとの比較はテスト内helperであり製品受理を実行しない。Result内部のExecution不一致は単体198行にもあるが、同一の旧Result入力と現行受理経路での副作用なしを固定代替が検査するか確認できなかった。|tests/integration/awop-04-05/worker-contract.test.ts:243,379; tests/unit/awop-04-05-d1-implementation-result-proposals.test.ts:198; src/control-server/workflow/task-workflow-production-continuation.ts:586: 静的照合
- CASE|tests/integration/awop-04-09-finalizer-mock-runner-contract.test.ts|297|残す|期待外contentのRunner結果を専用理由でWAITINGとしCommit再試行を禁止する。単体237行のsnapshot不一致は別分岐であり、この観測を失うと意図しない差分の扱いの退行を検出できない。|tests/integration/awop-04-09-finalizer-mock-runner-contract.test.ts:297,312; tests/unit/awop-04-09-d1-commit-result-reconcile.test.ts:237; src/control-server/workflow/finalizer/finalizer-commit-result-reconcile.ts:470,488,499: 静的照合

## Findings

- 報告（未検証）: 観測事実: 通常PRのcheckはRUN_DATABASE_INTEGRATION=0で実行され、指定のD2・R4〜R7は別の手動workflow DB Gateでも指定されている。実行入口をまたぐ代替は、そのまま同等とは扱えない。
- 報告（未検証）: 提案: 未判定ケースは、同時削除候補を除いた代替の入力・assertion・実行入口を追加照合してから決める。残すとしたケースを削除する場合は、それぞれ記載した設定不良や製品境界の観測を先に確保する。
- 報告（未検証）: 未解決: 指定された要件ディレクトリとの個別要件照合と、未判定ケースの現行製品入口からDB mutationまでの網羅的追跡は完了していない。したがって、未判定を削除可と推定してはならない。

## Follow-up

- 未判定8件について、要件と現行製品経路、削除対象外の代替テスト、および各CI入口を引き続き照合する。
