# AWOP-09-05-C0-I1: Dashboard Map・Evidence Read Projection

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（AWOP-09-05-C0のWeb実装と重複計上しない）
- 種別：C0 Integration Follow-up
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2、14.3、16.1
- 対応AC：AC-09、AC-10、AC-12、AC-14
- 親チケット：AWOP-09-05-C0
- 関連親チケット：AWOP-09-05
- 依存：AWOP-04-11、AWOP-08-04、AWOP-09-03-C0-I1、AWOP-09-08（すべて`DONE`）
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/persistence/project-dashboard-read-model.ts`（既存Dashboard GETのRead-only projectionへMap／Artifact／Evidenceの必要項目を接続する変更だけ）
- `src/app/api/projects/dashboard-read/route-serialization.ts`（上記projectionのMap／Artifact／Evidenceを既存Session／Project Scopeの固定DTOへ変換する変更だけ）
- `tests/unit/awop-09-05-c0-i1-dashboard-map-evidence-read.test.ts`
- `tests/integration/awop-09-05-c0-i1-dashboard-map-evidence-read.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-05-C0-I1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

既存のDashboard Route、Session／Membership認証、`PROJECT_VIEW`認可、Map／Artifact／Evidenceの業務状態・書込み処理、Schema／Migration、既存Domain／Persistenceの業務規則、Web、Runner、Protocol、Package、共有設定、AWOP-10-04-C0のPath、既存Test、Ticket status、README、`EXECUTION_ORDER.md`、mainは変更しない。既存Read Portから必要な値を構成できない場合は推測値やダミー値を追加せず、`partial` Reportで不足する所有境界を返す。

## 目的

AWOP-09-05-C0の既存Web差分が、既存のDashboard GETからBaseline Map、初期解析、Draft、Version、Artifact、Integration EvidenceをProject／Task Scope付きで読み取れるControl Plane境界を提供する。

## 対象

- [x] Dashboard responseのProjectとTaskへ、既存Web adapterが利用する`map` Read DTOを供給する。DTOは`initialAnalysis`、`baseline`、`draft`、`updateStatus`を持ち、初期状態は未初期化として安全に表現する
- [x] `initialAnalysis`へ対象Repository、Repository表示名、基準Branch、Runner表示名、read-only、AI利用、Provider表示名、開始可否、disabled理由をserver-ownedな既存情報から投影する。Credential、Token、Secret候補、Raw Logは返さない
- [x] `baseline`／`draft`へMap Version ID、Map種別、状態、Version番号、Repository、基準Branch／Commit、作成者表示名、作成日時をProject Scopeへ束縛して投影する
- [x] Taskへ閲覧可能なArtifact一覧とEvidence一覧を返し、Artifact本文、Raw Log、完全Diffを返さず、Evidenceはsafe summaryとprovenanceだけを返す
- [x] 既存のTask状態、Runner、Human Gate、Validation、Operation、Cancel後処理のRead contractと、restore generationの境界を維持する

## 対象外

- Map初期解析、Draft、Map Version、Artifact、Evidenceの作成・編集・確定・送信・削除の変更
- 新しい公開Endpoint、認証・認可規則、Schema／Migration、Domain状態、Transaction／Concurrency規則の追加
- Web UI／Parser、Integration Confirmation、Map Change Approval、Runner／Protocolの変更
- Artifact本文、完全Diff、Raw Log、Command出力、Credential、Token、Secret候補の取得・表示
- Control Planeからの外部サービス接続、Resource作成、Credential操作、無関係なDashboard機能の変更

## 受け入れ条件

- [x] 認証済みProject MemberのDashboard GETだけが、既存のProject Scope／`PROJECT_VIEW`境界内のMap／Artifact／Evidenceを返す。未参加Project、越境Task、越境Map／Evidence、restore generation不一致はFail-closedになる
- [x] Project-levelおよびTask-levelの`map`が、初期解析、Baseline、Draft、更新状態を推測なしで返し、未初期化状態と取得不能状態を成功値として混同しない
- [x] Artifactは閲覧可能なMetadataだけを返し、閲覧権限外・非公開・未検査・削除済みの内容を返さない。Artifact本文を自動取得しない
- [x] EvidenceはTask／Projectへserver-ownedに束縛され、Evidence ID、kind、safe summary、status、作成元表示名、関連Artifact ID、作成日時を返す。秘密情報、Raw Log、絶対Path、Command出力を含めない
- [x] GET／projectionはTask、Execution、Queue、Claim、Lease、Reservation、Map、Artifact、Evidence、Auditその他の状態を変更しない
- [x] 既存のDashboard Read APIとWeb C0 adapterの互換性を保ち、Map／Artifact／Evidence以外の既存Response項目とfail-closed境界を変更しない

