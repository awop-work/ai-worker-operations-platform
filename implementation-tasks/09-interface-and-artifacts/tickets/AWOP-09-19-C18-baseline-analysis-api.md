# AWOP-09-19-C18: Baseline初期解析とDraft Browser API

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 対応要件：[02](../../../requirements/02-project-access.md) 4.3、[08](../../../requirements/08-maps.md) 13.7〜13.9、[09](../../../requirements/09-interface-and-artifacts.md) 14.3
- 親：AWOP-09-19
- 依存：AWOP-09-19-C11-D2、AWOP-09-19-C12
- 所有Repository：`awop-control-plane`

## Dispatch準備

C12はDONE。`InitialAnalysis`、Baseline Draft Lifecycle／Repository、Dashboard initial-analysis read projectionはあるが、Browserから初期解析を開始し、Draftを読み・編集・提出・確定するRouteはない。新設Routeは既存Project Settings／Runner認可を再利用し、解析配送は既存Runner delegationを使う。

C11-D2が`src/instrumentation.ts`のProduction Owner compositionを所有中のため、同じ共有Pathを並行編集しない。C11-D2の完了後にDispatchする。

## 目的

Project Adminと許可された解析担当者が、Browserから既存Baseline解析／Draft Lifecycleを安全に実行・確認できるAPI境界を提供する。

## Write Scope

