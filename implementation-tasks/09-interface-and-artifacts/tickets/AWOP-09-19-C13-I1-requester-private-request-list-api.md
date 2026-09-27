# AWOP-09-19-C13-I1: 本人用未承認Request Collection読取API

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[03](../../../requirements/03-request-contract.md) 6.3、[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 親：AWOP-09-19
- 依存：AWOP-03-01-D0、AWOP-09-01-C1、AWOP-09-19-C12、AWOP-09-19-C11-D2、AWOP-09-19-C5-R1
- 所有Repository：`awop-control-plane`

## Dispatch準備

C12、C11-D2はDONE。C11-D2との共有を避けていたIntegration Test設定Pathを本TicketのWrite Scopeへ追加済み。C13 attempt-01で既存のRequest Collection GETは承認済み公開投影しか返さず、Web上の未承認Request一覧が再読込で失われることを確認した。RequestはProject／Requester／作成日時の既存Indexを持つ。既存Collection GETへ認証済みSession本人の未承認Request metadataだけを加え、公開投影と会話／Contract本文の境界を維持する。既存Request Route依存解決を使い、Production Composition共有Fileは変更しない。Group Branchは`coordination/awop-09-19-ui-review-followup`。

## 目的

Requesterが自分の承認前RequestをProject内から再読込後も一覧・再開できるよう、既存Request Collection Browser APIへ安全な本人用metadataを加える。

## Write Scope

- `src/app/api/projects/[projectId]/requests/route-implementation.ts`
- `src/control-server/request/request-api.ts`
- `src/control-server/persistence/request-repository.ts`
- `tsconfig.control-plane-tests.json`
- `.github/actions/run-product-database-gates/action.yml`
- `tests/unit/awop-09-19-c13-requester-private-request-list.test.ts`
- `tests/integration/awop-09-19-c13-requester-private-request-list.test.ts`

## 対象

- [x] 認証・Project認可済みSessionのUser IDを使い、同Project・本人の承認前Request metadataを既存Collection GETへ含める
- [x] Repository／Request APIの読取をProject IDとRequester IDに結び付け、WebからRequester IDを指定できない形にする
- [x] 未承認Requestのmetadataだけを返し、Conversation、Contract本文、他人のRequest、他ProjectのRequestを返さない
- [x] 専用Integration TestをControl Plane TestのTypecheck／BuildとProduct DB CI Gateへ登録する

## 対象外

- [ ] Request状態遷移、Approval、Conversation、Contractの変更
- [ ] 新しいRoute、DB Schema／Migration、Production Composition、認可規則の変更
- [ ] Web UI、承認済み公開Projectionの既存内容・可視範囲の変更

## 受け入れ条件

- [x] Collection GETは既存の承認済み公開Projectionを維持し、加えて認証Session本人・同Projectの未承認Requestだけを返す
- [x] 同じProjectの別Requesterと別Projectでは未承認Requestの存在・metadataを取得できず、Request ID、User ID、Project IDの任意指定で越境できない
- [x] 返却値にConversation／Contract本文を含めず、REQUEST_INTAKE、CLARIFYING、CONTRACT_DRAFT、AWAITING_REQUESTER_APPROVALのみを対象とする
- [x] 専用DB Integration Testで本人／他人／他Project／承認済み／取下げ／空一覧の境界を確認する
- [x] 専用DB Integration TestがControl Plane TestのTypecheck／Build対象であり、Product DB CI Gateで実行される
- [x] Unit Test、専用DB Integration Test、Typecheck、Lint、`git diff --check`が通る

## 検証

- [x] Route／Request API TestでSession本人のID使用、Project認可、既存公開Projectionとの結合、metadata限定を確認する
- [x] 専用使い捨てDBでProject／Requester scopeと未承認Statusの読取を確認する。Test DB以外のDataを使わない
- [x] TestのCompile対象と`.github/actions/run-product-database-gates`への登録を確認する
- [x] Typecheck、Lint、`git diff --check`

## 実装メモ

Requirement 03 6.3を守り、未承認Requestの存在も本人以外へ表示しない。既存RequestのProject／Requester／作成日時Indexを使う。BrowserからRequester IDを受け取らず、Sessionから対象を決める。

## Coordinator Review

- attempt-01 Reportを確認し、`local-test-db`環境ProfileがCodex exec開始前に停止して変更Pathと製品Validationがないことを確認した。これはWorker Hostの再試行可能な実行条件であり、TicketをBLOCKEDにしない。
- 実装と非DB局所検証は`none` Profileで継続する。専用DB Integration Testは省略扱いにせず、同じ最終差分へCoordinatorが専用Test DBで実行して受入Evidenceにする。
- attempt-02差分の受入レビューで、Integration Test本体が`tsconfig.control-plane-tests.json`のCompile対象および`.github/actions/run-product-database-gates/action.yml`のCI DB Gateに未登録と判明。Test sourceはあり、DB Schema変更不要だが、未登録のためWorkerのTypecheck／Build成功がTestへ適用されていない。
- `npm run build:control-plane-tests`後もC13 Integration Testのcompiled artifactが生成されないことを確認したため、DB Testは未実行でTest DB変更もない。両設定PathはC11-D2のWrite Scopeと重なる。C11-D2受入後にこの2 PathをWrite Scopeへ追加してC13-I1を再Dispatchする。Scope競合でDispatchが拒否されたため新Attemptは開始していない。
- C11-D2はAccepted Protocol commit `5f52fe44ff3128d8e7bd670fb17ecc849ab28ce1`のGitHub公開許可待ちでBLOCKEDになった。明記済みのDispatch準備どおりD2受入後に再開し、同じIntegration Test Gate Pathを安全に更新する先行Ticket待ちのため`_block`した。D2解消後にWrite ScopeとGateを再確認して再開する。
- 利用者の許可後にD0-R2 CommitをRemote Branchへ公開し、C11-D2をWorker-1 attempt-10へ再Dispatchした。C13-I1はD2受入後にTest設定のWrite Scopeを更新する依存順を保ち、同一Pathへの並行変更を避けるためBLOCKEDのままとする。
- C11-D2は受入済み。D2が登録したTest compile／Product DB gate設定Pathを本TicketのWrite Scopeへ追加し、該当するWrite Scope競合が解消したことを確認した。C13-I1をREADYへ戻して実装を再開する。
- attempt-03でC13 Integration Testをcompile／Product DB gate対象へ登録したが、全Test Typecheck／Buildを阻害する既受入C5 Testの`TS7006`と専用DB未接続が残った。C5 Test compile修正Ticket `AWOP-09-19-C5-R1`を先行させ、同一最終SnapshotでBuildとC13専用DB Gateを再実行する。
- C5-R1 attempt-02はTest callbackの型修正をControl Plane Group BranchへCommitし、Test Typecheck／Build、C5 Unit 5/5、Lint、差分検査を通過してDONEになった。C13-I1 attempt-04 ReportはC13の7 Pathと局所Validation成功を報告したがpartialで、専用DB Integration TestはTest DBが利用できず未実行。報告にCommit SHAがなく、Coordinatorが確認できるGroup BranchはC5-R1 commit `a6fbab1`のままでC13差分がまだ含まれていない。次のattemptではattempt-04の変更を捨てずGroup Branchへlocal commitとして反映し、Pushせず受入レビュー可能にする。その後、既存の専用PostgreSQL containerを使うCoordinator DB Gateを実施する。全体Web Build失敗は本TicketのAC外として原因と境界を確認し、C13差分に帰属すると判明した場合のみ再評価する。
- attempt-05 Reportはpartialで、C13実装をGroup BranchへCommitしたと報告した。`coordination/awop-09-19-ui-review-followup`上のHEAD `e02263077536f5469db49beacc20d4bb4c765e54`、親`a6fbab1acb3d337e6702648cb6149c3891c010eb`、変更7 PathがWrite Scopeと一致し、Worktreeがcleanであることを確認した。Coordinatorはこの同一Commitの専用`awop_test` PostgreSQL DBでC13 compiled Integration Testを`RUN_DATABASE_INTEGRATION=1`で実行し、2/2成功を確認した。Unit 4/4、既存公開Projection 6/6、Control Plane Test Typecheck／Build（C13 Integration Test artifactを含む）、対象Lint、Web／残りRepository Typecheck、`git diff --check`も成功。DB Gateを満たしたため、次のWorker attemptはこの同じHEADと7 Path、Ticket境界を再確認して最終結果を報告する。DB Gateは再実行不要で、差分変更・追加Commit・Pushも不要。
- attempt-06 Reportを`REVIEW outcome=completed`へ収集した。Workerは同じ7 Pathの実装が変更されていないこと、Control Plane Test Typecheck／Build、対象Lint、Unit 4/4、`git diff --check`が成功したことを確認。attempt-05のCoordinator Reviewで記録した同一Commitの専用DB Integration Test 2/2成功および既存公開Projection Test 6/6成功も最終Snapshotの受入Evidenceとして適用する。C13-I1の全受け入れ条件を満たす。