## 検証

- [x] Unit Test：Map DTO、未初期化／Draft／Baseline状態、Artifact閲覧境界、Evidence provenance、safe summary、cross-Project／cross-Task／restore generation不一致の拒否
- [x] 専用`awop_test` DB Integration：初期解析、Baseline／Draft、Artifact、EvidenceのProject／Task結合、閲覧不可／削除済み除外、Read-only不変性をskipなしで確認する
- [x] `npm run db:validate`、対象Typecheck、対象Lint、architecture／境界検査、`git diff --check`

## Coordinator開始ゲート（2026-09-21）

- AWOP-04-11、AWOP-08-04、AWOP-09-03-C0-I1、AWOP-09-08を正式Ticket本文で再確認し、4件すべて`DONE`であることを確認した。Map初期解析／Draft／Versionの保存契約、Integration Evidence、Artifact Metadata／Project境界、既存DashboardのSession／Project Scope Read APIを依存Evidenceとする。
- AWOP-09-05-C0 attempt-01のWeb部分成果がこのRead DTOを必要としているが、WebのWrite ScopeへControl Plane変更を混ぜない。本Ticketは既存Dashboard GETのRead projection／serializerだけを所有し、C0のWeb差分は本Ticket受入後に再確認する。
- AWOP-10-04-C0のWrite Scope（Restore世代、Outbox、Runner登録、Session失効）とは変更Pathが重複しない。Schema／Migration、認証・認可、既存Domain状態変更を追加しない。
- 専用DBはCoordinatorが同一Snapshotで確認するため、Workerは`none`／`control-plane`でDispatchする。Worker環境のDB実行事故は本Ticketを`BLOCKED`へ変更する根拠にしない。

## Coordinator再検証記録（2026-09-21、attempt-01）

- Reportは`completed`として確認し、`_collect AWOP-09-05-C0-I1`を実行したが、既に`REVIEW`へ収集済みだった。変更PathはI1のWrite Scope内で、Unit 1/1、対象TypeScript、対象Lint、`db:validate`、`git diff --check`をCoordinator同一Snapshotで再確認した。
- 専用loopback `awop_test` Integrationをskipなしで実行したところ、I1追加Fixtureの`artifact_metadata_kind_check`により1/1失敗した。Fixtureが現行Schemaで許可されない`TASK_SUMMARY`／`RAW_LOG`を`artifact_metadata.artifact_kind`へ挿入しており、Map／Artifact／Evidence Read projection本体の受入Evidenceは未成立である。
- これは修正可能なTest Fixture不整合であり、外部前提の`BLOCKED`ではない。I1は`IN_PROGRESS`を維持し、Fixtureを現行Artifact kind契約へ修正して専用DB Integrationを再実行するようWorkerへ返す。I1受入、C0再受入、C1／C2開始、親Acceptanceは保留する。

## Coordinator再検証記録（2026-09-21、attempt-02）

- attempt-02 Reportを確認し、`_collect AWOP-09-05-C0-I1`で`REVIEW / partial`として回収した。WorkerはI1のUnit 1/1、対象Lint、repository-maintenance TypeScript、`db:validate`、architecture、file-size、`git diff --check`を成功させ、FixtureのArtifact kindを現行契約へ修正した。
- Coordinatorが同一Snapshotで専用loopback `awop_test` Integrationを再実行した結果、前回のSchema違反は解消したが、Fixtureの固定`normalized_identifier=awop-integration`が前回失敗時の残存Repositoryと衝突し、1/1失敗した。失敗時cleanupがFixture生成前の例外を覆えておらず、専用DB内に今回の明示的な`map-evidence-*`テストレコードが残ったため、対象Project／Userと依存行だけをcleanupした。
- I1本体のRead projectionはまだ専用DB Evidence未成立である。固定識別子の一意化と、Fixture setup失敗時も残存しないcleanupを追加し、専用DB Integrationを再実行するようWorkerへ返す。修正可能なTest不備のため`_block`は使わず、I1は`IN_PROGRESS`を維持する。

## Coordinator再検証記録（2026-09-21、attempt-03）

