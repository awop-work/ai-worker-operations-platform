# test-case-audit2-cp-immediate-deletion-19 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-19
- Worker: slot-2
- Attempt: 8b2086fe-0614-441a-adaa-b7b680d319e3
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:41:39.686Z

## 実行結果

固定コミットを確認し、指定された28宣言を静的に調査した。判定に必要な製品経路または固定の代替を確認しきれなかったものは未判定とした。ファイル変更、テスト実行、DB操作、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f
- 静的照合: CASE|tests/unit/awop-08-03-change-set-draft.test.ts|128|残す|読取不能FileのentryKind・mode・objectIdの欠落を検出する。同一入力の72行はNodeを3項目に射影しており、これらを検査しない。|tests/unit/awop-08-03-change-set-draft.test.ts:88,128,143; src/control-server/analysis/change-set-draft.ts:650
- 静的照合: CASE|tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts|89|残す|claim後の再試行と条件付き失効の順序で、先行claimの失効または後続claimの保護が壊れる故障を検出する。近い実DB競合は通常PRのcheckでは実行されず、同じ入口の代替が未確認。|tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:89; tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts:501; .github/workflows/ci.yml:33,152,189; .github/actions/run-product-database-gates/action.yml:135
- 静的照合: CASE|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts|52|未判定|Proxyの読取順は製品観測ではないが、client・factory・clock・TTLの不正設定拒否が製品構成から到達可能か、同等の固定代替があるかを確認しきれていない。|tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:52; src/control-server/persistence/analysis-binding-repository-store.ts:162; src/control-server/runner/initial-analysis-production-transport.ts:59
- 静的照合: CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|202|未判定|取得済み共有オブジェクトを変更するテストで、DBの認可失効そのものは再現しない。製品のread結果が待機中に同様に変異し得るか、および実際の失効を後続のissueで確実に検出するかを確認しきれていない。|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:202; src/control-server/analysis/initial-analysis.ts:956,989; src/control-server/persistence/repository-runner-binding.ts:608,626; src/control-server/persistence/analysis-binding-repository-store.ts:251
- 静的照合: CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|245|未判定|不正claimで配送しない観測はあるが、列挙した不正状態・versionが実repositoryの戻り値として到達し得るかを確認しきれていない。Proxyやaccessor単独では保持根拠にならない。|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:245; src/control-server/analysis/initial-analysis.ts:824,842; src/control-server/persistence/analysis-binding-repository-store.ts:162
- 静的照合: CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|439|未判定|認可portがALLOWEDでrunnerId欠落または不正値を返したとき配送しない。正規の認可portからその戻り値が生じ得るかと、同じ入力を扱う固定代替を確認しきれていない。|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:429,439; src/control-server/analysis/initial-analysis.ts:934,951
- 静的照合: CASE|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts|569|未判定|SAFE_STOP時に旧式portのinvalidateを呼ぶことを確認するが、fixtureはclaimDelegationを持たない。現行製品構成でこのfallbackが使われるか、呼出元の確認が不足している。|tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:106,569; src/control-server/analysis/initial-analysis.ts:810,824; src/control-server/runner/initial-analysis-production-transport.ts:59
- 静的照合: CASE|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts|289|未判定|INCREMENTALのRENAMEとpreviousPathの保持を確認する。対象helperの現行製品呼出しでこのAnalyzer入力が到達するか、同じ出力を通常PRで確認する固定代替があるか未確認。|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:289; src/control-server/analysis/change-set-draft.ts:650,696; tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:452
- 静的照合: CASE|tests/unit/awop-08-05-impact-map-contract.test.ts|276|未判定|nullのcontextに対する失敗コードを確認する。freeze自体の必要性は確認できないが、現行呼出元にnullが到達するか、同一入力の固定代替があるか未確認。285行は別入力。|tests/unit/awop-08-05-impact-map-contract.test.ts:276,285; src/control-server/analysis/impact-map-contract.ts:538; src/control-server/analysis/supervisor-impact-draft.ts:141
- 静的照合: CASE|tests/unit/awop-08-05-supervisor-impact-draft.test.ts|84|残す|Supervisor用の変換でProject、Task、関連Nodeを取り違える故障を検出する。continuation側は変換成功と別フィールドを確認するが、これらの値を明示的に比較しない。|tests/unit/awop-08-05-supervisor-impact-draft.test.ts:84; src/control-server/analysis/supervisor-impact-draft.ts:141; tests/unit/awop-04-13-result-continuation.test.ts:1474
- 静的照合: CASE|tests/unit/awop-08-05-supervisor-impact-draft.test.ts|100|未判定|共通parser側に同じNode順序とserver所有ID拒否がある。Supervisorラッパーの変換結果を利用する現行製品経路と、変換失敗が実際の観測を変えるかを確認しきれていない。|tests/unit/awop-08-05-supervisor-impact-draft.test.ts:100; tests/unit/awop-08-05-impact-map-contract.test.ts:135; src/control-server/analysis/supervisor-impact-draft.ts:164
- 静的照合: CASE|tests/unit/awop-08-05-supervisor-impact-draft.test.ts|108|削除可|同じ範囲外既存Nodeは固定のcontinuationテストがSupervisor変換経由で拒否と保存なしを確認し、ingress側も同じ条件の安全な拒否を確認する。|tests/unit/awop-08-05-supervisor-impact-draft.test.ts:108; tests/unit/awop-04-13-result-continuation.test.ts:1489; tests/integration/awop-08-05-supervisor-impact-draft.test.ts:142; src/control-server/analysis/supervisor-impact-draft.ts:205
- 静的照合: CASE|tests/unit/awop-08-05-supervisor-impact-draft.test.ts|143|未判定|null入力の失敗と固定messageを確認する。freezeの有無は保存可否を示さないが、nullが製品入口に到達するか、messageが利用者に伝わるかを確認しきれていない。|tests/unit/awop-08-05-supervisor-impact-draft.test.ts:129,143; src/control-server/analysis/supervisor-impact-draft.ts:141; src/control-server/persistence/task-impact-workflow-prisma.ts:463
- 静的照合: CASE|tests/unit/awop-08-06-verified-impact-workflow.test.ts|261|残す|Snapshot欠落、VERIFIED化、Remote統合なしの拒否と統合後のBASELINE化を通常PRで観測する。実DB側は同じworkflowを検査するがopt-inで、通常checkはDBを無効化する。|tests/unit/awop-08-06-verified-impact-workflow.test.ts:261; tests/integration/awop-08-06-verified-impact-workflow.test.ts:179,206,239,325; .github/workflows/ci.yml:33,68
- 静的照合: CASE|tests/unit/awop-08-06-verified-impact-workflow.test.ts|344|残す|検証後にContract digestが変化した場合のBASELINE拒否とVERIFIED維持を通常PRで観測する。実DB側は同様の更新を検査するが通常checkではopt-inされない。|tests/unit/awop-08-06-verified-impact-workflow.test.ts:344; tests/integration/awop-08-06-verified-impact-workflow.test.ts:179,252; .github/workflows/ci.yml:33
- 静的照合: CASE|tests/unit/awop-08-06-verified-impact-workflow.test.ts|366|残す|Code digest変更後のPLANNED復帰、validation解除、元Evidence保持とSnapshot無効化を通常PRで観測する。実DB側の同条件はopt-inである。|tests/unit/awop-08-06-verified-impact-workflow.test.ts:366; tests/integration/awop-08-06-verified-impact-workflow.test.ts:179,279; .github/workflows/ci.yml:33
- 静的照合: CASE|tests/unit/awop-08-06-verified-impact-workflow.test.ts|430|未判定|偽のcode付き未知例外を既知のrepository失敗へ誤分類しないことを検査する。verify入口が現行製品で使われるか、同じ分類を固定の製品経路テストが観測するか未確認。|tests/unit/awop-08-06-verified-impact-workflow.test.ts:430; src/control-server/analysis/task-impact-workflow.ts:116,165; src/control-server/analysis/incremental-consistency.ts:925
- 静的照合: CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|157|削除可|保存proposal中のfalseが不一致になる観測は、このケース以外の136行がfalseとMISMATCHEDを確認する。undefinedによる別名マスクや入れ子の直接入力は実readerが生成する3真偽値の投影ではない。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:136,157; src/control-server/persistence/map-change-approval-reader.ts:711,1095
- 静的照合: CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|200|未判定|別ProjectのChange Set拒否を確認する。getterとProxyの読取順はPrisma投影ではないが、同じ別Project入力を実readerのDB読直し入口で観測する固定代替を確認しきれていない。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:200; src/control-server/persistence/map-change-approval-reader.ts:1095; src/control-server/analysis/map-change-approval-evaluation.ts:207
- 静的照合: CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|257|未判定|UNKNOWNでGate理由を返す一方、後続の不正確認値を読まないことを検査する。固定の510行は未確認identityを扱うが、保存JSONを通るUNKNOWNの同条件を確認しきれていない。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:257,510; src/control-server/analysis/map-change-approval-evaluation-input.ts:1040; src/control-server/persistence/map-change-approval-reader.ts:1118
- 静的照合: CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|270|未判定|MERGEとSPLITが重なった分類の優先順位と、2つ目のmerge確認値の不正を検査する。保存可能なproposalがこの組合せを持ち得るか、同条件の固定代替があるか未確認。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:270,510; src/control-server/analysis/map-change-approval-evaluation-input.ts:1061,1077
- 静的照合: CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|284|未判定|requiresApprovalがtrueの通常NodeをGateに回す観測と、人工的な文字列化回数の検査を含む。前者が保存proposalとして到達可能か、固定代替が同条件を検査するか未確認。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:284,510; src/control-server/analysis/map-change-approval-evaluation-input.ts:1087; src/control-server/persistence/map-change-approval-reader.ts:1102
- 静的照合: CASE|tests/unit/awop-08-09-c0-map-change-approval.test.ts|550|残す|保存形式のChange Setと既存OPENのOTHER Gateを評価した際、同じGate IDを再利用する観測がある。実readerはOTHERを検索するが、通常PRで同じGate投影とIDを確認する固定代替は未確認。|tests/unit/awop-08-09-c0-map-change-approval.test.ts:550; src/control-server/persistence/map-change-approval-reader.ts:1074,1093,1121; tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:560
- 静的照合: CASE|tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts|39|残す|既存Gate再評価でRETURN履歴と再提出要件が消える故障を、更新内容について検出する。実DBの近接テストが再評価後に両値を保持するかは確認できておらず、読取順は保持理由にしない。|tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts:39; src/control-server/persistence/map-change-approval-gate-repository.ts:285,430; tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:278
- 静的照合: CASE|tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts|134|残す|既存Gateがない場合の作成と初期version 0を通常PRで確認する。実DB側に近い作成テストはあるが通常checkはDBを無効化し、同じ通常入口の代替は未確認。|tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts:134; src/control-server/persistence/map-change-approval-gate-repository.ts:458; tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:263; .github/workflows/ci.yml:33,68
- 静的照合: CASE|tests/unit/awop-09-02-C0-durable-command-outbox.test.ts|197|残す|同一操作IDの再登録で既存PENDINGを返し、追加作成しないことを通常PRで確認する。実DB版の再読取りだけでは再登録前後の重複防止を代替しない。|tests/unit/awop-09-02-C0-durable-command-outbox.test.ts:197,214; tests/integration/awop-09-02-C0-durable-command-outbox.test.ts:226; src/control-server/persistence/command-outbox/command-outbox-repository.ts:150; .github/workflows/ci.yml:33,152
- 静的照合: CASE|tests/unit/awop-09-02-C0-durable-command-outbox.test.ts|302|未判定|入力不正時のfield付きmessageと発行済みErrorの識別を確認する。別テストはfieldなしのSTORE_UNAVAILABLEを確認するが、field付き診断が製品のどこで必要かと固定代替が未確認。記述子の書換え可否だけは保持理由にしない。|tests/unit/awop-09-02-C0-durable-command-outbox.test.ts:302; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1185; src/control-server/persistence/command-outbox/command-outbox-repository-contract.ts:37
- 静的照合: CASE|tests/unit/awop-09-02-C0-durable-command-outbox.test.ts|347|残す|各scalarの不一致が同一Result再送として扱われないことを検査する。summary部分はgetter例外であり、summary値の不一致を検査しているとは扱わない。各scalarの同等な固定代替は未確認。|tests/unit/awop-09-02-C0-durable-command-outbox.test.ts:347; src/control-server/persistence/command-outbox/command-result-repository-support.ts:202

## Findings

- 報告（未検証）: 観測した事実: 通常PRのcheckはRUN_DATABASE_INTEGRATION=0で実行される。product database gatesはworkflow_dispatchのジョブにあり、DBテストの存在だけでは通常PRの代替とみなせない。参照: .github/workflows/ci.yml:33,152,189。
- 報告（未検証）: 未解決: 未判定の各宣言について、現行のproduction compositionからの到達可能性、保存可能な入力、通常PRで実行される固定代替を個別に確認する必要がある。特にテスト専用portの異常値と実際のDB状態の変更を区別する必要がある。
- 報告（未検証）: 提案: 未判定を削除候補として扱わず、各CASEに記載した不足証拠を補ってから判定する。

## Follow-up

- なし
