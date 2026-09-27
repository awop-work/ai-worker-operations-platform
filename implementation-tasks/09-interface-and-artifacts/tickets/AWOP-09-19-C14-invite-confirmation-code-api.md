# AWOP-09-19-C14: Invite確認コード送信Browser API

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[02](../../../requirements/02-project-access.md) 4.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C11-D2、AWOP-09-19-C12
- 所有Repository：`awop-control-plane`

## Dispatch準備

C12はDONE。Invite TokenのGET、Accept／DeclineのPOST、Invite LifecycleのConfirmation Code送信処理、Code Lifecycleは存在するが、Tokenを持つ招待先が認証後にコード送信・再送するBrowser RouteとProduction Compositionはない。Routeの依存を既存Invite Token Compositionへ追加する。C11-D2完了後に共有する`server-bootstrap`／`server-runtime-owner`／Production Runtime／`instrumentation.ts`を変更するため、C11-D2を先行させる。実メール送信は行わず、既存Mail AdapterをテストDoubleで検証する。

## 目的

招待先ユーザーがOAuth認証後に、対象Inviteに保存されたメール宛てへ確認コードを送信・再送できるBrowser APIを提供する。

## Write Scope

- `src/app/api/invites/[token]/confirmation-code/route.ts`
- `src/app/api/invites/[token]/confirmation-code/route-implementation.ts`
- `src/auth/server-bootstrap.ts`
- `src/auth/server-runtime-owner.ts`
- `src/auth/server-production-runtime.ts`
- `src/instrumentation.ts`
- `tests/invites/confirmation-code-route.test.ts`
- `tests/integration/invite-confirmation-code-route.test.ts`

## 対象

- [x] 認証済みSessionとCSRFを検証し、Invite Tokenから対象Inviteを解決して、認証ユーザーが招待先メールの本人であることを確認した上で既存Invite／Confirmation Code Lifecycleを呼び出すPOST Routeを追加する
- [x] 確認コードを招待先の既登録メールへ配送し、平文コード、Project名、受信者情報をBrowser Responseへ返さない
- [x] 再送時は既存TTL、再発行上限、旧コード失効、試行回数制限と監査記録を維持する

## 対象外

- [ ] Mail Providerの新設・接続・設定変更、本番メール送信
- [ ] Invite Token／Confirmation Codeの平文保存・Response・Log出力
- [ ] Project／招待先メールの照会API

## 受け入れ条件

- [x] 認証済み招待先だけが、自分が受け取ったPENDING Inviteの確認コード発行・再送を要求できる
- [x] 無効・期限切れ・取消済みInvite、非認証、CSRF不正、上限到達を安全に拒否する
- [x] Response／Log／AuditにToken、Code、Project名、無関係な個人情報を含めない
- [x] Route Testと専用DB Integration Testが通り、MailはTest Doubleで検証される
- [x] Typecheck、Lint、`git diff --check`が通る

## 検証

- [x] 認証、CSRF、Token scope、期限、再送上限、旧Code失効のRoute Test
- [x] InviteとConfirmation CodeのProject分離、単回利用、監査を確認する専用DB Integration Test
- [x] Typecheck、Lint、`git diff --check`

## 実装メモ

`src/control-server/invite/invite-lifecycle.ts`と`src/control-server/confirmation-code/confirmation-code-lifecycle.ts`の既存境界を再利用する。画面からメールアドレスやProject IDを送って対象を選ばせない。

## Coordinator Review

