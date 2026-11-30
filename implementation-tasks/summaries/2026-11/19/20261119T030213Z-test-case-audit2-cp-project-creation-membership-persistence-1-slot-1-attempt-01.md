# test-case-audit2-cp-project-creation-membership-persistence-1 実行Summary

- Task: test-case-audit2-cp-project-creation-membership-persistence-1
- Worker: slot-1
- Attempt: 4114c8bf-dfb8-43f3-a364-644b804a98a4
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:02:13.235Z

## 実行結果

指定された34宣言を静的に照合した。32宣言は残し、2宣言は指定した代替テストへ不足する検証を統合した後に削除できる。固定コミットとHEADは一致し、追跡済みファイルに未コミット差分はなかった。DBやアプリは起動していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short --untracked-files=no: HEADはe093d39b45979b5e05303a6bb7f6600b8e4b0c6f。追跡済みファイルの差分なし。
- CASE|tests/integration/awop-02-02-membership-lifecycle.test.ts|198|残す|作成・Role変更・脱退の連続更新とAuditの同期が崩れると、参加状態と監査履歴が食い違う。Project作成だけの成功テストでは後続変更を代替できない。|tests/integration/awop-02-02-membership-lifecycle.test.ts:208,218,227,236,268; src/control-server/authorization/role-permission-mutation.ts:847,887: 静的照合
- CASE|tests/integration/awop-02-02-membership-lifecycle.test.ts|275|残す|作成者のRole変更を誤って許すと固定Adminの要件を破る。同じ利用者が別Projectでは変更対象となる境界も必要。|tests/integration/awop-02-02-membership-lifecycle.test.ts:309,351,355,366; spec/requirements/02-project-access.md:77: 静的照合
- CASE|tests/integration/awop-02-02-membership-lifecycle.test.ts|384|残す|古いVersionや脱退済み行を更新できると、失効した権限が復活するか別Projectの参加状態を変更する。|tests/integration/awop-02-02-membership-lifecycle.test.ts:412,432,446,466,482; src/control-server/authorization/role-permission-mutation.ts:733: 静的照合
- CASE|tests/integration/awop-02-02-membership-lifecycle.test.ts|488|残す|復元前のGenerationや未発行のProject Context、危険なAudit値が永続化に達すると、古い操作の復活や秘密値の漏出につながる。|tests/integration/awop-02-02-membership-lifecycle.test.ts:499,512,527,542; src/control-server/persistence/membership-repository.ts:695: 静的照合
- CASE|tests/integration/awop-02-02-membership-lifecycle.test.ts|549|残す|Audit追加失敗時に作成またはRole更新だけが確定すると、監査なしの権限変更が残る。Route側のRole更新失敗テストは作成失敗を含まない。|tests/integration/awop-02-02-membership-lifecycle.test.ts:557,560,582,594; tests/integration/awop-02-03-role-permission/audit-rollback.test.ts:25: 静的照合
- CASE|tests/integration/awop-02-02-persistence-contract.test.ts|351|残す|Migration、実DBの主キーや部分一意Indexが欠落すると、Schema宣言だけが正しくても保存済みデータの境界を守れない。個別の挿入拒否テストはMigration適用状態と全Indexを同時には確認しない。|tests/integration/awop-02-02-persistence-contract.test.ts:362,394,411,432; prisma/schema.prisma:179: 静的照合
- CASE|tests/integration/awop-02-02-persistence-contract.test.ts|444|残す|一人が二つのProjectに参加し各Repositoryを持つ場合、誤った一意制約やProject境界の欠落は正常な参加を妨げるかデータを混同する。|tests/integration/awop-02-02-persistence-contract.test.ts:489,507; prisma/schema.prisma:179,231: 静的照合
- CASE|tests/integration/awop-02-02-persistence-contract.test.ts|515|残す|Membership重複や存在しないProjectへの参照が実DBで通ると、認可対象の一意性・参照整合性が失われる。|tests/integration/awop-02-02-persistence-contract.test.ts:521,533,551; prisma/schema.prisma:179,191: 静的照合
- CASE|tests/integration/awop-02-02-persistence-contract.test.ts|555|残す|他ProjectのRepositoryをRunner Bindingへ紐付けられると、Project境界を越えた実行対象が永続化され得る。|tests/integration/awop-02-02-persistence-contract.test.ts:567,583,612; spec/requirements/02-project-access.md:105: 静的照合
- CASE|tests/integration/awop-02-02-persistence-contract.test.ts|616|残す|同一Project内のRepository識別子が重複すると、登録対象を一意に選べなくなる。実DBで一意制約の拒否を確認する。|tests/integration/awop-02-02-persistence-contract.test.ts:626,633,643; prisma/schema.prisma:231: 静的照合
- CASE|tests/integration/awop-02-02-project-transaction.test.ts|150|残す|Repositoryを伴う作成でProject、作成者Membership、Repository、Auditの同期が壊れると部分状態が残る。通常PRの作成テストはRepositoryを指定しない。|tests/integration/awop-02-02-project-transaction.test.ts:158,174,180; tests/integration/awop-02-10-project-creation-production.test.ts:82,135; src/control-server/persistence/project-repository.ts:760: 静的照合
- CASE|tests/integration/awop-02-02-project-transaction.test.ts|189|統合後削除可|Repository未登録でProjectとAdminを作れることは通常PRの作成テストでも通るが、そちらはRepositoryが作成されていないことを照会していない。代替側に対象ProjectのRepository件数0の実DB確認を追加してから削除する。|tests/integration/awop-02-02-project-transaction.test.ts:203,205,212; tests/integration/awop-02-10-project-creation-production.test.ts:82,123,135; .github/workflows/ci.yml:85: 静的照合
- CASE|tests/integration/awop-02-02-project-transaction.test.ts|221|残す|同じ作成者が複数Projectと各Repositoryを作る経路で、Project間の関連付けが混線すると誤った対象にアクセスする。単一Projectの作成テストでは検出できない。|tests/integration/awop-02-02-project-transaction.test.ts:232,242,260,271; tests/integration/awop-02-10-project-creation-production.test.ts:35: 静的照合
- CASE|tests/integration/awop-02-02-project-transaction.test.ts|281|残す|作成途中のMembership Auditが失敗した際、Project、設定、Map、Membershipなどが残ると監査のない部分作成になる。成功経路ではロールバックを検証できない。|tests/integration/awop-02-02-project-transaction.test.ts:132,289,298,303; src/control-server/persistence/project-repository.ts:767: 静的照合
- CASE|tests/integration/awop-02-02-project-transaction.test.ts|320|残す|Repositoryの重複による作成失敗で新Projectの関連行が残ると、既存Repositoryと不整合なProjectができる。Audit失敗とは異なる失敗地点。|tests/integration/awop-02-02-project-transaction.test.ts:336,352,357,361; src/control-server/persistence/project-repository.ts:767: 静的照合
- CASE|tests/integration/awop-02-02-project-transaction.test.ts|384|残す|古いRestore Generationや未発行ContextのProject作成が通ると復元前の操作が新状態へ反映される。|tests/integration/awop-02-02-project-transaction.test.ts:393,401,408; src/control-server/persistence/project-repository.ts:761,780: 静的照合
- CASE|tests/integration/awop-02-02-project-transaction.test.ts|415|残す|DB接続・SQL・Migrationエラーを期待した一意制約違反と誤分類すると、同ファイルの実DB制約テストが不正な理由で成功し得る。製品のエラー分類そのものではなく、制約テストの判定器を守る。|tests/integration/awop-02-02-project-transaction.test.ts:25,44,357,415; tests/integration/awop-02-02-project-database.ts: 静的照合
- CASE|tests/integration/awop-02-03-role-permission/audit-rollback.test.ts|25|残す|Role変更のAudit失敗時、HTTPが安全なエラーを返しながらMembershipのRoleとVersionを戻す必要がある。Repository直接試験はHTTP応答を代替しない。|tests/integration/awop-02-03-role-permission/audit-rollback.test.ts:69,76; tests/integration/awop-02-02-membership-lifecycle.test.ts:549: 静的照合
- CASE|tests/integration/awop-02-03-role-permission/audit-rollback.test.ts|81|統合後削除可|廃止された権限編集が通ると固定権限を書き換えられる。近いdefaultsテストも同種PATCHを拒否するが、対象Permission行の不変を確認していない。代替側にVIEWER/TASK_VIEWの値とVersion不変、およびAudit追加なしを含めてから削除する。|tests/integration/awop-02-03-role-permission/audit-rollback.test.ts:97,107,111,120; tests/integration/awop-02-03-role-permission/read-and-defaults.test.ts:163,173,177; spec/requirements/02-project-access.md:69,81: 静的照合
- CASE|tests/integration/awop-02-03-role-permission/input-gates.test.ts|20|残す|CSRF不正や不正・余分なBodyを受け入れると、第三者によるRole変更や意図しない入力の保存につながる。|tests/integration/awop-02-03-role-permission/input-gates.test.ts:53,67; spec/requirements/02-project-access.md:81: 静的照合
- CASE|tests/integration/awop-02-03-role-permission/read-and-defaults.test.ts|24|残す|保存済みSessionとMembershipを用いたProject内GETの認可が壊れると、正当な利用者が権限を確認できないか、誤った主体に結果を返す。|tests/integration/awop-02-03-role-permission/read-and-defaults.test.ts:24,44; spec/requirements/02-project-access.md:107: 静的照合
- CASE|tests/integration/awop-02-03-role-permission/read-and-defaults.test.ts|55|残す|固定Roleごとの操作権限が変化するとMemberやViewerのアクセス境界が崩れる。廃止PATCHの単独拒否だけでは既定値とGET認可を代替できない。|tests/integration/awop-02-03-role-permission/read-and-defaults.test.ts:96,109,138,157,163; spec/requirements/02-project-access.md:69,81: 静的照合
- CASE|tests/integration/awop-02-03-role-permission/scope-and-admin-safety.test.ts|24|残す|他Projectへの読取や変更を許すと権限情報の漏出や別ProjectのMembership変更につながる。拒否後の行不変も確認する。|tests/integration/awop-02-03-role-permission/scope-and-admin-safety.test.ts:48,62,69; spec/requirements/02-project-access.md:107: 静的照合
- CASE|tests/integration/awop-02-03-role-permission/scope-and-admin-safety.test.ts|74|残す|非Adminによる変更を拒否しつつAdminによる正当な変更を保存できないと、権限昇格または参加者管理不能が生じる。|tests/integration/awop-02-03-role-permission/scope-and-admin-safety.test.ts:116,127,138; spec/requirements/02-project-access.md:81: 静的照合
- CASE|tests/integration/awop-02-03-role-permission/scope-and-admin-safety.test.ts|143|残す|最後のAdminを失う変更や廃止された権限編集を許すと、管理不能または固定権限の破壊が起きる。拒否後の行・Versionも確認する。|tests/integration/awop-02-03-role-permission/scope-and-admin-safety.test.ts:168,175,200,215,229,242; spec/requirements/02-project-access.md:77,133: 静的照合
- CASE|tests/integration/awop-02-08-project-access-production.test.ts|662|残す|実行中Taskがある参加者の権限変更・脱退時に関連状態の同期が失敗すると、実行継続やRunner Binding失効が不整合になる。Taskがない場合の成功と別Projectの保持も確認する。|tests/integration/awop-02-08-project-access-production.test.ts:829,912,944,972,988,996; .github/actions/run-foundation-database-gates/action.yml:16: 静的照合
- CASE|tests/integration/awop-02-10-project-creation-production.test.ts|35|残す|Project作成HTTPから実DBへ作成者Admin、設定、MapRoot、Role、Auditが揃わないと作成直後の製品状態が不完全になる。通常PRの明示的なDBゲートにも含まれる。|tests/integration/awop-02-10-project-creation-production.test.ts:78,101,123,135; .github/workflows/ci.yml:68,85: 静的照合
- CASE|tests/unit/initial-analysis-progress.test.ts|24|残す|進捗の再送、順序逆転、別Identityや終端後の報告を誤処理すると、表示が巻き戻るか別実行の進捗が混ざる。実DBテストは近いが通常PRの明示DBゲートではない。|tests/unit/initial-analysis-progress.test.ts:25,32,37; src/control-server/runner/initial-analysis-progress.ts:28,123; tests/integration/initial-analysis-progress.test.ts:86,94,101; .github/workflows/ci.yml:68: 静的照合
- CASE|tests/unit/initial-analysis-progress.test.ts|40|残す|未報告の旧Bindingを開始済みと表示したり、報告間隔だけで失敗扱いにすると利用者が実行状態を誤認する。旧行のnullに加え現在の遅延報告も対象。|tests/unit/initial-analysis-progress.test.ts:41,46,48,52; src/control-server/persistence/project-dashboard-read-model-map-mapping.ts:294,304; spec/requirements/09-interface-and-artifacts.md:97: 静的照合
- CASE|tests/unit/initial-analysis-progress.test.ts|55|残す|保存済みDraft、失敗、期限切れ、旧Generationを混同すると確認可能な成果を隠すか古い実行を現在の結果として表示する。実DB試験のDraft優先は近いが全分岐を代替しない。|tests/unit/initial-analysis-progress.test.ts:58,61,62,69; src/control-server/persistence/project-dashboard-read-model-map-mapping.ts:283,289,294; tests/integration/initial-analysis-progress.test.ts:159,165: 静的照合
- CASE|tests/unit/initial-analysis-progress.test.ts|73|残す|不正なProject・Map Versionを表示用Projectionが受け入れると、別Projectや壊れたMapを正常なBaselineとして返し得る。フィールドの読取順そのものより、入力拒否の検証に価値がある。|tests/unit/initial-analysis-progress.test.ts:81,83,84,87,97; src/control-server/persistence/project-dashboard-read-model-map-mapping.ts:355: 静的照合
- CASE|tests/unit/initial-analysis-progress.test.ts|101|残す|認証済みとして発行されていないPrincipalが進捗保存へ到達すると、Runnerになりすまして実行状態を変更できる。通常の不正Bearer拒否とは内部境界が異なる。|tests/unit/initial-analysis-progress.test.ts:101,103; src/control-server/runner/initial-analysis-progress.ts:41,46; src/control-server/runner/initial-analysis-production-transport.ts:100: 静的照合
- CASE|tests/unit/initial-analysis-progress.test.ts|106|残す|Bearer欠落や不正な進捗BodyがRouteを通ると、未認証報告や許可されないRaw Logが内部処理へ渡る。|tests/unit/initial-analysis-progress.test.ts:106,110,111; src/app/api/runner/v1/initial-analysis/progress/route.ts:15,20,25: 静的照合
- CASE|tests/unit/initial-analysis-progress.test.ts|115|残す|選択Repository、現在のBinding・Runner認可と一致しない古い進捗を表示すると、別実行の失敗や進行状況を誤認する。実DBの単一Binding試験では複数候補の選択を代替しない。|tests/unit/initial-analysis-progress.test.ts:123,131,137,149,155,158; src/control-server/persistence/project-dashboard-read-model-map-mapping.ts:540,554,558; tests/integration/initial-analysis-progress.test.ts:67: 静的照合

## Findings

- 報告（未検証）: 通常PRのcheckはRUN_DATABASE_INTEGRATION=0で実行される。.github/workflows/ci.yml:33では対象のDBテストのskipを成功したDB検証とみなせない。通常PRの明示DBゲートにはProject作成テストが含まれるが、全対象DBテストは含まれない。対象の一部を含むfoundation DBゲートはworkflow_dispatchである（.github/workflows/ci.yml:41,68,85,150; .github/actions/run-foundation-database-gates/action.yml:16）。
- 報告（未検証）: 初期解析の現行要件はRepository登録時の永続予約と条件成立後の自動開始であり、受付・実行・Draft・失敗・期限切れを区別する（spec/requirements/09-interface-and-artifacts.md:87,97）。同requirements内には明示開始とする記述も残るため（spec/requirements/08-maps.md:136）、旧開始経路のテストだけを現行進捗境界の代替とは扱っていない。
- 報告（未検証）: 削除可とする2件はいずれも条件付きであり、記載した代替検証を先に追加する必要がある。テスト実行や隔離DBの準備は依頼の制約に従い行っていない。

## Follow-up

- なし
