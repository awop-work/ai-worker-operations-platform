# AWOP-09-04-C1-I2: Human Gate Browser API Composition Root接続

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 種別：C1 Integration Follow-up
- 対応要件：`requirements/07-conflict-and-gates.md` 12.4、`requirements/09-interface-and-artifacts.md` 14.1、15.1、15.2
- 対応AC：AC-11、AC-22
- 親チケット：AWOP-09-04-C1
- 関連親チケット：AWOP-09-04
- 依存：AWOP-09-04-C1-I1、AWOP-09-04-C2-I1、AWOP-09-03-C0-I1（Human Gate／Project settingsのRoute依存と09-03のDashboard Compositionが利用可能になった後）
- 所有Repository：`awop-control-plane`

## 目的

AWOP-09-04-C1-I1で固定したHuman Gate Browser APIと、AWOP-09-04-C2-I1で固定したProject settings Read APIの依存関係を同じProcess-owned Auth／Prisma Compositionへ接続し、Next.jsの実RouteがSession、Project authorization、CSRF、既存Transactional／Read Repositoryを同じRuntime境界から利用できる状態にする。

## Write Scope

- `src/auth/server-bootstrap.ts`（Human Gate Browser RouteとProject settings Read Route依存関係の最小Composition追加だけ。既存Request／Dashboard／Role／Audit依存を変更しない）
- `src/auth/server-runtime-owner.ts`（上記Composition入力の最小転送だけ）
- `tests/unit/awop-09-04-c1-i2-human-gate-browser-composition.test.ts`
- `tests/integration/awop-09-04-c1-i2-human-gate-browser-composition.test.ts`
- `tsconfig.control-plane-tests.json`（上記Integration Testを既存compiled Test入口へ含める最小Include追加だけ）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-04-C1-I2/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

上記以外のPath、Route、DTO、Domain、認可、Schema／Migration、Repository業務規則の変更が必要になった場合は実装を広げず、`partial` Reportで理由と必要な先行境界を返す。共有Worktreeに存在する他Ticketの既存差分は変更・削除・今回のCommitへの混入を行わない。

## 対象

- [ ] I1のRead Repository、Decision Repository、Resubmission Repository、既存Audit AppendをProcess-owned Compositionへ接続する
- [ ] `getAuthServerRouteDependencies()`からHuman Gate Routeが固定依存関係を取得できるようにする
- [ ] `getAuthServerRouteDependencies()`からC2-I1のProject settings Read Routeも同じ固定Dependencyを取得できるようにする
- [ ] 09-03-C0-I1が追加するDashboard Read Compositionと同じRoot／Runtime Ownerを共有し、相互の依存や既存Route契約を壊さない
- [ ] Compositionの正常系、未設定／起動失敗、既存Route保持をUnit／Integrationで検証する

## 対象外

- Human GateのHTTP Route、入力Parser、DTO Serializer、Read Projection、Web UI
- Human Gate Domain、認可規則、決定／再提出Repository、Task WAITING状態機械、Audit規則の変更
- 新しいSchema／Migration／外部API Token／Runner／Protocol、直接DBアクセス、秘密値の公開
- `AWOP-09-03-C0-I1`のDashboard Read Model／Route実装、既存Request／Role／Audit Compositionの仕様変更
- `AWOP-09-04-C1`または`AWOP-09-04`のTicket status、`EXECUTION_ORDER.md`、親PRへの直接変更

## 受け入れ条件

- [ ] Process-owned CompositionがI1のHuman Gate Route依存関係を生成し、実RouteからSession／Project Scope／CSRF／既存Repositoryを利用できる
- [ ] Process-owned CompositionがC2-I1のProject settings Read Route依存関係も生成し、Human Gateと同じSession／Project Scope境界を利用できる
- [ ] Session User、Project authorization、Membership、Restore Generation、Audit Appendが既存のServer側境界から渡され、Browser入力を権限情報へ昇格しない
- [ ] AWOP-09-03-C0-I1のDashboard Read Composition、既存Request／Role／Audit Route依存、Runtime Ownerのstart／stop／registrationを変更後も維持する
- [ ] Composition不備、Runtime未起動、Store unavailableはFail-closedな固定エラーとなり、Secret、Credential、Raw Log、Local Pathを返さない
- [ ] I1のRoute／Read／DTOとI2のCompositionを同一Control Plane Snapshotで実Routeへ接続でき、C1 Web adapterが追加推測なしで利用できる

## 検証

- [ ] Unit Test：Compositionの固定依存、既存依存保持、起動／未起動、設定不備、Fail-closed
- [ ] 専用`awop_test` DB Integration：Composition経由のHuman Gate一覧／操作依存、Project／Session／Audit境界
- [ ] 専用`awop_test` DB Integration：C2-I1のProject settings Read経路、Resource Project Scope、Read-only不変性をskipなしで確認する
- [ ] AWOP-09-03-C0-I1の既存Dashboard Compositionと既存Request／Role／Audit Routeの回帰確認
- [ ] 対象Typecheck、対象Lint、`npm run db:validate`、`git diff --check`

## 実装メモ

09-03-C0-I1と同じProcess-owned RootへHuman GateとC2-I1のProject settings Readに必要な固定Dependencyを追加する。依存関係の型はRouteから利用する最小Portに限定し、Prisma Clientや環境値をRouteへ直接露出しない。I1未受入、C2-I1の固定Route依存未確認、09-03-C0-I1未受入、または共有Compositionの既存差分が未確認の場合は実装を開始せず、依存解消後に`READY`判定する。

## Coordinator開始ゲート（2026-09-17）

- AWOP-07-07-C0〜C2、AWOP-09-01は受入済みで、C1-I1のHuman Gate Route／Read／DTOとC2-I1のProject settings Route／Read／DTOは回収済みだが、AWOP-09-03-C0-I1のDashboard Compositionは未受入であるため、I2を直ちにDispatchしない。
- `src/auth/server-bootstrap.ts`はAWOP-09-03-C0-I1のWrite Scopeと重複する。09-03-I1が`IN_PROGRESS`の間はScopeを迂回せず、I2は`BACKLOG`で保持する。
- I1受入後、09-03-C0-I1の受入またはScope解放を確認し、I2を`READY`へ昇格して`none`／`control-plane`でDispatchする。I2は親Control Plane PR #45へ統合し、専用PRは作成しない。
- Transportの`UNAVAILABLE`表示は停止理由にしない。共有Worktreeの既存差分は保持し、I2の変更へ混在させない。
