# AWOP-09-19-C16: Projectメンバー・招待一覧Browser API

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[02](../../../requirements/02-project-access.md) 4.2〜4.3、[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 親：AWOP-09-19
- 依存：AWOP-09-19-C11-D2、AWOP-09-19-C12
- 所有Repository：`awop-control-plane`

## Dispatch準備

C12はDONE。Project Invite発行／個別取得／取消、Role／PermissionのGET／PATCH、Membership Role変更はDomain／Browser操作として存在する。Projectメンバー一覧とPending Invite一覧のBrowser GETはない。新しいGET RouteのProduction Compositionに共有`server-bootstrap`／`server-runtime-owner`／Production Runtime／`instrumentation.ts`が必要でC11-D2と同じPathを変更するため、C11-D2完了後に進める。DB／外部ServiceはTest専用DB以外不要。

## 目的

Project Admin向けWeb画面が、Project参加者と保留中InviteをProject範囲内で取得できる読取APIを提供する。

## Write Scope

- `src/app/api/projects/[projectId]/members/route.ts`
- `src/app/api/projects/[projectId]/members/route-implementation.ts`
- `src/app/api/projects/[projectId]/invites/route.ts`
- `src/app/api/projects/[projectId]/invites/route-implementation.ts`
- `src/control-server/persistence/membership-repository.ts`
- `src/control-server/persistence/invite-repository.ts`
- `src/auth/server-bootstrap.ts`
- `src/auth/server-runtime-owner.ts`
- `src/auth/server-production-runtime.ts`
- `src/instrumentation.ts`
- `tests/project-members/`
- `tests/project-invites/`
- `tests/integration/awop-09-19-c16-membership-invite-read/`
- `tsconfig.control-plane-tests.json`
- `.github/actions/run-product-database-gates/action.yml`

## 対象

- [x] Project Adminの`MEMBER_MANAGE`権限を毎回確認するProject Membership GETとInvite Collection GETを追加する
- [x] Membershipの表示名／Role／状態と、Inviteのメール／Role／期限／Statusを必要最小限で返す
- [x] Existing Invite POST／個別GET／DELETE、Role GET／PATCHと同じScope／Error／Version契約を維持する

## 対象外

- [ ] 新しいMembership／Invite状態遷移、DB Schema、メール配送、権限緩和
- [ ] Invite Token、Confirmation Code、秘密値、別Projectの参加者情報
- [ ] Artifact・Task・監査記録の一括取得

## 受け入れ条件

- [x] Project Adminだけが対象ProjectのMembershipとPending Inviteを読める
- [x] Member／Viewer、非参加者、別Project IDは統一されたAccess Denied／Not Availableへ安全に収束する
- [x] Invite GETはToken／Confirmation Codeを返さず、終了済みInviteは契約どおりの限定Metadataだけを示す
- [x] Integration TestでProject越境、Admin権限、無効Invite、空一覧を確認する
- [x] Unit Testは標準Control Plane Test compileへ含め、DB Integration TestはresetなしでProduct DB Gateに登録する
- [x] Typecheck、Lint、`git diff --check`が通る

## 検証

- [x] API Unit Test
- [x] 専用DB Integration TestでMembership／Invite scope、Admin authorization、read consistencyを確認
- [x] Typecheck、Lint、`git diff --check`

## 実装メモ

既存`MembershipRepository`、`InviteRepository`とRole／Invite Routeの認可／serializationを再利用する。読み取りResponseへOperation Tokenを含めない。

## Coordinator Review

- attempt-01はpartialとして収集。12 Write Scope Path、Typecheck、Build、Architecture Check、focused test 9件、Lint、`git diff --check`はReport上成功。専用DB Integrationは未実行で、広域regular testにはC16外の3失敗（Task Plan persistence 1件、C11 Finalizer queue 2件）が報告されている。Project越境／MEMBER_MANAGE／read consistency等の専用DB Gateを実行し、最終Group Branch commit SHAを報告するようrequest-changes。既知の無関係な広域失敗を再実行対象から外し、`local-test-db` Profileでattempt-02をDispatchした。
- attempt-02は`local-test-db` ProfileがWorker Codex exec開始前に利用不可／安全でないと判定され、実行なし・変更Pathなしで`blocked`。Ticket固有の外部前提ではないため`BLOCKED`へ移さず、`none` Profileで実装BranchのCommitと局所検証を進め、Coordinatorがその正確なSHAで専用DB Gateを実施する。
- attempt-03はcompletedとして収集。commit `2aa6f100e31c0274fe28f8fd63ece9dafa048c92`の12変更PathはWrite Scope内。focused test 9件、Web Typecheck、対象Lint、差分検査は成功し、attempt-01で同じ差分のBuild／Architecture Checkも成功済み。Routeは`MEMBERSHIP_MANAGE`と認可由来Project Contextを使用し、Invite Token／Confirmation Codeを一覧Responseへ含めない。一方、追加されたテストはPrisma Test Doubleのみで、ACが要求するDB Integration Testは存在せず未検証。`tests/project-members/`／`tests/project-invites/`内に既存DB Gate方式の専用Integration Testを追加し、最終CommitをCoordinator DB Gateへ渡すようrequest-changes。
- attempt-04はcompletedとして収集。commit `12fc4266a19547f453439a8a479098406280a48d`の追加差分は`tests/project-members/`内のDB Integration Test 1件。Coordinatorは正確なcommitから一時Review Treeを作り、Node 24／lockfile相当の依存、Prisma Client生成、Control Plane Test compileを実行した。標準compileは`tests/project-members/`を対象に含めず、新Integration Testが出力されないこと、Product DB Gate Actionにも登録されていないことを確認。compile後、Test専用の直接DB Gate 3ケースをloopback `awop_test`で実行したが、3ケースともfinally cleanupでProject Automation Settingを削除しておらず、`project_automation_settings_project_id_fkey`により失敗。テストが作ったC16固有ID prefixと固有Project名が一致する9 Projectだけを確認して、その子Fixtureと併せて削除し、該当Projectが0件であることを確認した。Test本体のassertionが通ったことはcleanup失敗により成功Evidenceとは扱わない。
- attempt-05では、Integration Testを`tests/integration/awop-09-19-c16-membership-invite-read/`へ配置し、Project Automation Settingを含むFixtureをfinallyで削除する。C16 Unit Testを標準`tsconfig.control-plane-tests.json` compileへ含め、専用DB Integration Testを`.github/actions/run-product-database-gates/action.yml`へresetなしで登録する。最終commit SHAを報告し、Coordinatorが同じcommitで標準compile、focused tests、専用DB Gateを確認する。TicketはIN_PROGRESSのまま継続。
- attempt-05はcompletedとして収集。commit `c06bd0daf9a8fc71a6fbf3c9ca2894f0f1ae9d67`の変更はC16 Write Scope内の5 Path。Control Plane Test Typecheck／Build、focused Unit Test 9件、scoped ESLint、`git diff --check`は成功。Coordinatorは同じCommitを一時Review Treeへ展開し、Typecheck／標準Control Plane Test compileとUnit Test 9件を再実行して成功を確認した。登録済みreset=false専用DB Gateでは2/3ケースが成功。成功ケース内でMembership GETは200となったが、Invite Collection GETは503となった。原因はIntegration Test `createRoutes` がRepositoryの`InviteRecord`をそのままRouteへ渡し、秘密のToken Hash等を含む余分なKeysを`serializeInviteAdminView`が拒否するため。本番の`server-bootstrap.ts`は`toInviteAdminView`で公開許可された7項目へ投影してから渡す。DB cleanupは失敗せず完了した。Integration TestのRoute Compositionを本番と同じ安全な投影へ揃え、Invite GET 200と秘密値非返却を専用reset=false DB Gateで再確認するまでC16は受入しない。
- attempt-06はcompletedとして収集。commit `893d08cb50c54941d8ac71e3567b615f2a4efd93`の差分はWrite Scope内のIntegration Test 1 Pathのみで、RepositoryのInviteRecordを本番と同じ許可7項目へ射影してからRouteへ渡す。Coordinatorは同一Commitの隔離Review TreeでControl Plane Test Typecheck、標準Test compile、C16 Unit Test 9件、変更Integration TestのESLint、`git diff --check`を再実行し、全て成功を確認した。登録済みreset=false専用Product DB Gateも3/3ケース成功し、永続Membership／Invite読み取り、Member／Viewer拒否、別Project selector拒否、空Invite一覧を確認した。Invite一覧のToken／Confirmation Code非返却はUnit Testでも確認済み。受入条件と必要Evidenceを満たした。