- attempt-03 Reportを確認し、`_collect AWOP-09-05-C0-I1`で`REVIEW / partial`として回収した。WorkerはRepository identifierの一意化、setup途中例外時のcleanup、Unit 1/1、対象Lint、`db:validate`、対象TypeScript、architecture、file-size、`git diff --check`を成功させた。
- Coordinatorが専用loopback `awop_test`で再実行したところ、固定identifier衝突は解消し、setup途中のcleanupも残存件数0で確認できた。一方、未検査ArtifactのFixtureに現行Schemaで許可されない`scan_status=PENDING`が残っており、`artifact_metadata_scan_status_check`で1/1失敗した。
- `scan_status=UNSCANNED`など現行契約値へFixtureを修正し、専用DB Integrationを再実行する。これは修正可能なTest不備であり、`_block`は使わずI1を`IN_PROGRESS`に保持する。

## Coordinator再検証記録（2026-09-21、attempt-04）

- attempt-04 Reportを確認し、`_collect AWOP-09-05-C0-I1`で`REVIEW / partial`として回収した。Workerは未検査Artifactの`scan_status`を`UNSCANNED`へ修正し、Unit 1/1、対象Lint、`db:validate`、対象TypeScript、architecture、file-size、`git diff --check`を成功させた。
- Coordinatorの専用loopback `awop_test`実行では未検査Artifactの制約違反は解消したが、削除済みArtifact Fixtureが`body_state=ATTACHED`と`deleted_at`を併用し、現行`artifact_metadata_lifecycle_fields_check`で1/1失敗した。setup途中のcleanupは動作し、対象Prefixの残存件数は0だった。
- 削除済みFixtureを現行契約の`body_state=DELETED`、`deleted_at`、非空`deletion_reason`へ修正し、専用DB Integrationを再実行する。修正可能なTest不備のため`_block`は使わずI1を`IN_PROGRESS`に保持する。

## Coordinator再検証記録（2026-09-21、attempt-05）

- attempt-05 Reportを確認し、`_collect AWOP-09-05-C0-I1`で`REVIEW / partial`として回収した。Workerは削除済みArtifact Fixtureを`DELETED`、`deleted_at`、非空`deletion_reason`へ修正し、Unit 1/1、`db:validate`、対象Lint、対象Validation、`git diff --check`を成功させた。
- Coordinatorが最終Snapshotで専用loopback `awop_test` Integrationを実行し、I1の必須DBケース`1/1 pass`（skip 0）を確認した。Project／Task Scope、Map／Artifact／EvidenceのRead projection、未検査／削除済み除外、Read-only件数不変性を確認し、実行後のFixture残存件数も対象6種すべて0だった。
- Worker環境では同DBを利用できないためReportは`partial`だが、必須DB GateはCoordinator側で成立した。受入CLIの`completed` Report要件を満たすため、最終局所Validationのみを再Dispatchし、I1の受入判定を行う。

## Coordinator Dispatch（2026-09-21、attempt-01）

- 依存4件、既存DashboardのSession／Project Scope、AWOP-10-04-C0との変更Path非重複、Read-only Write Scopeを確認し、`READY`へ昇格した。
- `none`／`control-plane`でworker-1へattempt-01をDispatchした。Map／Artifact／Evidenceの実差分、専用DB Evidence、対象Validationを回収するまで`_accept`／`_block`は実行しない。

## Coordinator受入記録（2026-09-21、attempt-06）

- attempt-06の`completed` Reportを確認し、`_collect AWOP-09-05-C0-I1`で`REVIEW / completed`として回収した。最終差分のI1対象PathはWrite Scope内で、attempt-06自体の変更Pathはなく、既存I1実装・Fixture修正と並行するAWOP-10-04／他Ticket差分を混在させていない。
- I1 Unit 1/1、対象Lint、repository-maintenance TypeScript、`db:validate`、architecture／file-size、`git diff --check`を確認した。全体TypeScriptのrunner-registration／remote-cancel診断はI1変更外で、I1固有診断はない。
- Coordinator同一Snapshotの専用loopback `awop_test` Integration 1/1 pass、skip 0、Project／Task Scope、Map／Artifact／Evidenceの安全なRead projection、未検査／削除済み除外、Read-only件数不変性、実行後Fixture cleanup残存0を確認した。
- AC-09／AC-10／AC-12／AC-14のI1 Read境界を満たすため、I1を`DONE`へ受入する。AWOP-09-05-C0のWeb側再受入と、親のC1／C2はこのI1受入後に進める。
