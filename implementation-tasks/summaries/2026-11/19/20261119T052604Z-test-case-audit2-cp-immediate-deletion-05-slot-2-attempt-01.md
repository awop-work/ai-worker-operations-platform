# test-case-audit2-cp-immediate-deletion-05 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-05
- Worker: slot-2
- Attempt: 1cac9b2a-d22b-4b31-886c-2ecc0a3482cc
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:26:04.301Z

## 実行結果

指定29宣言のうち28件を現状のまま削除可、1件を残すと判定した。削除可の多くは現行製品経路から呼ばれない旧評価関数の観測であり、前回台帳にあった移設を削除の条件にはしない。HEADは指定コミットと一致し、作業ツリーに差分はなかった。製品側の保証が十分に検査されているという判定ではない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADはe093d39b45979b5e05303a6bb7f6600b8e4b0c6f、作業ツリーはクリーン。読み取り専用調査のためテスト、DB、外部接続は実行していない。
- CASE|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts|86|削除可|新ExecutionとRunnerを返すのは旧評価関数の合成結果で、製品の再開を実行しない。同関数にsrc内の呼出元はない。|src/control-server/workflow/scope-expansion-resume.ts:778; src/control-server/task-assignment/cli-task-receipt-production.ts:1282: 確認
- CASE|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts|104|削除可|未取得・競合・別範囲に対するWAITINGは未使用の旧評価関数の返値で、実予約の受領や再開は検査しない。|src/control-server/workflow/scope-expansion-resume.ts:778; src/control-server/task-assignment/cli-task-receipt-production.ts:1282: 確認
- CASE|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts|142|削除可|Contract・Map・Conflictの各版不一致は未使用の旧評価関数の分類だけを検査し、現行の再確認経路には作用しない。|src/control-server/workflow/scope-expansion-resume.ts:817; src/control-server/workflow/task-workflow-production-continuation.ts:410: 確認
- CASE|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts|171|削除可|Offline待機とAdminへのエスカレーションは未使用の旧評価関数が返す計画であり、実RunnerやHuman Gateを動かさない。|src/control-server/workflow/scope-expansion-resume.ts:778; spec/requirements/07-conflict-and-gates.md:166: 確認
- CASE|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts|194|削除可|停止Execution ID欠落時の旧計画の理由コードのみを検査し、現行Checkpointの保存・受領を通らない。|src/control-server/workflow/scope-expansion-resume.ts:855; src/control-server/task-assignment/cli-task-receipt-production.ts:1282: 確認
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|131|削除可|疎配列・getterと257個の直接graph nodesを検査するが、製品はDBの依存行から密なedgesを組み立てる。大規模なedgesの実行可否はこのnodes入力では検査できない。|src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-state.ts:1134; src/control-server/workflow/parent-task-replan-waiting.ts:582: 確認
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|150|残す|実際に使われる範囲分割で、独立範囲を継続し依存範囲と子・親の依存を作る結果を通常テストで検査する。範囲の分類故障を検出できる。DB試験は継続範囲を確認するが、同一のdependentScopeを検証せず、通常CIではDB試験がskipされる。|src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-state.ts:1150; src/control-server/workflow/parent-task-replan-waiting.ts:655; tests/integration/awop-07-10-production/child-task-replan.test.ts:868; .github/workflows/ci.yml:33: 確認
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|185|削除可|明示的continuableScope・dependentScopeを親入力に渡す場合のみの観測。現行製品入力はscopeを渡して両範囲を計算し、明示値を渡さない。|src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-state.ts:1150; src/control-server/workflow/parent-task-replan-waiting.ts:529: 確認
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|227|削除可|製品が渡す入れ子stateと、製品が生成しない3種の別名入力の返値同等性だけを検査する。共通結果の正しさは検査せず、現行形式の処理は150が具体的な結果を観測する。|src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-state.ts:1156; tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:150: 確認
- CASE|tests/integration/awop-07-12-c0-remote-close-delete-orchestration.test.ts|116|削除可|Closeのみ発行しDeleteを計画する旧orchestratorの合成結果で、現行handoffを発行しない。同orchestratorにsrc内の呼出元はない。|src/control-server/workflow/finalizer/remote-close-delete-orchestration.ts:347; src/control-server/persistence/remote-cancel-handoff-repository.ts:342: 確認
- CASE|tests/integration/awop-07-12-c0-remote-close-delete-orchestration.test.ts|140|削除可|古いcontentIdentifierによる拒否とdispatchなしは未使用の旧orchestratorの観測で、現行handoffのガードを実行しない。|src/control-server/workflow/finalizer/remote-close-delete-orchestration.ts:347; src/control-server/persistence/cancel-review-repository.ts:638: 確認
- CASE|tests/integration/awop-07-12-c0-remote-close-delete-orchestration.test.ts|163|削除可|Snapshot・Repository・Task不一致は未使用の旧orchestratorを拒否させるだけ。旧unit 337はSnapshot不一致の重複だが、同じ旧関数を呼ぶため固定の製品代替とはみなさない。|src/control-server/workflow/finalizer/remote-close-delete-orchestration.ts:347; tests/unit/awop-07-12-remote-cancel-contracts.test.ts:337; src/control-server/persistence/remote-cancel-target-binding-repository.ts:92: 確認
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|242|削除可|確認結果から旧helperがRevert commandを合成する観測で、現行製品からcreateRevertRequestは呼ばれない。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1095; src/control-server/persistence/integrated-cancel-revert-readiness.ts:288: 確認
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|264|削除可|PR番号・URL・commitの一致を未使用の旧作成helperに与える試験で、現行bindingやdispatchの判定には作用しない。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1095; src/control-server/persistence/integrated-cancel-revert-readiness.ts:96: 確認
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|308|削除可|mock Finalizerの不正receiptと例外の秘匿は未使用の旧作成helper内のエラー変換を検査する。現行transportの応答処理を通らない。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1095; src/control-server/runner-transport/remote-cancel-transport.ts:250: 確認
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|338|削除可|直接base branch revertという旧helper固有の入力を拒否するだけで、現行の操作選択・handoffを実行しない。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1095; src/control-server/persistence/cancel-review-repository.ts:691: 確認
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|356|削除可|scalarのCONFIRMED主張を未使用の旧作成helperが拒否する観測。現行の確認判定は別経路で行われる。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1095; src/control-server/persistence/integrated-cancel-revert-readiness.ts:312: 確認
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|374|削除可|未確認・確認済みの予約状態は旧メモリ評価関数の返値で、実DBの終端化・解放を実行しない。同関数に製品側の外部呼出元はない。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1232; src/control-server/persistence/integrated-cancel-revert-readiness.ts:288: 確認
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|431|削除可|不足・不一致の確認証拠に対するHELDは旧メモリ評価関数の返値であり、現行DB状態を検証しない。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1232; src/control-server/persistence/integrated-cancel-revert-readiness.ts:312: 確認
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|464|削除可|元統合のtarget branch不一致を未使用の旧作成helperに渡し、mock dispatchなしを確認する。現行bindingへの入力ではない。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1095; src/control-server/persistence/integrated-cancel-revert-readiness.ts:96: 確認
- CASE|tests/integration/awop-07-12-c1-revert-request-terminal.test.ts|495|削除可|ProxyがSnapshot不一致に見せかける例外を投げる旧helper固有の入力で、現行製品の取得経路には渡らない。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1095; tests/integration/awop-07-12-c1-revert-request-terminal.test.ts:497: 確認
- CASE|tests/integration/awop-07-12-c2-remote-stale-fault-tests.test.ts|173|削除可|旧C0 commandと旧Result分類の合成値を接続するのみで、実handoffや予約を変更しない。両関数に製品側の呼出元はない。|src/control-server/workflow/finalizer/remote-close-delete-orchestration.ts:347; src/control-server/workflow/finalizer/remote-cancel-result-reconcile.ts:683: 確認
- CASE|tests/integration/awop-07-12-c2-remote-stale-fault-tests.test.ts|191|削除可|両Remote状態によるeligibleフラグは未使用の旧判定関数の返値で、現行DBの終端取引を実行しない。|src/control-server/workflow/finalizer/remote-cancel-result-reconcile.ts:621; src/control-server/persistence/remote-cancel-handoff-authority.ts:473: 確認
- CASE|tests/integration/awop-07-12-c2-remote-stale-fault-tests.test.ts|242|削除可|stale・duplicate・逆順と再送抑止は未使用の旧Result関数の分類。実Remote再送の有無を観測しない。R6は現行入口でstale拒否とduplicate受理を検査するが、逆順の完全な代替とは断定しない。|src/control-server/workflow/finalizer/remote-cancel-result-reconcile.ts:683; tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:314: 確認
- CASE|tests/integration/awop-07-12-c2-remote-stale-fault-tests.test.ts|302|削除可|LOSTとCLOSEDを旧Result関数に直接渡し、再発行しないという返値を確認するだけで通知喪失後の実照会・dispatchを実行しない。|src/control-server/workflow/finalizer/remote-cancel-result-reconcile.ts:683; tests/integration/awop-07-12-c2-remote-stale-fault-tests.test.ts:302: 確認
- CASE|tests/integration/awop-07-12-c2-remote-stale-fault-tests.test.ts|317|削除可|OPEN・MERGED・PRESENTの旧分類は未使用関数の返値で、後続の永続証拠や終端取引を操作しない。|src/control-server/workflow/finalizer/remote-cancel-result-reconcile.ts:683; src/control-server/persistence/remote-cancel-handoff-authority.ts:473: 確認
- CASE|tests/integration/awop-07-12-c2-remote-stale-fault-tests.test.ts|333|削除可|認証失効を旧Result分類関数の入力として与えるだけで、Runner認証や現行handoffを通らない。|src/control-server/workflow/finalizer/remote-cancel-result-reconcile.ts:683; src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:138: 確認
- CASE|tests/integration/awop-07-12-c2-remote-stale-fault-tests.test.ts|344|削除可|CANCELED・OFFLINEを旧recovery評価関数に直接渡す合成結果で、実Queueや受領・stale Resultを操作しない。同関数にsrc内の呼出元はない。|src/control-server/task-assignment/cancel-offline-race-recovery.ts:1022; tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:96: 確認
- CASE|tests/integration/awop-07-12-c2-remote-stale-fault-tests.test.ts|367|削除可|PENDING bindingのCANCELINGと未解放は未使用の旧Revert評価関数の返値で、実予約の状態を検証しない。候補374も同じ旧関数を使うため固定の製品代替とはみなさない。|src/control-server/workflow/finalizer/revert-request-terminal.ts:1232; tests/integration/awop-07-12-c1-revert-request-terminal.test.ts:374; src/control-server/persistence/integrated-cancel-revert-readiness.ts:288: 確認
- 実行入口の静的確認: 通常CIはRUN_DATABASE_INTEGRATION=0でnpm run checkを実行する。.github/actions/run-product-database-gates/action.yml:43,62-69は親再計画DB試験と対象Remote旧試験、R4・R6を製品DB gateに列挙する。scripts/quality/run-compiled-tests.ts:71は通常実行時にDB gateを除外できる。

## Findings

- 報告（未検証）: 前回台帳の移設条件は製品の保証に関する課題を示すが、旧helperの返値を残しても現行製品の故障は検出できない。対象の旧helperについてsrc内の呼出元を検索し、現行経路との違いを確認した。
- 報告（未検証）: 親Task再計画の150行は現行の純粋関数を製品が呼ぶため、旧helper群とは異なる。DB試験の代替範囲と通常CIでの実行条件に差がある。

## Follow-up

- なし
