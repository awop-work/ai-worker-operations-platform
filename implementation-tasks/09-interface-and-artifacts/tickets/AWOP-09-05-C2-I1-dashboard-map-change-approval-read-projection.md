# AWOP-09-05-C2-I1: Dashboard Map Change Approval Read projection

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（AWOP-09-05-C2のWeb実装と重複計上しない）
- 種別：C2 Integration Follow-up
- 対応要件：[04](../../../requirements/04-workflow.md) 7.9、[08](../../../requirements/08-maps.md) 13.5、13.9、[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2、16.1、16.4
- 対応AC：AC-09、AC-12
- 親チケット：AWOP-09-05-C2
- 関連親チケット：AWOP-09-05
- 依存：AWOP-09-05-C0-I1、AWOP-09-05-C0、AWOP-09-05-C1、AWOP-09-05-C1-I1、AWOP-09-05-C1-I2、AWOP-09-05-C1-I3、AWOP-08-09、AWOP-04-11（すべて`DONE`）
- 所有Repository：`awop-control-plane`

## 目的

AWOP-09-05-C2のWeb画面が、既存のserver-ownedなMap Change Approval／Human Gate状態をDashboard Task Readから安全に読み取れるControl Plane境界を提供する。既存のMap Change Approval判定・Human Gate永続化を再実装せず、Map不一致時だけWebが判断材料を表示できるようにする。

## Write Scope

- `src/control-server/persistence/project-dashboard-read-model.ts`：既存Dashboard GETのTask Read DTOへ、Project／Task Scopeを検証したMap Change ApprovalのRead-only projectionを追加する変更だけ。既存のMap Change Approval Reader／Human Gate／Evidenceのserver-owned状態を再利用し、Change Set、理由、Evidence参照、Match状態、Human Gate ID／Version、承認者表示、許可された選択肢、`requiresApproval`をsafe fieldだけで構成する
- `src/control-server/persistence/map-change-approval-reader.ts`：既存のauthoritative readerをDashboard Readへ再利用するために必要なsafe projection／normalizationの最小変更だけ。判定、承認、却下、差し戻し、Map更新のWrite semanticsは変更しない
- `src/app/api/projects/dashboard-read/route-serialization.ts`：上記Map Change Approval Read DTOを既存Dashboardの固定Responseへ安全に変換する変更だけ
- `tests/unit/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts`
- `tests/integration/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-05-C2-I1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

`src/app/project-dashboard/**`、既存DashboardのSession／Membership認証、`PROJECT_VIEW`認可、Map Change Approvalの判定・Apply、Human Gate DecisionのWrite Route、Map Version／Node／Task Impactの更新、Schema／Migration、Artifact本文、Runner、Protocol、Package、共有設定、Ticket、README、`EXECUTION_ORDER.md`、mainは変更しない。Map Change Approvalの既存server-owned情報で安全な投影を構成できない場合は、推測値やダミー値を返さず、`partial` Reportで不足する所有境界を返す。

## 対象

- [x] Task Readへ、現在のMap Change Approvalが存在する場合だけ、`mapChangeApproval`のsafe projectionを返す。Webが使用する`status`、`kind`、`judgmentType`、Change SetのID／Project／Task／Base Map Version／限定した変更要約、理由Code／safe summary、Evidence ID／kind／status／safe summary、Match状態、Human Gate ID／Version、現在の承認者表示、現在ユーザー待ち、許可された選択肢、`reasonCode`、`requiresApproval`を含める
- [x] Change Set、Human Gate、Evidence、Map／Task Impact、承認者が同一Project／Taskへserver-sideで束縛されることを検証し、越境、対象不一致、復元世代不一致、削除済み／未確認Evidence、対象を特定できない`OTHER` Gate、不完全なGate Versionまたは承認者状態はfail-closedにする
- [x] 既存の判定結果が通常一致／自動適用またはApproval不要の場合はApproval UIを生成するprojectionを返さず、既存Dashboard Readの他項目を変えない
- [x] Dashboard ReadがTask／Project／Map／Human Gate／Evidenceを書き換えず、Approvalの承認／却下／差し戻し操作を実行しないことを確認する

## 対象外

- Map Change Approvalの新しい判定、Change Set生成、理由の再計算、Map Version更新、Baseline適用、Task Impact更新
- Human Gateの作成、承認、却下、差し戻し、エスカレーション、Decision履歴の変更
- 新規公開Endpoint、Session／認証・認可規則、CSRF境界、Schema／Migration、既存Map／Evidence Repositoryの業務規則変更
- Web UI／Parser／Action、Integration Confirmation、汎用Graph Editor、完全Diff、Raw Log、Command出力、Credential、Token、Secret候補の返却
- Approval対象外の未確定JSONやMap Change Setのproposal全体をそのままDashboardへ返すこと

## 受け入れ条件

- [x] Map不一致またはNode同一性・統合・分割が未確定で、既存server-owned判定がApproval Requiredを示すTaskだけが、C2 Webの`mapChangeApproval`入力をProject／Task Scope付きで受け取れる。通常一致／自動適用では`null`またはApproval不要として安全に扱える
- [x] Change SetのID／対象、理由、Evidence参照、Git差分・検証記録・Verified Impact・Node同一性のMatch状態、Human Gate ID／Version、承認者、許可された`APPROVE`／`REJECT`／`RETURN`の選択肢が、既存契約とserver-owned状態から一致して投影される。Raw proposal、Evidence本文、完全Diff、Raw Log、秘密情報は返さない
- [x] 越境Project／Task、Change SetとTaskの不一致、Evidenceの不一致・未確認・削除済み、Gate対象不一致、Gate Version／現在承認者の欠落、復元世代不一致を成功値にせずfail-closedする
- [x] 既存のDashboard Read項目、Map／Artifact／Evidence Read、Integration Confirmation、Human Gateの一般表示およびSession／Project Scope境界を回帰させない
- [x] Read projectionが状態変更を発生させず、Map Change ApprovalのWrite operationを追加しない

## 検証

- [x] Unit Test：safe DTO、Change Set／理由／Evidence／Match／Gate Versionの投影、通常一致のApproval非表示、不正入力と越境のfail-closed
- [x] 専用`awop_test` DB Integration：Approval RequiredのDashboard Read、同一Project／Task束縛、Human Gate／Evidence／Map Versionの不一致拒否、Read-only不変性をskipなしで確認する
- [x] `npm run db:validate`、対象Typecheck、対象Lint、architecture／file-size check、`git diff --check`

## 実装メモ

既存の`PrismaMapChangeApprovalAuthoritativeStateReader`、`MapChangeApproval`の判定結果、`HumanGate`のVersion／reason、既存Evidence Read projectionを再利用する。Dashboard Read用にはWebが必要とするallowlistへ正規化し、承認操作は既存のHuman Gate境界へ委譲する。C2 attempt-01のWeb実装はこのTicketの受入後に、同じDashboard Responseへ接続する再検証対象とする。

## Coordinator開始ゲート（2026-09-22）

- C2 attempt-01の`partial` Reportを確認し、Web側のParser／表示判定／Test／局所Validationは成功している一方、production Dashboard ReadへMap Change Approval projectionを供給するControl Plane Pathが未接続であることを確認した。C2のWeb Write ScopeへControl Plane変更を混ぜず、本Ticketへ分離する。
- AWOP-09-05-C0-I1、AWOP-09-05-C0、AWOP-09-05-C1、AWOP-09-05-C1-I1〜I3、AWOP-08-09、AWOP-04-11を正式Ticket本文で確認し、依存はすべて`DONE`である。C2のWeb差分は別Repositoryのhandoffであり、本TicketのControl Plane依存を未完了にはしない。
- `project-dashboard-read-model.ts`、`map-change-approval-reader.ts`、Dashboard serializerの変更境界を確認した。Schema／Migration、Map／Human GateのWrite semantics、Web／Runner／ProtocolとのScope競合はないため、`none`／`control-plane`で`READY`へ昇格する。

## Coordinator回収記録

- C2 attempt-01は`partial`として`_collect AWOP-09-05-C2`済みである。C2はこの追補の受入と、受入後のproduction Web再検証が完了するまで`IN_PROGRESS`を維持する。

## Coordinator再試行記録（2026-09-22）

- C2-I1 attempt-01は`partial`として`_collect AWOP-09-05-C2-I1`済みである。Report記載の通常Validationは通過したが、Coordinatorが専用`awop_test` DB Integrationを有効化して実行したところ、DB接続後にDashboard Readの検証へ到達する前にfixtureの`parseTaskImpact`が`TASK_IMPACT_CONTRACT_INPUT_INVALID`で停止した。
- 原因は専用fixtureのTask Impact `mapVersion`参照に、既存の参照契約で許可されない`version`フィールドが含まれていたこと。外部／前提ブロッカーではないため`_block`せず、既存Task Impact契約に合わせてIntegration Test fixtureのみを修正し、同一Ticketを`none`／`control-plane`で再試行する。production parser、Map Change Approval判定、Human Gate／Evidence Write semanticsは変更しない。
- attempt-02回収後、Coordinatorがローカル`awop_test`へ明示接続して専用Integrationを再実行した。DB接続は成功したが、同じfixtureのMap Version参照に、`version`除去後も参照契約外の`baseCommitSha`および`repository`が残っており、`parseTaskImpact`が`TASK_IMPACT_CONTRACT_INPUT_INVALID`で停止した。これらも参照DTOへ混在させず、既存契約で許可されたProject／Map Version／Repository／kind／versionNumber／statusの境界にfixtureを合わせて再試行する。
- attempt-03回収後、Coordinatorがfixture修正後の専用Integrationを明示DB接続で実行した。Task Impactのparseは通過したが、Change Set保存時に、完全Map Version fixtureからoptimistic-lock用の`version`まで失われたため`MAP_VERSION_CONFLICT`となった。Task Impact用のreference-only fixtureは維持し、Change Set用の完全Map Versionだけ既存Map Domain fixtureと同じ`version=1`を保持するよう修正して再試行する。
- attempt-04回収後、Coordinatorが`version=1`修正済みfixtureを明示DB接続で実行した。Change Setの永続Current Map Version照合まで到達したが、`insertMapDomainFixture`が`map_versions.version`を省略してDB既定値`0`で作成するため、`version=1`は`MAP_VERSION_CONFLICT`になった。Change Set用完全Map Versionはこのfixtureの実DB状態に合わせて`version=0`とし、Task Impact用reference-only fixtureは変更しない。
- attempt-05回収後、Coordinatorが`version=0`修正済みfixtureを明示DB接続で実行した。DB接続、Task Impact検証、Change Set保存を通過したが、Dashboard Readの専用assertionで`task.mapChangeApproval?.changeSet.mapChangeSetId`が`undefined`となった。`readDashboardProjection`がnullになるauthoritative state整合条件、またはfixtureが既存契約に対して不足している箇所を切り分ける。fail-closed条件を弱めず、必要ならproduction projectionの最小修正またはfixtureの契約修正と追加Unit証拠を行う。
- attempt-06は`blocked`として回収した。Worker Reportの変更は、専用Integration fixtureを既存のconfirmed integration-evidence契約へ合わせる修正と、既存Dashboard Readのsafe projection／normalizationおよび専用Unit／Integration Testに限定され、通常Validation（focused 3件、全体1241件pass／0 fail、対象Typecheck、Lint、`db:validate`、architecture、file-size、`git diff --check`）を通過した。null projectionの原因は不完全なfixtureであり、fail-closed readerは維持されている。専用DB未接続だけを理由にWorkerは`blocked`を返したが、外部／前提ブロッカーとは扱わず、Coordinatorが受入検証を継続する。
- attempt-06回収後、Coordinatorが既存のローカル`awop_test`へ明示接続して専用Integrationをskipなしで実行した。Dashboard ReadのApproval Required projection、同一Project／Task束縛、Human GateのVersion／選択肢、Read-only不変性を`1 passed / 0 skipped / 0 failed`で確認した。変更パスはTicketのControl Plane Read-only Write Scopeと専用Testに限定され、Raw proposal／Evidence本文／秘密情報の返却、Approval Write operation、Schema／Migration変更はない。受入条件と検証ゲートを満たしたため、`AWOP-09-05-C2-I1`を`DONE`へ受け入れる。
- attempt-07の`completed` Reportを確認し、`_collect AWOP-09-05-C2-I1`で`REVIEW / completed`として回収した。attempt-06と同じ5 Pathに追加変更はなく、Focused Unit 3件、全体Test 1241件pass／0 fail／214 skip、対象Typecheck、Lint、`db:validate`、architecture、file-size、`git diff --check`が成功している。Coordinatorが同一Snapshotで実行した専用`awop_test` Integrationは`1 passed / 0 skipped / 0 failed`で、Scope束縛とRead-only不変性を確認済みである。受入条件と必要Evidenceを満たしたため、`_accept AWOP-09-05-C2-I1`を実行して`DONE`へ遷移する。
