# AWOP-02-12-C0: 作成者RoleのAPI保護

- 状態：DONE
- 優先度：P1
- Group Branch：delivery/awop-02-12-creator-role-20261002
- Integration target：develop（Control Plane／Web）
- 見積もり：1人日
- 親：AWOP-02-12
- 所有Repository：awop-control-plane
- 依存：AWOP-02-02、AWOP-02-03（DONE）

## Write Scope

- `src/control-server/persistence/membership-repository.ts`
- `src/app/api/projects/[projectId]/members/`
- `src/control-server/authorization/`（Membership Role変更の拒否変換だけ）
- `tests/unit/membership-repository.test.ts`
- `tests/project-members/awop-09-19-c16-membership-read.test.ts`
- `tests/integration/awop-02-02-membership-lifecycle.test.ts`
- `tests/integration/awop-09-19-c16-membership-invite-read/`

- `tests/unit/role-permission-mutation.test.ts`
- `tests/unit/awop-09-23-member-removal/route.test.ts`

## 目的・契約

親とrequirements/02-project-access.mdの作成者Admin固定を実装。Project.createdByUserIdをサーバーで読んで、作成者へのMember／Viewer変更をTransaction内で拒否し、書込み・監査・callbackの副作用を残さない。Actorが作成者本人でも別Adminでも同じ規則。呼出経路によりenforceAdminSafetyがfalseでも保護を抜けない。通常参加者の変更、Version、Session／Project、最後のAdmin保護を保持。

MembershipReadRecordとGET membersの各Memberへ必須boolean isProjectCreatorを追加し、保存済みProjectの作成者だけtrueとする。新Schema、依存、Protocol package pin変更は不要。共有serializerが他Routeにも使われる点を確認する。エラーは既存の適切な403／409拒否へ明示的に変換し、503に隠さない。Web契約はこのbooleanで固定。

## 受け入れ条件

- [x] 作成者本人・別Adminの降格拒否と副作用なし、通常参加者変更、別Project境界が成立
- [x] メンバーRead ModelとAPIがisProjectCreatorを正しく返す
- [x] 必要最小限の既存認可テスト・型検査・専用DB Integrationが成功

## Handoff・検証

choose-effective-testsを使い、既存Testへ意味のあるケースを追加・調整する。多数のテストや同じ成功済み全体検証を反復しない。Profile local-test-dbが使う専用awop_testの隔離Schemaのみ使い、今回Schema残存0件を確認。開発DB／Stagingは使わない。既存Runner配布MetadataのCP差分に触れない。外部依存取得、Commit、正式Ticket／Summary変更は禁止。

## Attempt 2からの継続

partialを回収。新しいProject読取と必須isProjectCreatorに対応する既存Fixture 2ファイルをScopeへ追加した。既存12件の同一Snapshotで成功済みUnitは繰り返さず、このFixture修正とCreator拒否変換を直接確認する検証、Test型検査、DB Integrationへ進む。

Coordinatorが専用awop_testへ隔離Schema `awop_02_12_1790876271` を作成し、既存Migrationを全件適用済み。所有Repositoryの既存`.env.local`からTEST_DATABASE_URLだけを内部で読むことができる。URLはloopbackかつdatabase awop_test、開発DBと別のidentityであることを確認し、queryのschemaを上記値に置き換えて、RUN_DATABASE_INTEGRATION=1とTEST_DATABASE_URLへ渡す。値は表示・Reportへ転載しない。既存MigrationやDB resetは再実行せず、Ticket内のMembership lifecycleとMembership／Invite read Integrationを実行する。必要なImport設定は既存のjiti／compiled alias rewrite経路を利用する。今回作成SchemaだけをDropし残存0件を確認する。接続可能性はCoordinatorが確認済み。

## Attempt 3回収後の修正範囲

Reportは回収済み。Workerの接続制限は業務BlockerにせずIN_PROGRESSを保持する。Coordinatorの専用DB接続で実行した結果、Membership／Invite読取3件は成功。Membership lifecycleはProjectRole初期化不足による外部キー違反で4件、cleanupはAutomation Settingsの外部キー違反で失敗した。読み込み失敗ではなく既存Fixtureの現行Schema対応不足と判明した。

今回Workerはlifecycle FixtureのProjectRole初期化と依存順cleanupだけ修正し、型検査・diffチェックを行う。成功済みUnit・Read Integrationを再実行しない。製品コード変更、DB接続再試行、Migration／reset／Schema削除は不要。最終DB検証と隔離Schema削除はCoordinatorが担当し、そのEvidenceを子・親の受入に使用する。Fixture修正のcompleted Reportを提出する。

## Coordinator最終検証

Attempt 4のFixture差分を確認して回収。ProjectRole初期化と依存順cleanupの修正は対象Fixture内に限定され、Migrationと製品動作を変更していない。Coordinatorが専用awop_testの今回隔離SchemaでMembership lifecycleを実行し、5 pass／0 fail／0 skip。作成者本人・別Admin・安全フラグに依存しない降格拒否、副作用なし、別Projectの通常変更、Version／Generation境界、監査失敗のrollbackを確認。Membership／Invite read Integrationは同じ製品Snapshotで3 pass／0 fail／0 skip済み。今回Schemaを削除して残存0件を確認した。

これまでのUnit 22件、API／Read Unit 12件、型検査・Lint成功Evidenceと実差分を照合。Workerの製品3ファイルと対象Test6ファイルを通常Control Planeへ三者比較で統合し、他の依頼の変更を保持した。最終統合のTest型検査とControl Plane／Webのgit diff --checkも成功し、受け入れ条件を満たす。

## PR引渡し

利用者のPR作成依頼により、受入済みGroupの対象差分を専用Delivery Branchで引き渡す。実装・局所検証時のGroup Branchはcoordination/awop-runner-download-20261001。MergeとStaging配置は含まない。
