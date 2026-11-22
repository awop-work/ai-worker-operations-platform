# test-case-audit2-cp-contract-version-and-request-api 実行Summary

- Task: test-case-audit2-cp-contract-version-and-request-api
- Worker: slot-3
- Attempt: cfc247b6-7b5e-49e8-b12e-90dca234f57c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:34:51.755Z

## 実行結果

固定HEAD e093d39b45979b5e05303a6bb7f6600b8e4b0c6fを読み取り専用で調査した。40宣言のうち3件を削除可、36件を残す、1件を未判定とした。DBを使う代替テストは専用DBでの実行条件があり、今回は実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。テスト実行、DB操作、外部接続は行っていない。
- CASE|tests/unit/awop-03-05-d0-contract-version-store.test.ts|112|残す|scopeが禁止範囲と重なる入力でtransaction開始前に拒否できなければ、不正契約の保存や不要なロックが起きる|src/control-server/persistence/task-contract-version/store.ts:775、requirements/03-request-contract.md:159: 確認
- CASE|tests/unit/awop-03-05-d0-contract-version-store.test.ts|127|残す|別のrepository入口でも不正契約をtransaction前に拒否する保証であり112とは入口が異なる|tests/unit/awop-03-05-d0-contract-version-store.test.ts:127、src/control-server/persistence/task-contract-repository.ts: 確認
- CASE|tests/unit/awop-03-05-d0-contract-version-store.test.ts|148|残す|初回appendでRootとVersionの作成、内容とdigestの復元が壊れると契約を正しく参照できない。実DBテストは近いが初回Rootの作成と返却内容全体は同じ形で検証していない|src/control-server/persistence/task-contract-version/store.ts:644、tests/integration/awop-03-05-d0-contract-version-store.test.ts:318: 確認
- CASE|tests/unit/awop-03-05-d0-contract-version-store.test.ts|149|削除可|改訂時の旧Version保持と番号増加は実DBで同じstoreを通して検証済みで、上書きによる承認内容の破壊を検出できる|tests/integration/awop-03-05-d0-contract-version-store.test.ts:324、requirements/03-request-contract.md:191: 確認
- CASE|tests/unit/awop-03-05-d0-contract-version-store.test.ts|150|削除可|最新Version承認後に古い未承認Versionへ戻る故障は、2件作成後に最新を承認する実DBテストで検出できる|tests/integration/awop-03-05-d0-contract-version-store.test.ts:329、tests/integration/awop-03-05-d0-contract-version-store.test.ts:365: 確認
- CASE|tests/unit/awop-03-05-d0-contract-version-store.test.ts|151|残す|不正な指定digestでの保存拒否と更新・削除拒否を合わせて検証する。実DB側は後者を検証するが前者の代替は確認できていない|tests/integration/awop-03-05-d0-contract-version-store.test.ts:352、src/control-server/persistence/task-contract-version/store.ts:775: 確認
- CASE|tests/unit/awop-03-05-d0-contract-version-store.test.ts|152|残す|保存済みdigest破損時に内容を正常な契約として返すと承認対象の同一性が失われる|src/control-server/persistence/task-contract-version/store.ts:545、requirements/03-request-contract.md:197: 確認
- CASE|tests/unit/awop-03-05-d0-contract-version-store.test.ts|153|削除可|transaction束縛storeが外側のtransactionに参加しなければ部分保存が残る。実DBテストがappend後の外側rollbackとRoot・Versionの不存在を検証する|tests/integration/awop-03-05-d0-contract-version-store.test.ts:384、src/control-server/persistence/task-contract-version/store.ts:841: 確認
- CASE|tests/unit/awop-03-05-d0-contract-version-store.test.ts|155|削除可|公開storeのappendを実行時に差し替えた場合の委譲先を検証しているが、製品上の契約保存・Version追加は実DBテストが直接検証する。差し替えへの追従自体を要求する製品経路は確認できない|src/control-server/persistence/task-contract-version/store.ts:798、tests/integration/awop-03-05-d0-contract-version-store.test.ts:324: 確認
- CASE|tests/unit/awop-03-05-d0-contract-version-store.test.ts|174|残す|Repository評価の保存後に評価だけ改ざんされた場合、digest照合が漏れると承認根拠が変わる。実DB側の近接テストは保存・再読込を検証するが改ざん拒否までは確認していない|src/control-server/persistence/task-contract-version/store.ts:539、tests/integration/request-intake-conversation.test.ts:1030: 確認
- CASE|tests/integration/awop-03-01-request-api/in-memory-api.test.ts|28|残す|読取repositoryの未発見、入力・Versionエラー、予期せぬ障害の分類を失うと欠落と障害を取り違える|src/control-server/request/request-api.ts:370、src/control-server/request/request-api.ts:583: 確認
- CASE|tests/integration/awop-03-01-request-api/in-memory-api.test.ts|58|残す|Requester本人の作成から未承認Request読取までが壊れるとチャット開始後に自分の依頼を確認できない|src/app/api/projects/[projectId]/requests/route-implementation.ts:391、requirements/03-request-contract.md:70: 確認
- CASE|tests/integration/awop-03-01-request-api/in-memory-api.test.ts|93|残す|他人、管理者、別Projectに未承認Requestの存在や内容が見えると秘密性が失われる|requirements/03-request-contract.md:130、tests/integration/awop-03-01-request-api/in-memory-api.test.ts:110: 確認
- CASE|tests/integration/awop-03-01-request-api/in-memory-api.test.ts|144|残す|呼出側のID指定や別ProjectのID推測を通すとID衝突や存在漏えいが起きる。93は生成済みIDの読取拒否を扱う|tests/integration/awop-03-01-request-api/in-memory-api.test.ts:156、tests/integration/awop-03-01-request-api/in-memory-api.test.ts:175: 確認
- CASE|tests/integration/awop-03-01-request-api/in-memory-api.test.ts|269|残す|作成権限を失っても閲覧可能な本人の読取と変更拒否を区別できなければ、閲覧不能または権限外の変更が起きる。fixtureの権限切替と実際のRole変更は同一ではない|src/app/api/projects/[projectId]/requests/route-implementation.ts:294、requirements/02-project-access.md:107: 確認
- CASE|tests/integration/awop-03-01-request-api/in-memory-api.test.ts|333|残す|会話の本文と順序を本人に返し、他人には隠す経路が壊れると会話漏えいまたは履歴欠落が起きる。93はRequest本体の読取を対象とする|tests/integration/awop-03-01-request-api/in-memory-api.test.ts:350、requirements/03-request-contract.md:130: 確認
- CASE|tests/integration/awop-03-01-request-api/in-memory-api.test.ts|401|残す|古いVersionによる状態変更や取下げ後の再遷移を許すとRequestの状態と監査記録が不整合になる。DB側はrepositoryを検証しHTTP応答全体の代替ではない|tests/integration/awop-03-01-request-api/in-memory-api.test.ts:433、tests/integration/awop-03-01-request-api/database-integration.test.ts:38: 確認
- CASE|tests/integration/awop-03-01-request-api/in-memory-api.test.ts|487|残す|CSRFなしの変更や未知の主体フィールドを受け入れると利用者の意図しないRequest作成につながる|tests/integration/awop-03-01-request-api/in-memory-api.test.ts:490、src/app/api/projects/[projectId]/requests/route-implementation.ts:191: 確認
- CASE|tests/integration/awop-03-01-request-api/in-memory-api.test.ts|524|残す|実際のinternal API境界を設定したBrowser入口で空bodyの開始が拒否されたり権限検査が抜けたりするとチャット開始またはアクセス制御が壊れる|src/app/api/projects/[projectId]/requests/route-implementation.ts:707、tests/integration/awop-03-01-request-api/in-memory-api.test.ts:527: 確認
- CASE|tests/integration/awop-03-01-request-api/in-memory-api.test.ts|560|残す|validatorが拒否・例外・不正getterを返す際の安全な400と後続認証・認可の不実行を検証する。524は正常なvalidatorの経路である|tests/integration/awop-03-01-request-api/in-memory-api.test.ts:565、src/app/api/projects/[projectId]/requests/route-implementation.ts:707: 確認
- CASE|tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts|116|未判定|Project・Task・Snapshot不一致でEvidenceを書かない保証だが、調査範囲では対象workflowの呼出しが実DBテストに限られ、現行製品の到達経路を確認できない。旧入口の利用有無を示す根拠が必要|src/control-server/workflow/integration-confirmation-evidence-workflow.ts:156、tests/integration/awop-04-12/done-condition-fault-evidence.test.ts:427、src/control-server/workflow/integration-confirmation-production-composition.ts:770: 製品到達性が不足
- CASE|tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts|153|残す|統合未確認時にWAITING理由、候補、必要Evidenceを失うと担当者が解決方法を判断できない|src/control-server/workflow/integration-confirmation-web-operation.ts:446、requirements/04-workflow.md:226: 確認
- CASE|tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts|174|残す|一致する対象とEvidenceから統合確定後にDONE条件を再評価できなければ完了判断が誤る|src/control-server/workflow/integration-confirmation-web-operation.ts:446、requirements/04-workflow.md:228: 確認
- CASE|tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts|193|残す|検証Snapshotと異なる内容digestを統合済みとして扱うと未検証の変更を完了できる|src/control-server/workflow/integration-confirmation-contract.ts:605、requirements/04-workflow.md:228: 確認
- CASE|tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts|214|残す|候補とEvidenceがあってもRunnerがOfflineならDONEへ進めない条件を確認する|src/control-server/workflow/integration-confirmation-web-operation.ts:585、requirements/04-workflow.md:228: 確認
- CASE|tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts|231|残す|候補やSnapshotが未取得のOffline状態でも再確認が必要と表示できなければ、取得前にエラーになるか誤って完了可能になる。214とは入力状態が異なる|tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts:231、src/control-server/workflow/integration-confirmation-web-operation.ts:436: 確認
- CASE|tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts|245|残す|main以外のSnapshot基準Branchに一致する正当な統合を受け付けなければ対象Taskが完了できない|src/control-server/workflow/integration-confirmation-contract.ts:605、src/control-server/workflow/integration-confirmation-production-composition.ts:591: 確認
- CASE|tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts|277|残す|Snapshotと異なる基準Branchの候補を受け入れると別Branchへの統合を完了と誤認する|src/control-server/workflow/integration-confirmation-contract.ts:605、requirements/04-workflow.md:228: 確認
- CASE|tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts|306|残す|Commitが分かっていてもPR対象に番号がなければ対象を一意に照合できず、別PRのEvidenceと結び付く|src/control-server/workflow/integration-confirmation-contract.ts:565、requirements/04-workflow.md:226: 確認
- CASE|tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts|327|残す|PR番号と異なるURLのEvidenceを受け入れると異なる統合先を表示・確定する恐れがある|src/control-server/workflow/integration-confirmation-contract.ts:497、tests/unit/awop-04-11-d2-integration-confirmation-waiting.test.ts:327: 確認
- CASE|tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|370|残す|不正な確認結果をfact writerに渡したとき更新・監査・履歴が生じると無効な完了事実が保存される|src/control-server/task-assignment/implementation-done-fact-repository.ts:350、tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:370: 確認
- CASE|tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|398|残す|一部DONE条件が未成立の統合確認でWAITINGからREVIEWへ戻し履歴と監査を残す。実DB側は主要遷移を検証するがこのテストのrestore generationなどは別途確認が必要|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:346、tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:417: 確認
- CASE|tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|421|残す|各必須DONE条件が個別に欠けた場合の誤完了を防ぐ。実DBの部分条件ケース1件だけでは各条件の欠落を代替しない|tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:421、requirements/04-workflow.md:251: 確認
- CASE|tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|436|残す|WAITINGとREVIEWの両入口から全条件成立時のDONE、Versionと履歴を検証する。近接実DBテストはWAITING起点である|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:382、src/control-server/task-assignment/implementation-done-fact-repository.ts:719: 確認
- CASE|tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|460|残す|Project、担当者、状態、古いVersion、Runner、Execution、候補、Evidence、二重確認を再検査しなければ他人や古い結果で完了事実を書ける|src/control-server/task-assignment/implementation-done-fact-repository.ts:582、src/control-server/task-assignment/implementation-done-fact-repository.ts:606: 確認
- CASE|tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|539|残す|直接注入されたfact writerの担当者拒否がWeb境界でアクセス拒否として伝わらないと利用者に誤った結果を返す。production compositionは別のエラー変換も行うため、このテスト単独では本番変換の代替にならない|tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:539、src/control-server/workflow/integration-confirmation-production-composition.ts:520: 確認
- CASE|tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|551|残す|Browser側のdoneEligible改ざんをサーバー再計算と照合しなければ未成立条件を無視してDONEにできる|src/control-server/task-assignment/implementation-done-fact-repository.ts:666、src/control-server/task-assignment/implementation-done-fact-repository.ts:691: 確認
- CASE|tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|565|残す|監査または履歴失敗時にfactと遷移が残ると完了記録が追跡不能になる。実DB側は監査失敗を検証するが履歴失敗は同一ケースではない|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:452、tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:576: 確認
- CASE|tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|588|残す|同一Versionの同時確認で一方だけが成功し他方がVersion競合となる必要がある。実DB側も勝者1件を検証するが敗者のコードと同時到着の制御はこのテストと異なる|tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:501、tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:594: 確認
- CASE|tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts|626|残す|OPEN Human Gateがある状態でDONEを許すと未解決の人手判断を迂回できる|src/control-server/task-assignment/implementation-done-fact-repository.ts:640、requirements/04-workflow.md:251: 確認

## Findings

- 報告（未検証）: 削除可とした149、150、153の代替は同一storeを利用する実PostgreSQLテストである。専用DB条件によるskipを成功と扱わず、削除を実施する際は対象CIで必須実行されることも確認する必要がある。
- 報告（未検証）: 116は現行製品からの到達性を確認できなかったため、旧経路と断定して削除を推奨していない。

## Follow-up

- 116の判定には、Integration Confirmation Evidence workflowを現行製品が呼び出す入口、または廃止済みであることを示す根拠が必要。
