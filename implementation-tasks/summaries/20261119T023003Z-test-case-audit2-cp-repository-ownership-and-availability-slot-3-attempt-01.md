# test-case-audit2-cp-repository-ownership-and-availability 実行Summary

- Task: test-case-audit2-cp-repository-ownership-and-availability
- Worker: slot-3
- Attempt: a8fa1660-064f-42e4-a1e5-e19b4c1227d1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:30:03.272Z

## 実行結果

固定HEADを確認し、指定された43宣言すべてを読み取り専用で判定した。製品経路または削除時の代替を十分に確認できない3件は未判定とした。実DB・実App・テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f
- CASE|tests/integration/runner-availability.test.ts|115|残す|DB既定値、設定完了後の停止、現行Session照合と再送の収束が壊れると未準備Runnerが受領可能になる|src/control-server/runner-transport/runner-availability.ts:205、requirements/05-local-runner.md:56: 静的照合
- CASE|tests/integration/runner-availability.test.ts|139|残す|停止中も古い・未来・別世代・切断SessionをOFFLINEとし、読取が永続状態を変えない必要がある。unit 18はSession検索をmockするため実DBの境界を代替しない|src/control-server/runner-transport/runner-availability.ts:176、tests/unit/runner-availability.test.ts:18、requirements/05-local-runner.md:96: 静的照合
- CASE|tests/integration/runner-availability.test.ts|184|残す|再接続やRepository追加で手動停止が解除されると新規Taskを意図せず受領する|src/control-server/runner-transport/runner-availability.ts:194、requirements/05-local-runner.md:58: 静的照合
- CASE|tests/integration/runner-availability.test.ts|210|残す|他Owner、古いversion・世代・SessionやHeartbeat期限超過を許すと他人の操作や古い接続から受領可能になる|src/control-server/runner-transport/runner-availability.ts:112、requirements/05-local-runner.md:60: 静的照合
- CASE|tests/integration/runner-availability.test.ts|227|残す|Binding、Membership、権限、CredentialまたはRunnerの失効後にsetupやreconcileが通ると失効済みRunnerが利用可能になる|src/control-server/runner-transport/runner-availability.ts:90、requirements/05-local-runner.md:48: 静的照合
- CASE|tests/integration/runner-availability.test.ts|254|残す|同一versionでの同時RESUMEは片方だけ成功すべきで、競合制御の退行を検出する。ただしPAUSE競合は失敗後に再試行するため、初回の手動停止が失われないこと自体は証明しない|tests/integration/runner-availability.test.ts:254、src/control-server/runner-transport/runner-availability.ts:194: 静的照合
- CASE|tests/integration/runner-availability.test.ts|268|残す|Runner削除とreconcileが重なった後に旧Credentialが再利用できると失効を迂回する。競合結果を全順序で検証するテストではない|src/control-server/runner-transport/runner-registration-removal.ts:101、requirements/05-local-runner.md:70: 静的照合
- CASE|tests/integration/runner-availability.test.ts|508|残す|PAUSEとClaimの順序次第で新規受領を拒否し、先行した実行は維持する必要がある。実DBのClaim行と関連行を検査するが、eligibilityはfixture注入であり製品のRunner選択全体は証明しない|tests/integration/runner-availability.test.ts:499、requirements/05-local-runner.md:60: 静的照合
- CASE|tests/integration/runner-availability.test.ts|543|残す|Cancel後の整理が未確認のままreconcileでAVAILABLEになると新規Taskを受領し得る|src/control-server/runner-transport/runner-availability.ts:127、requirements/05-local-runner.md:104: 静的照合
- CASE|tests/integration/runner-availability.test.ts|566|未判定|並行読取が競合せずRunnerを変更しないことを実DBで確認する。削除には実DB上の並行読取と永続状態を同時に検証する近接代替の確認が必要|tests/integration/runner-availability.test.ts:139、src/control-server/runner-transport/runner-availability.ts:176: 静的照合
- CASE|tests/integration/runner-availability.test.ts|575|残す|Heartbeat更新とreconcileの実DB競合を再試行できないと生きているRunnerの接続が途切れる。unitの疑似競合ではDB競合の発生を代替しない|tests/unit/runner-availability.test.ts:193、src/control-server/runner-transport/runner-availability.ts:112: 静的照合
- CASE|tests/unit/runner-availability.test.ts|18|残す|各永続状態と受領意思に対し現在世代の新鮮なSessionを要求し、読取で意思を変えない。実DBテスト139はPAUSEDに限定される|tests/integration/runner-availability.test.ts:139、src/control-server/runner-transport/runner-availability.ts:176: 静的照合
- CASE|tests/unit/runner-availability.test.ts|52|残す|入力にOwnerや状態、余分な情報、不正versionを受け入れると操作境界が曖昧になる|src/control-server/runner-transport/runner-availability.ts:25、src/app/api/runner/v1/availability/route-implementation.ts:17: 静的照合
- CASE|tests/unit/runner-availability.test.ts|67|残す|未設定・手動停止・失効や未知状態をREADYと表示すると準備できていないRunnerを使えると誤認する|src/control-server/runner-transport/runner-availability.ts:64、src/control-server/analysis/automatic-initial-analysis.ts:60: 静的照合
- CASE|tests/unit/runner-availability.test.ts|84|残す|Browser書込みでSession・Origin・CSRFを欠く要求や偽Ownerを通すと他人のRunnerを操作し得る|src/app/api/auth/me/runners/[runnerId]/availability/route-implementation.ts:33、requirements/05-local-runner.md:60: 静的照合
- CASE|tests/unit/runner-availability.test.ts|112|残す|Device経路でHTTPS設定やBearerを欠く要求を通す、または内部例外を露出すると認証境界や情報保護が壊れる|src/app/api/runner/v1/availability/route-implementation.ts:4、requirements/05-local-runner.md:139: 静的照合
- CASE|tests/unit/runner-availability.test.ts|136|残す|認証拒否時の操作をrollbackせず、依存先例外を認証拒否と誤認すると永続化や障害判定を誤る。transactionはmockで実DB rollbackの証明ではない|src/control-server/runner-transport/runner-availability.ts:143、tests/unit/runner-availability.test.ts:174: 静的照合
- CASE|tests/unit/runner-availability.test.ts|159|残す|Cancel整理状態の読取障害を通常のPAUSEDとして扱うと障害を隠し安全条件を誤判定する|src/control-server/runner-transport/runner-availability.ts:127、requirements/05-local-runner.md:104: 静的照合
- CASE|tests/unit/runner-availability.test.ts|174|残す|savepoint・rollback・commitの失敗を通常の拒否として返すとtransaction失敗を見落とす|src/control-server/runner-transport/runner-availability.ts:143、tests/unit/runner-availability.test.ts:193: 静的照合
- CASE|tests/unit/runner-availability.test.ts|193|残す|transactionの各段階で競合した際の再試行回数と最終応答を誤ると、復旧可能な操作の失敗や障害の誤分類が起きる。実DB競合575はHeartbeat側で別経路|src/control-server/runner-transport/runner-availability.ts:143、tests/integration/runner-availability.test.ts:575: 静的照合
- CASE|tests/unit/runner-availability.test.ts|219|残す|raw query由来のserialization failureやdeadlockを通常障害と取り違えると競合を再試行できない|src/control-server/runner-transport/runner-availability.ts:143、tests/unit/runner-availability.test.ts:193: 静的照合
- CASE|tests/unit/runner-availability.test.ts|235|残す|依存先が拒否と同じ文字列の例外を投げた場合、内部障害を正規の認可拒否に偽装できると障害を隠す|src/control-server/runner-transport/runner-availability.ts:143、src/app/api/runner/v1/availability/route-implementation.ts:17: 静的照合
- CASE|tests/unit/control-server/repository-ownership/repository-ownership.test.ts|234|残す|別Project・別ユーザー・権限不足・脱退済みMembershipで登録を許すとProject管理権限を迂回する。mockのMembership検査で実DB失効競合の証明ではない|src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:963、requirements/02-project-access.md:115: 静的照合
- CASE|tests/unit/control-server/repository-ownership/repository-ownership.test.ts|250|残す|Branch・表示名・SSH/HTTPSの違いで同一Repositoryを別Identityにすると複数Projectへの重複登録を許す|src/control-server/persistence/repository-ownership/repository-ownership-input.ts:383、requirements/02-project-access.md:42: 静的照合
- CASE|tests/unit/control-server/repository-ownership/repository-ownership.test.ts|287|残す|既定portを別Identityにすると同一Repositoryの重複登録を許し、非既定portを潰すと別の接続先を同一視する|src/control-server/persistence/repository-ownership/repository-ownership-input.ts:383、tests/unit/control-server/repository-ownership/repository-ownership.test.ts:250: 静的照合
- CASE|tests/unit/control-server/repository-ownership/repository-ownership.test.ts|318|残す|既存のactive Identityを他Projectから登録する際に既存Project情報を返すと境界を越えた情報漏洩になる|src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:963、requirements/02-project-access.md:42: 静的照合
- CASE|tests/unit/control-server/repository-ownership/repository-ownership.test.ts|345|残す|登録・解除の競合や保存障害を誤分類したり競合拒否Auditを失うと利用者と監査で結果が不正確になる|src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:1128、tests/unit/control-server/repository-ownership/repository-ownership.test.ts:391: 静的照合
- CASE|tests/unit/control-server/repository-ownership/repository-ownership.test.ts|391|残す|保存競合の拒否Audit自体が失敗した場合に単なる競合として返すと監査欠落を隠す|src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:1027、tests/unit/control-server/repository-ownership/repository-ownership.test.ts:345: 静的照合
- CASE|tests/unit/control-server/repository-ownership/repository-ownership.test.ts|413|残す|安全条件解消後の解除・再登録で旧履歴が失われたり再登録Auditが欠落すると移動の経緯を追えない。阻止条件の個別検査は458と重なる|tests/unit/control-server/repository-ownership/repository-ownership.test.ts:458、requirements/02-project-access.md:46: 静的照合
- CASE|tests/unit/control-server/repository-ownership/repository-ownership.test.ts|458|残す|Task・Claim・Lease等の安全阻止理由を受けても解除すると実行中の所有関係を壊す。ただし阻止理由はfixture注入であり実DBからの検出は証明しない|src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:882、requirements/02-project-access.md:46: 静的照合
- CASE|tests/unit/control-server/repository-ownership/repository-ownership.test.ts|499|残す|古いrestore generationで登録・解除を許すと復元前の操作が現行状態を変更する。拒否AuditのProject範囲も検査するがDB競合はmock|src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:1128、requirements/02-project-access.md:115: 静的照合
- CASE|tests/unit/control-server/repository-ownership/repository-ownership.test.ts|571|残す|登録時のAudit追加が失敗してもRepositoryだけ残ると監査不能な変更になる。メモリtransaction fixtureのrollback検査であり実DB保証そのものではない|src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:963、requirements/02-project-access.md:46: 静的照合
- CASE|tests/unit/control-server/repository-ownership/repository-ownership.test.ts|602|未判定|直接再割当禁止とProject内比較は要件だが、このテストはmoveと比較helperを直接呼ぶ。製品が実際に選択する経路と代替検査を確認してから削除可否を判断する必要がある|src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:1183、requirements/02-project-access.md:44: 静的照合
- CASE|tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts|170|残す|Browser設定応答のProject・Repository・Runner表示や機密項目の除外が壊れると画面が誤表示し、内部情報が漏れる|src/app/api/projects/[projectId]/settings/route-implementation.ts:582、requirements/02-project-access.md:117: 静的照合
- CASE|tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts|225|残す|未認証・認可拒否・不正path・別Projectの読取結果を返すとProject境界を越えて設定が漏れる|src/app/api/projects/[projectId]/settings/route-implementation.ts:582、requirements/02-project-access.md:115: 静的照合
- CASE|tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts|275|残す|Runnerの状態と再接続表示の矛盾を受け入れるとBrowserが誤った接続状態を表示する|src/app/api/projects/[projectId]/settings/route-implementation.ts:582、tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:170: 静的照合
- CASE|tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts|313|残す|別ProjectのRepositoryやRunnerを読取モデルが返した場合、設定応答へ混入すると境界を越えて情報が漏れる。property読取順序自体は製品上の代替根拠としない|src/app/api/projects/[projectId]/settings/route-implementation.ts:582、requirements/02-project-access.md:117: 静的照合
- CASE|tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts|349|残す|serializer内部例外の詳細をそのまま外部に返すと内部情報を漏らす。異常な依存データを使った単体境界検査|tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:225、src/app/api/projects/[projectId]/settings/route-implementation.ts:582: 静的照合
- CASE|tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts|356|未判定|不正Runner項目や余分なfieldの拒否と凍結を直接検査する。凍結やplain object制約がBrowser経路で必要な失敗を防ぐか、既存のroute検査が代替するかの照合が不足|tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:275、src/app/api/projects/[projectId]/settings/route-implementation.ts:582: 静的照合
- CASE|tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts|378|残す|未検証の配布先を利用可能としてBrowserへ返すと利用者が安全確認されていないRunnerを取得し得る|src/control-server/persistence/project-settings-read-repository.ts:7、requirements/05-local-runner.md:167: 静的照合
- CASE|tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts|403|残す|process compositionが未設定でも成功応答する場合、未構成の設定サービスを利用可能と誤認する。このテストは未構成時の503のみで本番構成の成功を証明しない|src/app/api/projects/[projectId]/settings/route-implementation.ts:601、src/auth/server-bootstrap.ts:1320: 静的照合
- CASE|tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts|409|残す|永続層からProject範囲と保存済みMapの有無を誤って投影すると設定画面のRepository状態を誤る。テストはmock adapterの旧read形で、本人に選ばれるRunnerの実DB絞込みは証明しない|src/control-server/persistence/project-settings-read-repository.ts:687、src/control-server/persistence/project-settings-read-repository.ts:806: 静的照合
- CASE|tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts|505|残す|許可決定の主体・Project・操作・versionが不正でも読取を進めると別Projectや権限外の設定を返し得る|src/app/api/projects/[projectId]/settings/route-implementation.ts:582、requirements/02-project-access.md:115: 静的照合

## Findings

- 報告（未検証）: integration 254はPAUSE失敗後に再試行するため、初回競合で手動停止が失われないことまで保証しない。
- 報告（未検証）: integration 508は実DBのClaim関連行を検査するが、eligibilityをfixtureから注入しており、製品で選択されるRunnerを通した受領全体の代替ではない。
- 報告（未検証）: repository-ownership 458と571はそれぞれfixtureの阻止理由とメモリtransactionを検査する。実DBでの阻止理由の取得やrollbackを証明しない。
- 報告（未検証）: settings 409はmockされた旧read形を検査する。本人に表示されるRunnerが実DBで正しく選択されることの証明には使えない。

## Follow-up

- 未判定のintegration 566は、実DBでの並行読取と状態不変を検証する近接代替を確認する。
- 未判定のrepository-ownership 602は、製品の再割当・Project内比較経路と、その経路を通る代替テストを確認する。
- 未判定のsettings 356は、不正項目の各拒否がBrowser応答で防ぐ故障と、route経由の代替検査を照合する。