- attempt-01は`local-test-db` ProfileがWorker Codex exec開始前に利用不可／安全でないと判定され、実行なし・変更Pathなしで`blocked`になった。Ticket上の外部前提不足ではなく再試行可能なWorker実行条件と判断し、`_block`は使わない。実装と局所検証は`none` Profileで続行し、専用DB Integration Testは最終SnapshotにCoordinatorが適用する。
- attempt-02はcompletedとして収集した。報告のTypecheck、Route Test 6件、Lint、Build、差分検査は成功したが、専用DB Integration Testは未実行。canonical Control Plane Group BranchはC13-I1 commit `e022630`のままでC14変更Commitはなく、ReportにもCommit SHAがないため受入しない。次attemptでC14変更7 PathをGroup Branchへlocal commitし、Commit SHAとScopeを報告する。さらにProduction Compositionの既存TestがC14 Assertion前にfixture module解決で失敗したとの報告について、Test名・失敗出力とC14変更との関係を確認する。その後、Coordinatorが同じCommitで専用DB Gateを実行する。
- attempt-04はcompletedとして収集した。commit `85a79dd`の差分とRoute Testを確認したが、Production Invite設定関数の呼出元は新Integration Testのみで、通常の`instrumentation.register()`から依存関係を登録できないため受入しなかった。attempt-05はpartialとして収集。commit `9b86151`で設定APIを導入したものの、`git grep`上の呼出元は設定関数の定義／Owner内処理と同Integration Testのみであり、本番Compositionからの設定が依然存在しない。Testがsetterを直接呼ぶため通常Production起動を証明せず、同じ指摘をWorkerへ返しattempt-06を開始した。専用DB Gateは実装欠陥解消後の正確なCommitでCoordinatorが実行する。
- attempt-06はcompletedとして収集したが、commit `7d0f2cd`はIntegration Testのみの変更。Testが`createProductionAuthServerRuntimeOwner()`の後に`configureAuthServerRuntimeOwner(owner)`を呼ぶため、`instrumentation.register()`の本番Owner生成分岐を迂回する。`configureProductionAuthServerRuntime`の呼出元もProduction sourceにないことを再確認し、本番起動Compositionへの配線とOwner事前設定なしのRegression Testをrequest-changesしてattempt-07を開始した。専用DB Gateはまだ保留。
- attempt-07はcompletedとして収集。commit `d196d7b`はWrite Scope内のIntegration Test 1 Pathのみを変更し、Owner setterを呼ばず`configureProductionAuthServerRuntime`後の通常`register()`を通るRegression Testを追加した。Route Test 6件、Production startup Test 1/1、Typecheck 2系統、対象Lint、差分検査は報告どおり成功。Coordinator専用`awop_test` Gateでは通常Production startup Testはpassしたが、DBケースが`ProjectRepositoryError(PROJECT_REPOSITORY_INVARIANT_VIOLATION)`で失敗。C14 Testが既存`createProjectFixture()`を使う際、現行`ProjectRepository.create()`が実Prisma transactionのAuditEvent delegateを検出して必須とするMap Audit append portを渡していない。共通FixtureをC14 Scope外で改変せず、C14 Integration Test内に要件を満たすMap Audit Test Doubleを用意するなど、Write Scope内でFixture作成を成立させる。DB Testを含むGate再実行までC14をIN_PROGRESSに保つ。
- attempt-08はpartialとして収集。commit `121ccd1`で監査済みProject fixtureをC14 Integration Test内に追加したが、Coordinatorの`awop_test` Gateは共有`createHarness()`がC14で不要なInvite collection routeを構築し、現行Fixtureが`route`を読み込んで`route-implementation`のexportを解決できず失敗した。失敗後の共通cleanupもMapRoot／ProjectAutomationSettingsを削除できなかったため、同Fixtureに残った単一のProject、Map Root、automation設定、2 UserをID照合後にCoordinatorがcleanupした。共有Fixtureを変更せずC14専用harnessとcleanupを実装するようrequest-changes。
- attempt-09はpartialとして収集。commit `8fed4b55abcef8b731a4eae683d65dc67d4b640b`は変更した8 PathすべてがWrite Scope内。C14専用harnessが必要Routeだけを構築し、finally cleanupがInvite／Confirmation Code／Audit／MapRoot／Project Automation Settings／Session／Userを処理する。Worker報告のRoute Test 6/6、Control Plane TestとWebのTypecheck、対象Lint、差分検査、file-size gateはpass。Coordinatorは同じcommitの専用`awop_test`でProduction registrationとDB Integrationの2/2を実行し、再送による旧Code失効、Project IDへの永続化、確認後の単回Acceptと監査を確認した。Routeの認証・CSRF・Token／Invite状態検証、最小Responseも差分レビュー済み。CLIはWorker outcome=completed以外を`_accept`できないため、同じcommitとCoordinator DB Evidenceを参照する完了Reportを得てから受入する。
- attempt-10はcompletedとして回収。ReportでHEAD `8fed4b55abcef8b731a4eae683d65dc67d4b640b`、Write Scope内8 Path、C14対象の未Commit差分なしを再確認した。attempt-09と同一Commitに対するCoordinator専用`awop_test` DB Integration 2/2とRoute／Typecheck／Lint Evidenceを照合後、`_accept`でDONEとして受入。
