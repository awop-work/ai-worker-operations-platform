# test-case-audit2-cp-immediate-deletion-10 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-10
- Worker: slot-3
- Attempt: c09d6de8-9b57-4657-b712-c6bf5d1c6a2f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:31:49.333Z

## 実行結果

指定コミットがHEADであることを確認し、対象30宣言の本体と旧台帳を調査した。旧Worker起動・再照合のテスト専用経路など14宣言は削除可、6宣言は残すと判断した。残る10宣言は、本番の呼出経路または通常検証での固定代替を十分に照合できず未判定とした。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git cat-file -t e093d39b45979b5e05303a6bb7f6600b8e4b0c6f; git status --short: HEADは指定コミット。作業ツリーに変更なし。テスト、DB操作、外部接続は実行していない。
- CASE|tests/unit/awop-03-08-reapproval.test.ts|48|未判定|入力エラーのfield付きmessageを実際のAPIが公開するか、既存入口テストで同じ観測があるか未確認。未知コードとProxyの検査だけでは宣言全体を判断できない|tests/unit/awop-03-08-reapproval.test.ts:48; src/control-server/request/reapproval.ts:164; src/control-server/request/request-api.ts:763: 未判定
- CASE|tests/unit/awop-03-08-reapproval.test.ts|275|削除可|同一IDと異なるTaskの衝突はテスト用in-memory portの振る舞い。製品用Prisma portの既存行比較は固定代替297で確認しており、テスト用実装固有の衝突判定は製品観測ではない|tests/unit/awop-03-08-reapproval.test.ts:275,297; src/control-server/request/reapproval-default-ports.ts:90,187; .github/workflows/ci.yml:33: 削除可
- CASE|tests/unit/awop-03-08-reapproval.test.ts|576|残す|同一時刻・同一操作の再送でVersionが増えないことを確認する。610はイベント数を確認するがVersion数を確認せず、重複版の作成を見逃す|tests/unit/awop-03-08-reapproval.test.ts:576,607,610,645; src/control-server/request/reapproval.ts:171; .github/workflows/ci.yml:33: 残す
- CASE|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts|89|残す|全表示状態と全内部工程の語彙が欠落すると保存値や遷移を扱えなくなる。120と139は一部の値しか試さず、全配列の欠落を検出できない|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts:89,120,139; src/control-server/task-assignment/task-state-contract.ts:16,36; .github/workflows/ci.yml:33: 残す
- CASE|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts|179|未判定|TaskとExecutionの独立した状態・工程の保存や履歴関連の欠落を静的に検知する。既存DB試験が各対象を同等に保存・読戻しするか未確認|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts:179; tests/integration/awop-04-01-R1-task-lifecycle-mutation.test.ts:383; src/control-server/task-assignment/task-state-repository.ts:1172: 未判定
- CASE|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts|193|残す|既存Taskへの空配列defaultやJSON配列制約の欠落を検知する。通常のDONE検証だけでは旧データのdefaultとDB制約を確認できず、同じ移行条件を検証する固定代替は未確認|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts:193; prisma/migrations/00000000000045_awop_10_08_c0_required_artifacts/migration.sql:1; tests/integration/awop-04-01-R1-task-lifecycle-mutation.test.ts:569; .github/workflows/ci.yml:33: 残す
- CASE|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts|211|残す|履歴のProject付き関連と連番制約の欠落を静的に検知する。既存の状態変更成功だけでは別Project参照や重複連番の制約を確認できず、同条件の固定代替は未確認|tests/unit/awop-04-01-D0-task-state-process-contract.test.ts:211; tests/unit/awop-04-01-D1-transition-guard-history.test.ts:207; tests/integration/awop-04-01-R1-task-lifecycle-mutation.test.ts:383; .github/workflows/ci.yml:33: 残す
- CASE|tests/unit/awop-04-01-D2-waiting-done-lifecycle.test.ts|248|残す|永続JSONとして到達可能な257要素のrequiredArtifactsを拒否する観測がある。230は不正な要素や数値を試すが長さ上限を試さず、長大な要件配列によるDONE判定の回帰を検出できない|tests/unit/awop-04-01-D2-waiting-done-lifecycle.test.ts:230,248,261; src/control-server/task-assignment/task-state-repository.ts:1031,1041; src/control-server/task-assignment/task-state-lifecycle.ts:799; .github/workflows/ci.yml:33: 残す
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|210|未判定|ロック取得失敗時の作業拒否を通常テストで確認するが、withActiveControllerを呼ぶ再起動経路が現行本番で到達可能か、同等の固定代替があるか未確認|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:210; src/control-server/workflow/active-controller.ts:84; src/control-server/workflow/controller-restart-reconciliation.ts:448; .github/workflows/ci.yml:33: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|475,495|未判定|不正な時刻・識別子を永続読取前に拒否する。製品入口がこれらの不正値を渡し得るかと、同じ拒否を観測する既存テストを確認できていない|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:475,495; src/control-server/workflow/active-controller.ts:84: 未判定
- CASE|tests/unit/awop-04-02-D2-worker-launch-restart-reconcile.test.ts|31,509|削除可|createControllerRestartReconciliationのメモリfenceとその失敗・再試行を観測するが、src内に同factoryの呼出元はなく、現行本番の復旧状態を変更しない。509の対象選択も同factory内の使用である|tests/unit/awop-04-02-D2-worker-launch-restart-reconcile.test.ts:31,509; src/control-server/workflow/controller-restart-reconciliation.ts:340,535,682; .github/workflows/ci.yml:33: 削除可
- CASE|tests/unit/awop-04-02-D2-worker-launch-restart-reconcile.test.ts|168,186,209,221,252,276,307,330,377,483|削除可|各宣言はevaluateWorkerLaunchGateまたはlaunchWorkerの旧合成入力と副作用を検査する。src内でこれらの呼出は同ファイル内のwrapperとfactoryに限られ、そのfactoryにも製品呼出元が見つからないため、この観測は現行製品経路の失敗を検出しない|tests/unit/awop-04-02-D2-worker-launch-restart-reconcile.test.ts:168,186,209,221,252,276,307,330,377,483; src/control-server/workflow/worker-launch-gate.ts:666,698,819,876; .github/workflows/ci.yml:33: 削除可
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|45,65,84,106,196|未判定|RequesterまたはClaim担当者の選択、Claim欠落・失効、ProjectやBinding不一致を検査する。selectSupervisorRunnerはrunner-selectionおよびSupervisor構成から参照されるが、それぞれの現行本番到達性と固定代替を確認できていない|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:45,65,84,106,196; src/control-server/request/supervisor/supervisor-routing.ts:300; src/control-server/task-assignment/runner-selection/runner-selection.ts:507; src/control-server/request/supervisor/requester-runner-supervisor.ts:199: 未判定
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|127|残す|異なるProjectまたは古いRequest VersionのProposalを拒否する。同期・非同期validatorは共通のvalidateParsedProposalを通り、本番の結果受領でも非同期版を使用するため、この拒否の回帰は製品に影響する。同じ入力と観測の固定代替は未確認|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:127; src/control-server/request/supervisor/supervisor-proposal-validation.ts:362,393,408,439; src/control-server/request/request-intake-result-ingress.ts:393; .github/workflows/ci.yml:33: 残す
- CASE|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts|160|残す|許可Repository外のContract Draftを拒否する。同期・非同期validatorは共通の判定を通り、本番の結果受領でも非同期版を使用する。同じ範囲外入力と拒否codeを確認する固定代替は未確認|tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:160,175,192; src/control-server/request/supervisor/supervisor-proposal-validation.ts:393,439; src/control-server/request/request-intake-result-ingress.ts:393; .github/workflows/ci.yml:33: 残す

## Findings

- 報告（未検証）: 旧台帳の移設条件は、現時点で代替が存在する証拠としては扱っていない。
- 報告（未検証）: 削除可とした旧Worker起動・再照合テストは、現行製品の同等機能が十分に検証されているという結論を意味しない。
- 報告（未検証）: 未判定項目は、必要な本番呼出経路または既存代替との照合が不足している。

## Follow-up

- 未判定10宣言について、現在のproduction compositionからの到達性、既存テストの入力・assertion、CI実行入口を照合する。
