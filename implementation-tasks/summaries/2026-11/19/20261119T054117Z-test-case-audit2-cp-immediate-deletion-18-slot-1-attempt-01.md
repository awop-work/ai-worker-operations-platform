# test-case-audit2-cp-immediate-deletion-18 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-18
- Worker: slot-1
- Attempt: 255e9fde-078f-4109-83df-ee12f9050708
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:41:17.092Z

## 実行結果

指定コミットがHEADと一致することを確認し、30宣言を報告した。旧helperの呼出元と現行経路を区別したが、一部は現行の到達可能性または同等代替の確認が不足しているため未判定とした。読み取りのみで、テスト実行・DB操作・外部接続は行っていない。通常CIはDB無効で npm run check を実行し、Runner認証のDBテストは別のcritical gateで実行される。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f。対象コミットと一致。
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|359|削除可|直接Revert拒否と発行済みコードの観測は固定の306が同じ入力で検査する。残るclone・Proxy・別モジュールの識別は内部Errorの同一性検査。|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:306,359; src/control-server/workflow/finalizer/cancel-revert-evidence-contract.ts:51; .github/workflows/ci.yml:33: 読取照合
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|481|未判定|外側のProject不一致・失効拒否と複数のSQL形状を検査する。実DBテストにもSQL形状の成功例はあるが通常CIでは同等入口でなく、現行呼出元で全形状が不要か確認不足。|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:481; tests/integration/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:318,382,443; src/control-server/persistence/integrated-cancel-revert-readiness.ts:362: 読取照合
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|590|未判定|接頭辞付きSQL行のEvidence識別を検査する。現行readinessは平坦なpostEvidenceを渡すが、全呼出元でこの形状が発生しないことを確認できていない。|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:590; src/control-server/persistence/cancel-revert-binding-repository.ts:1195; src/control-server/persistence/integrated-cancel-revert-readiness.ts:362: 読取照合
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|620|削除可|各selectorの不一致を検査する対象はテスト用in-memory repository。製品readinessは別のPrisma repositoryを生成するため、この宣言は製品検索の故障を検出しない。|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:620; src/control-server/persistence/cancel-revert-binding-repository.ts:1106,1285; src/control-server/persistence/integrated-cancel-revert-readiness.ts:261: 読取照合
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|643|残す|Prismaの一意制約・外部キー・競合エラーを異なる返却コードへ変換する実repositoryを検査する。誤変換で競合が重複等と誤認され得る。同じ入力と観測を通常CIで行う代替は未確認。|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:643; src/control-server/persistence/cancel-revert-binding-repository.ts:940,1106; .github/workflows/ci.yml:33: 読取照合
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|825|削除可|不一致subjectと解放済み予約を旧メモリ判定関数に渡す検査。実装の呼出検索では製品経路の呼出元を確認できず、現行の永続terminal判定の故障をこの宣言では検出しない。|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:825; src/control-server/workflow/finalizer/remote-cancel-result-reconcile.ts:621; src/control-server/persistence/integrated-cancel-revert-readiness.ts:288: 読取照合
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|887|削除可|旧createRevertRequestと旧terminal評価のbinding欠落拒否を検査する。両関数の製品呼出元は確認できず、現行readinessは永続handoffとbinding repositoryを直接使う。|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:887; src/control-server/workflow/finalizer/revert-request-terminal.ts:1095,1232; src/control-server/persistence/integrated-cancel-revert-readiness.ts:261: 読取照合
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|943|削除可|旧terminal評価とテスト用in-memory bindingの接続を検査し、現行永続terminal処理には接続されていない。メモリ上の状態遷移を残しても製品の予約解放を検出できない。|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:943; src/control-server/workflow/finalizer/revert-request-terminal.ts:1232; src/control-server/persistence/integrated-cancel-revert-readiness.ts:288: 読取照合
- CASE|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts|1015|未判定|不正branchと不正commitを同時に与え、branchエラーの優先順を検査する。対象bindingの製品repository利用は確認したが、これらのbranchが単独で検証される固定代替と、診断順以外の固有観測の要否を確認できていない。|tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:1015; src/control-server/workflow/finalizer/cancel-revert-evidence-input.ts:221; src/control-server/persistence/cancel-revert-binding-repository.ts:1128: 読取照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts|37|削除可|本物のstaleエラーでclaimを停止し、同じコードを偽装した値を伝播する実際の分岐は固定の230が検査する。残るmetadataのown propertyやProxyの同一性は独立した製品観測を確認できない。|tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:37,230; src/control-server/runner-transport/remote-cancel-transport.ts:195; .github/workflows/ci.yml:33: 読取照合
- CASE|tests/unit/awop-07-12-r6-runner-authentication.test.ts|195|残す|発行credentialの43文字形式とRunner・generationを検査する。形式や発行先の回帰はRunner接続失敗につながり得る。DB側のdigest保存テストだけでは同じenvelope観測を確認できていない。|tests/unit/awop-07-12-r6-runner-authentication.test.ts:195; tests/integration/awop-07-12-r6-runner-authentication.test.ts:86,136; src/control-server/runner-transport/runner-authentication.ts:486; .github/workflows/ci.yml:33,77: 読取照合
- CASE|tests/unit/awop-07-12-r6-runner-authentication.test.ts|439|残す|不正形式credentialの接続拒否とSession非作成、空のlifecycle要求拒否を検査する。認証境界の回帰で不正Sessionが作られる差分を、同じ入力の固定代替で確認できていない。名前とは異なりcredential非露出のassertionはない。|tests/unit/awop-07-12-r6-runner-authentication.test.ts:439; src/control-server/runner-transport/runner-authentication.ts:664,1047; .github/workflows/ci.yml:33: 読取照合
- CASE|tests/unit/awop-07-12-remote-cancel-contracts.test.ts|299|削除可|旧orchestratorのClose先行とメモリ上の保留を検査する。実装検索で製品呼出元を確認できず、現行handoffの発行順や予約の故障はこのテストでは検出できない。|tests/unit/awop-07-12-remote-cancel-contracts.test.ts:299; src/control-server/workflow/finalizer/remote-close-delete-orchestration.ts:347; src/control-server/persistence/remote-cancel-handoff-repository.ts:342,552: 読取照合
- CASE|tests/unit/awop-07-12-remote-cancel-contracts.test.ts|359|削除可|旧Revert terminal helperの確認一致・不一致とメモリ上の予約解放を検査する。現行は永続readinessからterminal transactionを呼び、旧helperの製品呼出元は確認できない。|tests/unit/awop-07-12-remote-cancel-contracts.test.ts:359; src/control-server/workflow/finalizer/revert-request-terminal.ts:1232; src/control-server/persistence/integrated-cancel-revert-readiness.ts:288: 読取照合
- CASE|tests/unit/awop-07-12-remote-cancel-contracts.test.ts|415|未判定|共有branch構文と境界ごとの受理・拒否を検査し、共有関数は現行target bindingとRevert Evidenceでも使う。固定代替160・181には近い入力があるが、全入力と境界差の同等性は未確認。|tests/unit/awop-07-12-remote-cancel-contracts.test.ts:415; tests/unit/awop-07-12-r2-remote-target-binding.test.ts:160,181; src/control-server/workflow/finalizer/remote-cancel-target-binding-support.ts:145; src/control-server/workflow/finalizer/cancel-revert-evidence-input.ts:221: 読取照合
- CASE|tests/unit/awop-07-12-remote-cancel-contracts.test.ts|452|削除可|旧terminal helperにbindingを渡さずbranch構文と欠落エラーの優先順を検査する。旧helperは現行terminal経路から呼ばれず、現行Evidence照合の故障を観測しない。|tests/unit/awop-07-12-remote-cancel-contracts.test.ts:452; src/control-server/workflow/finalizer/revert-request-terminal.ts:393,1232; src/control-server/persistence/integrated-cancel-revert-readiness.ts:288: 読取照合
- CASE|tests/unit/awop-08-01-map-constraints.test.ts|378|未判定|旧base、version競合、状態遷移と別Repositoryを検査する。assertMapVersionBaseには他の利用がある一方、transition helperの製品到達性と固定代替の入力範囲を完全には確認できていない。|tests/unit/awop-08-01-map-constraints.test.ts:378; src/control-server/persistence/map-constraints/version.ts:39,82; src/control-server/persistence/map-constraints/relations.ts:298; tests/integration/awop-08-01-map-integrity/negative-cases.ts:158: 読取照合
- CASE|tests/unit/awop-08-01-map-constraints.test.ts|468|未判定|古いMap Versionと不正proposalの拒否を検査する。対象validatorはdraft repositoryから呼ばれるが、その製品到達性と同じ入力の固定代替を確認できていない。|tests/unit/awop-08-01-map-constraints.test.ts:468; src/control-server/persistence/map-constraints/relations.ts:241,298; src/control-server/persistence/map-change-set-draft.ts:225: 読取照合
- CASE|tests/unit/awop-08-01-map-constraints.test.ts|530|未判定|不正なMap Versionのキーと値をエラーに含めないことを直接検査する。parserの利用は確認したが、当該利用が外部応答に到達するか、同じ漏洩観測の固定代替があるか未確認。|tests/unit/awop-08-01-map-constraints.test.ts:530; src/control-server/persistence/map-constraints/input.ts:526; src/control-server/analysis/change-set-draft-ingress-policy.ts:105: 読取照合
- CASE|tests/unit/awop-08-01-map-schema-contract.test.ts|209|未判定|初期migrationの制約文字列を検査するが、後続migration適用後のDB動作は検査しない。初期migrationの破損を検出する意義と全migration適用済みDBの固定代替の範囲を確認できていない。|tests/unit/awop-08-01-map-schema-contract.test.ts:209; prisma/migrations/00000000000003_awop_08_01_map_schema/migration.sql:147; prisma/migrations/00000000000013_awop_08_04_review_corrections/migration.sql:37: 読取照合
- CASE|tests/unit/awop-08-02-generic-analyzer.test.ts|24|削除可|注入Git例外の秘匿は旧Control Plane analyzerへの入力で検査する。analyzerの実装呼出元は旧incremental factoryに限られ、現行RunnerのGit失敗をこのテストでは検査しない。|tests/unit/awop-08-02-generic-analyzer.test.ts:24; src/control-server/analysis/generic-analyzer.ts:192; src/control-server/analysis/incremental-analysis.ts:621,662: 読取照合
- CASE|tests/unit/awop-08-02-generic-analyzer.test.ts|36|削除可|旧analyzerの注入callback失敗時のcommit・blob fallbackを検査する。現行Runner解析を呼ばず、Runnerの失敗分類の回帰は検出できない。|tests/unit/awop-08-02-generic-analyzer.test.ts:36; src/control-server/analysis/generic-analyzer.ts:192; src/control-server/analysis/incremental-analysis.ts:621,662: 読取照合
- CASE|tests/unit/awop-08-02-generic-analyzer.test.ts|130|残す|相対path正規化とルート外・絶対path拒否を検査する。このhelperは旧Git analyzer以外にも現行baseline draft parserから呼ばれ、Runner Draft ingressに接続される。逸脱pathの受理を同じ入力で検査する固定代替は未確認。|tests/unit/awop-08-02-generic-analyzer.test.ts:130; src/control-server/analysis/generic-analyzer-input.ts:139; src/control-server/analysis/baseline-map-draft.ts:171; src/control-server/runner/initial-analysis-runner-draft-ingress.ts:2: 読取照合
- CASE|tests/unit/awop-08-02-generic-analyzer.test.ts|154|削除可|絶対pathからの相対化を旧helperへ直接入力する。実装内でtoRepositoryRelativePathの定義以外の呼出元を確認できず、現行入力境界で使うnormalizeRepositoryRelativePathとは区別できる。|tests/unit/awop-08-02-generic-analyzer.test.ts:154; src/control-server/analysis/generic-analyzer-input.ts:139,172: 読取照合
- CASE|tests/unit/awop-08-02-generic-analyzer.test.ts|171,259,283,330,459|削除可|それぞれ旧analyzerのGit tree列挙、不正tree出力、binaryとunreadable分類、diff種類と順序、型変更を検査する。現行Runnerを呼ばず、旧analyzerの呼出元は旧incremental factoryに限られるため、これらの宣言は現行解析の故障を検出しない。|tests/unit/awop-08-02-generic-analyzer.test.ts:171,259,283,330,459; src/control-server/analysis/generic-analyzer.ts:192; src/control-server/analysis/incremental-analysis.ts:621,662: 読取照合
- CASE|tests/unit/awop-08-03-analyzer-server-validation.test.ts|164|未判定|base commit不一致を共有Map Version validatorに直接与える。別候補の378は同じcommit不一致を検査せず、旧draft ingress以外にこの比較が製品から到達するか確認できていない。|tests/unit/awop-08-03-analyzer-server-validation.test.ts:164; tests/unit/awop-08-01-map-constraints.test.ts:378; src/control-server/persistence/map-constraints/version.ts:82; src/control-server/analysis/change-set-draft-ingress-policy.ts:137: 読取照合

## Findings

- 報告（未検証）: 現行Runner Draft ingressが使うbaseline draft parserは旧generic analyzerと相対path正規化helperを共有する。旧analyzerが未接続であることだけを根拠に130を削除できない。
- 報告（未検証）: 旧台帳の移設条件は確認したが、旧helperが製品から呼ばれない宣言は、別実装の新規テストを削除条件とせず判定した。
- 報告（未検証）: 未判定の宣言は、現行呼出元、同一入力の固定代替、または通常CIでの実行条件の照合が不足している。

## Follow-up

- 未判定の481、590、1015、415、378、468、530、209、164について、記載した到達性と固定代替を追加調査する。