- `src/app/api/projects/[projectId]/baseline-analysis/`
- `src/app/api/projects/[projectId]/baseline-drafts/`
- `src/app/api/projects/[projectId]/baseline-drafts/[draftId]/`
- `src/app/api/projects/dashboard-read/`
- `src/auth/server-bootstrap.ts`
- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`
- `src/instrumentation.ts`
- `tests/baseline-analysis-api/`
- `tests/integration/baseline-analysis-api/`

## 対象

- [x] Project／Runner Permission、Repository／基準Branch、Runner状態を再検証し、既存`InitialAnalysis.start`へ渡すBrowser POSTを追加する
- [x] Baseline Draftの読取、説明等の編集、Submit、Project Admin Confirmを既存Draft Lifecycleへ接続する
- [x] Project Scope、Actor、Draft／Map Version、読み取り専用解析、fail-closed条件を全Routeで確認する

## 対象外

- [ ] Analyzer／Runnerの新規実装、Map Schema変更、Repository CloneやSource CodeのBrowser送信
- [ ] Artifact本文のDownload／Export／Restore、初期解析以外のTask Map操作
- [ ] 外部AI／Mail接続、Project外へのMap公開

## 受け入れ条件

- [x] 初期解析はProject Adminの明示操作だけで開始し、Offline Runner／未設定Branch／Repository不可／権限不足／Stale状態を安全に拒否する
- [x] 解析はread-onlyで開始し、結果をBaselineへ直接反映しない。DraftとしてVersionとActorを記録する
- [x] Draft編集・Submitは許可された解析担当者、ConfirmはProject Adminに限定する
- [x] Project越境、古いVersion、重複操作、無効状態をRoute／専用DB Integration Testで拒否する
- [x] ResponseにSource Code、絶対Path、Secretを含めない
- [x] Typecheck、Lint、専用DB Integration Test、`git diff --check`が通る。Buildは開始Baseでも再現する既存Module解決失敗を確認し、全Ticket実装後の最終統合Gateで再検証する

## 検証

- [x] Browser Route Unit／Error／Permission Test
- [x] 専用DB Integration TestでBinding／Draft／Version／Project scope／二重操作を確認する
- [x] Typecheck、Lint、`git diff --check`。BuildはC18開始Baseと同じ既存失敗のため、全Ticket実装後の最終統合Snapshotで再確認する

## 実装メモ

既存の`src/control-server/analysis/initial-analysis.ts`、`baseline-draft-lifecycle.ts`と共通Project authorizationを使用する。Runner Offline等の解除理由はUI向けのSafe Reason Codeで返す。

## Coordinator Review

- attempt-01はpartialとして収集。報告上の10変更PathはWrite Scope内で、Typecheck、Lint、対象5 Test、DB schema／Architecture／File Size Check、`git diff --check`は成功。`npm run build`は`verification-snapshot-invalidation-contract.js`の解決失敗、専用PostgreSQL Integration Gateは未実行。
- 報告ではProduction CompositionにBaseline bridgeが登録されず、routeが503 fail-closedとなっている。既存`InitialAnalysis.start`とDraft Lifecycleへ到達する本番接続は未達のため、受け入れていない。
- attempt-02は専用`local-test-db`のWorker環境profileが利用不可としてCodex exec開始前にblocked。変更Pathはなく、Ticketの前提不足ではなく再試行可能なWorker環境制約のためTicketは`IN_PROGRESS`のまま継続。
- attempt-03はpartial。報告では`src/instrumentation.ts`にProduction Baseline bridgeを登録して既存Lifecycle portへ接続し、Typecheck／Lint／C18 focused test 6件／Architecture／File Size／`git diff --check`が成功。Buildは未解決Moduleで失敗し、専用PostgreSQL Gateは未実施。Commitはなく、報告PatchはRuntime Root内のためCoordinatorは内容を参照せず、実差分をまだReviewしていない。
- attempt-04ではattempt-03のScope内変更を保持し、Review可能なCommitをGroup Branchに作るか、Runtime Root外の一時領域へPatch Artifactを出す。Build失敗が開始Baseでも起きるかを実行結果で分けて報告し、Scope外の修正は加えない。専用DB Gateは実装wave後のCoordinator acceptanceで実施する。
- attempt-04はpartial。patch SHA-256がReportと一致し、C18開始時点の比較snapshotへdry-run適用できた。通常の`awop-control-plane` mainとは`src/instrumentation.ts`の基点が異なり適用できないため、実差分の確認は開始snapshotを基点に続ける。10変更PathはTicket Write Scope内。focused testとTypecheck／Lint／`git diff --check`は成功、Buildは開始Baseでも同じ既存未解決Moduleで失敗し、専用PostgreSQL Gateは未実施。CoordinatorのAC確認とDB Gateを続ける。commitがないため、次attemptではGroup Branch上のC18 Scopeだけをcommitし、開始Base／Head SHAを示す。Buildの既存失敗をC18外で修正しない。
- attempt-05はpartialとして回収。commit `0f02dbf` は報告された10 Pathだけを変更し、Route／Production Composition Test 6件、Typecheck、Test compile、対象Lint、差分checkが成功。Buildは開始Baseにもある既存のModule解決失敗、PostgreSQL Gateは未実施。
- Coordinator ReviewではProduction Compositionの接続を未受入とした。`server-production-runtime.ts` のRuntime Options、`server-runtime-owner.ts` のDependencies／initialize、`server-bootstrap.ts` のRoute CompositionにBaseline bridgeがなく、`instrumentation.ts` は任意Propertyを探索するだけで実運用CompositionからRoute Dependenciesを構築していない。追加されたProduction Composition TestもFake ownerがBaseline dependenciesを返すケースのため、本番登録を証明しない。実際のCompositionから既存`InitialAnalysis`／Draft Lifecycle・Repositoryへ到達する接続と、それを通すProduction Composition Testを追加して再Reviewする。
- Ticket固有の専用PostgreSQL Gateは実装を揃えた後のCoordinator受入時に実行する。開始Baseと同じBuild失敗はC18起因として修正せず、最終統合時に同じFailureが解消したか確認する。
- attempt-06のcommit `23e81acc` は既存API RouteをProduction Runtime Options、`AuthServerRuntimeOwner`、Provider Composition、typed instrumentation bridgeへ接続し、実Ownerを使うComposition Testに置き換えた。変更5 PathはWrite Scope内。WorkerのTypecheck、Test compile、scoped ESLint、Baseline API tests 6/6、`git diff --check`とCoordinatorの差分Reviewを確認。
- CoordinatorはTicket専用PostgreSQL Gateを隔離Schemaで実行し、22/22 Test（うち実PostgreSQL 3件）とfixture cleanupを確認。BuildはC18開始Baseでも`verification-snapshot-invalidation-contract.js`の同じ未解決Moduleで失敗するため、C18導入によるRegressionではないことを記録し、ユーザー指定どおり全Ticket実装後の最終統合Gateへ移す。
