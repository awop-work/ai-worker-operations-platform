# test-case-audit2-cp-analyzer-server-map-and-impact-build 実行Summary

- Task: test-case-audit2-cp-analyzer-server-map-and-impact-build
- Worker: slot-3
- Attempt: 368f0563-bb97-46b3-9d8f-e0239e559269
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:47:23.160Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f と指定37宣言を読み取り専用で照合した。31宣言を判定し、製品経路または削除時の代替の確認が不足する6宣言は未判定とした。テストやDBは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。
- CASE|tests/unit/awop-08-01-map-constraints.test.ts|43|削除可|Errorのprototypeや複製metadataの識別を直接検査するが、この宣言単独の観測は製品の振る舞いを検証しない。旧Draft ingressでの分類は別ケースが扱う。|src/control-server/persistence/map-constraints/input.ts:1; tests/unit/awop-08-03-analyzer-server-validation.test.ts:50: 読み取り照合
- CASE|tests/unit/awop-08-01-map-constraints.test.ts|158|残す|空のidentityKeyや未知のmapKindがNode検証を通ると、Node操作で識別不能な地図要素を扱う。DBの一意制約だけでは入力検証の成否を示さない。|src/control-server/analysis/map-node-lifecycle.ts:239; prisma/models/map-artifact-audit.prisma:45: 読み取り照合
- CASE|tests/unit/awop-08-01-map-constraints.test.ts|188|残す|MERGEDの対象欠落・自己参照・別Project参照を拒否できないと、Nodeの統合関係が破綻する。DBの複合外部キーは参照先の所属を守るが、状態と対象の組合せ全体の代替にはならない。|src/control-server/analysis/map-node-lifecycle.ts:278; prisma/models/map-artifact-audit.prisma:66: 読み取り照合
- CASE|tests/unit/awop-08-01-map-constraints.test.ts|238|残す|統合先の循環や完全なVersion集合内の参照欠落を見逃すと、地図の統合関係を解決できない。外部キーは個々の参照を制約するが、循環を防がない。|src/control-server/analysis/map-node-rename-merge-split.ts:384; prisma/models/map-artifact-audit.prisma:82: 読み取り照合
- CASE|tests/unit/awop-08-01-map-constraints.test.ts|292|削除可|旧Edge検証関数は製品呼出しが見つからず、Project・Version所属はDB複合外部キーで制約される。自己Edgeを一律拒否するこのテストは、現行DBがCALLSとIMPORTSの自己参照を許す条件とも異なる。|src/control-server/persistence/map-constraints/relations.ts:42; prisma/models/map-artifact-audit.prisma:108; prisma/migrations/20261007000000_code_graph_recursive_edges/migration.sql:5; tests/integration/awop-08-01-map-integrity/negative-cases.ts:74: 読み取り照合
- CASE|tests/unit/awop-08-01-map-constraints.test.ts|335|残す|不正なphaseやaccessMode、Task・Version Nodeの不一致を受け入れると、Impactの対象や進行状態を誤る。DBの参照制約に加え、実際のImpactパースでの検査が必要。|src/control-server/analysis/task-impact.ts:284; prisma/models/map-artifact-audit.prisma:142: 読み取り照合
- CASE|tests/unit/awop-08-01-map-constraints.test.ts|378|未判定|旧Version遷移関数には製品呼出しが見つからない一方、同じ宣言はbase比較も含む。現行の永続化経路が各stale条件を別に検証する証拠と、削除時の具体的な代替ケースの照合が不足する。|src/control-server/persistence/map-constraints/version.ts:39; src/control-server/persistence/map-constraints/relations.ts:298: 読み取り照合
- CASE|tests/unit/awop-08-01-map-constraints.test.ts|468|未判定|古いbaseや構造不正なproposalを拒否する検証は重要だが、対象関数の呼出しは旧Draft ingressとin-memory repositoryで見つかった。現行Runner結果の保存・適用経路で同じ故障を検出する代替テストの照合が不足する。|src/control-server/analysis/change-set-draft-ingress-policy.ts:137; src/control-server/persistence/map-change-set-draft.ts:225; src/control-server/runner/initial-analysis-runner-draft-ingress.ts:203: 読み取り照合
- CASE|tests/unit/awop-08-01-map-constraints.test.ts|496|削除可|Evidenceだけを変更承認に使わない条件とPLANNEDからBASELINEへの直接遷移拒否は近接の統合テストでも検査される。対象の旧map-constraints関数自体には製品呼出しが見つからず、実際のImpact遷移は別実装を通る。|tests/integration/awop-08-01-map-integrity/negative-cases.ts:170; src/control-server/persistence/map-constraints/relations.ts:314; src/control-server/analysis/task-impact.ts:299: 読み取り照合
- CASE|tests/unit/awop-08-01-map-constraints.test.ts|530|未判定|不正入力をエラーに反映すると情報が露出するが、このparseMapVersionへの任意キーが現行製品経路で外部から到達するか、到達可能な境界で同等の非反映を検証する代替があるかを確認できなかった。|src/control-server/persistence/map-constraints/input.ts:526; src/control-server/analysis/change-set-draft-ingress-policy.ts:105: 読み取り照合
- CASE|tests/unit/awop-08-03-analyzer-server-validation.test.ts|18|削除可|依存取得の厳密な順序とProxyのget回数を検査する。対象の旧ingress factoryは製品のcompositionで呼ばれず、依存不備による現行Runner結果処理の故障を観測しない。|src/control-server/analysis/change-set-draft-ingress.ts:160; src/control-server/runner/initial-analysis-runner-transport.ts:546: 読み取り照合
- CASE|tests/unit/awop-08-03-analyzer-server-validation.test.ts|50|削除可|旧ingressのrepository例外分類と機密文字列の非反映を検査するが、現行Runner結果は別ingressを通り、この旧factoryの製品呼出しは見つからない。|src/control-server/analysis/change-set-draft-ingress.ts:160; src/control-server/runner/initial-analysis-runner-draft-ingress.ts:203: 読み取り照合
- CASE|tests/unit/awop-08-03-analyzer-server-validation.test.ts|110|残す|Runner結果に許可外のsource等が混入したときに拒否されなければ、不要なソース内容がDraft処理へ流入し得る。同じparserは現行Runner ingressから呼ばれる。|src/control-server/analysis/change-set-draft-payload-input.ts:558; src/control-server/runner/initial-analysis-runner-draft-ingress.ts:203: 読み取り照合
- CASE|tests/unit/awop-08-03-analyzer-server-validation.test.ts|130|残す|Runner結果の解析対象に絶対パスが混入すると、ローカルパスが保存・表示され得る。現行Runner ingressが共通parserを呼ぶため旧analyzer専用入力ではない。|src/control-server/runner/initial-analysis-runner-draft-ingress.ts:203; src/control-server/analysis/change-set-draft-payload-input.ts:558: 読み取り照合
- CASE|tests/unit/awop-08-03-analyzer-server-validation.test.ts|152|削除可|許可外フィールドの秘密値をエラーに含めず拒否する点は110行のsource値で同じparserに対して検査される。fullDiffという別の未知キーを使っても別の製品経路にはならない。|tests/unit/awop-08-03-analyzer-server-validation.test.ts:110; src/control-server/runner/initial-analysis-runner-draft-ingress.ts:203: 読み取り照合
- CASE|tests/unit/awop-08-03-analyzer-server-validation.test.ts|164|未判定|base commit不一致の受理は古い解析結果の適用につながり得るが、この単体テストが呼ぶassertMapVersionBaseは旧Change Set検証側にある。現行Runnerの相関・永続化経路と、同じcommit不一致を拒否する代替テストの照合が不足する。|src/control-server/persistence/map-constraints/version.ts:82; src/control-server/runner/initial-analysis-runner-draft-ingress.ts:195: 読み取り照合
- CASE|tests/unit/awop-08-03-analyzer-server-validation.test.ts|195|削除可|不正schemaと未知フィールドが同時にあるときのエラー優先順位を固定している。未知フィールドの拒否と値の非反映は110行で検査され、優先順位自体による製品上の異なる影響は確認できない。|tests/unit/awop-08-03-analyzer-server-validation.test.ts:110; src/control-server/analysis/change-set-draft-payload-input.ts:558: 読み取り照合
- CASE|tests/unit/awop-08-03-analyzer-server-validation.test.ts|207|削除可|getterやProxy trapを持つ生のJavaScriptオブジェクトを直接parserに渡すケースで、現行Runnerの受信データ経路でこのようなオブジェクトが到達する根拠は確認できない。JSONの未知フィールド拒否は110行で検査する。|tests/unit/awop-08-03-analyzer-server-validation.test.ts:110; src/control-server/runner/initial-analysis-runner-draft-ingress.ts:203: 読み取り照合
- CASE|tests/unit/awop-08-03-analyzer-server-validation.test.ts|225|削除可|Project不一致を旧ingressが認可・検索前に拒否するテストだが、このfactoryの製品compositionは見つからない。現行Runner ingressには別の識別子照合があり、本テストはその境界の代替ではない。|src/control-server/analysis/change-set-draft-ingress.ts:160; src/control-server/runner/initial-analysis-runner-draft-ingress.ts:203: 読み取り照合
- CASE|tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts|217|残す|Draft保存・編集・提出とAdmin確定の各操作で認可やbindingの受渡しが欠けると、権限外の確定や別解析への変更が起こり得る。現行APIがlifecycleを構成する。|src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts:370; requirements/08-maps.md:146: 読み取り照合
- CASE|tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts|237|削除可|repository Errorのprototypeとmetadata複製の識別を直接検査する。同じ偽造エラーをlifecycleが誤分類しない観測は252行が含む。|tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:252; src/control-server/persistence/baseline-draft-repository-errors.js:1: 読み取り照合
- CASE|tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts|252|残す|実際のversion・state・analyst競合を誤分類すると利用者に誤った結果を返し、未知の障害を競合として隠す。正規エラーと偽造・未知エラーの両方をlifecycle境界で比較する。|tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:278; src/control-server/analysis/baseline-draft-lifecycle.ts:184: 読み取り照合
- CASE|tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts|294|削除可|テスト内の時計はfake repositoryの結果時刻にしか作用せず、claimも期限付きbindingも作らない。30分経過後の実際の期限挙動を検証できておらず、通常の操作転送は217行が扱う。|tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:294; tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:217: 読み取り照合
- CASE|tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts|315|残す|閲覧権限のあるViewerがDraftと履歴を読めない回帰は確認作業を妨げる。両操作がPROJECT_VIEWを使うことを現行lifecycle境界で検査する。|src/control-server/analysis/baseline-draft-lifecycle.ts:184; requirements/08-maps.md:134: 読み取り照合
- CASE|tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts|336|残す|Memberによる確定やViewerによる変更がrepositoryに届くと、Admin確定と閲覧権限の境界が崩れる。拒否だけでなく永続化されないことも検査する。|src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts:370; requirements/08-maps.md:146: 読み取り照合
- CASE|tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts|351|削除可|repositoryへ渡されたProjectContextを検査しておらず、固定fixture自身のprojectIdと認可呼出しを確認するだけ。expectedVersionはfake repositoryのmutationで照合され、その呼出しは217行にもある。|tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:351; tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:217: 読み取り照合
- CASE|tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts|362|残す|Audit入力が欠落した変更を永続化すると操作の監査記録が失われる。lifecycleが欠落を拒否しrepositoryへ進まないことを検査する。|src/control-server/analysis/baseline-draft-lifecycle.ts:217; requirements/08-maps.md:146: 読み取り照合
- CASE|tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts|371|残す|表示名だけの旧形式や未知フィールドを含む内容を受理すると、構造化された初期解析結果として扱えないDraftが保存され得る。現行lifecycleの保存境界を検査する。|src/control-server/analysis/baseline-draft-lifecycle.ts:217; tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts:376: 読み取り照合
- CASE|tests/unit/awop-08-06-verified-impact-workflow.test.ts|40|残す|DB行のProject・参照ID不一致やVERIFIED系Evidenceの欠落・種類不正を投影すると、別対象または未検証のImpactを使用し得る。複合外部キーはEvidenceの種類とphaseの意味までは保証しない。|src/control-server/persistence/task-impact-workflow-prisma.ts:72; src/control-server/persistence/task-impact-workflow-mapping.ts:217; prisma/models/map-artifact-audit.prisma:158: 読み取り照合
- CASE|tests/unit/awop-08-06-verified-impact-workflow.test.ts|261|削除可|Snapshot欠落、VERIFIED化、Remote統合なしの拒否、統合後BASELINE化はPrisma統合テストが同じworkflowを通してDB状態まで検査する。|tests/integration/awop-08-06-verified-impact-workflow.test.ts:206; tests/integration/awop-08-06-verified-impact-workflow.test.ts:239; tests/integration/awop-08-06-verified-impact-workflow.test.ts:325: 読み取り照合
- CASE|tests/unit/awop-08-06-verified-impact-workflow.test.ts|295|残す|呼出側がSnapshot・現在状態・統合証拠を供給して検証を通せると、実際のRemote統合なしにBASELINE化し得る。workflow境界の入力とLOCAL_BRANCH証拠の拒否を検査する。|src/control-server/analysis/task-impact-workflow.ts:165; src/control-server/analysis/incremental-consistency.ts:925; requirements/08-maps.md:100: 読み取り照合
- CASE|tests/unit/awop-08-06-verified-impact-workflow.test.ts|325|削除可|内部workflowに直接渡すSymbolキーとgetterを検査する。外部からJSONとして到達する入力にはこれらがなく、現行の製品呼出しは内部で入力を構築する。|src/control-server/analysis/incremental-consistency.ts:925; src/control-server/analysis/task-impact-workflow.ts:165: 読み取り照合
- CASE|tests/unit/awop-08-06-verified-impact-workflow.test.ts|344|削除可|確定後にContract digestが変わった場合のBASELINE拒否はPrisma統合テストが実DB更新後に同じworkflowを通して検査する。|tests/integration/awop-08-06-verified-impact-workflow.test.ts:252; requirements/04-workflow.md:160: 読み取り照合
- CASE|tests/unit/awop-08-06-verified-impact-workflow.test.ts|366|削除可|この宣言が実際に変更するのはCode digestであり、その無効化、PLANNEDへの復帰、元Evidence保持、validation解除はPrisma統合テストでも検査される。名前にある全種類の変更をこの宣言が網羅するわけではない。|tests/unit/awop-08-06-verified-impact-workflow.test.ts:366; tests/integration/awop-08-06-verified-impact-workflow.test.ts:279: 読み取り照合
- CASE|tests/unit/awop-08-06-verified-impact-workflow.test.ts|389|残す|保存されたSnapshotのContract VersionまたはImpact digestが現在の対象と異なる場合にVERIFIEDを許すと、別内容の検証結果が結び付く。近接の統合テストのContract変更はBASELINE前の別時点を検査する。|tests/unit/awop-08-06-verified-impact-workflow.test.ts:389; tests/integration/awop-08-06-verified-impact-workflow.test.ts:252; requirements/04-workflow.md:158: 読み取り照合
- CASE|tests/unit/awop-08-06-verified-impact-workflow.test.ts|420|未判定|変更のないSnapshotの無効化拒否はこの宣言で検査されるが、現行製品から無効化操作が到達可能か、不要な無効化による利用者への実害と代替を十分に確認できなかった。|src/control-server/analysis/task-impact-workflow.ts:180; tests/unit/awop-08-06-verified-impact-workflow.test.ts:420: 読み取り照合
- CASE|tests/unit/awop-08-06-verified-impact-workflow.test.ts|430|未判定|偽造repository errorを統合不足と誤分類すると障害の扱いが変わる可能性はあるが、実際のrepositoryから当該形状の例外が発生する経路と製品上の観測を確認できなかった。|tests/unit/awop-08-06-verified-impact-workflow.test.ts:430; src/control-server/analysis/task-impact-workflow.ts:165: 読み取り照合

## Findings

- 報告（未検証）: 現行Runner初期解析は共通Draft parserを使用するため、旧Control Plane analyzer向けに見えるparserテストを一括削除できない。一方、旧Change Set Draft ingress factoryの製品compositionは確認できなかった。
- 報告（未検証）: 旧Edge検証は自己Edgeを一律拒否するが、現行DBはCALLSとIMPORTSの自己Edgeを許す。DBの複合外部キーはProjectとVersionへの所属を守る一方、Node統合グラフの循環までは防がない。
- 報告（未検証）: Prisma統合テストを代替とした削除判定は、そのテストが必要なDB環境で実行されることを前提とする。今回、隔離環境の準備・テスト実行は行っていない。
- 報告（未検証）: 237行の参照先はTypeScriptソースの baseline-draft-repository-errors.ts であり、validation欄の .js はimport上のNodeNext指定を示す。

## Follow-up

- 未判定6宣言について、現行の永続化・適用経路と対応する代替テストを追加照合する。
- 削除を実施する場合は、代替に挙げたPrisma統合テストのCI実行条件を確認する。
