# AWOP-07-01-C2: Conflict入力Project Scope整合

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.2、10.3、10.7
- 対応AC：AC-15
- 親チケット：AWOP-07-01
- 依存：AWOP-07-01-C0、AWOP-07-01-C1

## 目的

Conflict入力内のNode、Task、Evidence、Repositoryが同じProject境界に属することを検査し、不整合入力を判定前に拒否する。

## Write Scope

- `src/control-server/conflict/conflict-input.ts`
- `src/control-server/conflict/conflict-snapshot.ts`
- `tests/unit/awop-07-01-conflict-input.test.ts`
- `tests/integration/awop-07-01-conflict-input-scope.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-01-C2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Prisma Schema／Migration、Conflict判定規則、Decision永続化・適用、API、既存Domainの業務処理、`package.json`、Ticket statusは変更しない。C2はC0／C1の入力・Snapshot契約を再利用し、Project内参照の関係検証と安全な拒否だけを所有する。

## Coordinator開始ゲート（2026-09-02）

- AWOP-07-01-C0とAWOP-07-01-C1は`DONE`で、入力Schema／canonical hashとProject-scoped Snapshot読取を利用できる。
- C2は同一ProjectのRepository、Task、Map Node／Version、Evidenceの関係検証と、削除済み／欠損参照の判定前拒否を実装する。Conflictの意味判定やDecision適用は追加しない。
- 検証は専用local `awop_test` PostgreSQLと安全なSynthetic Fixtureだけを使い、staging／外部Resource／Credential／実データを要求しない。未成立の参照は部分的な入力やhashへ変換せず安全に失敗させる。

## 対象

- [x] Project内参照の整合検査を実装する
- [x] cross-project Node、Task、Evidenceを拒否する
- [x] 削除済みNodeや存在しない参照を区別して拒否する
- [x] canonical hashが検証済み入力だけから生成されることを確認する

## 対象外

- 競合の意味判定
- Conflict Decisionの適用

## 受け入れ条件

- [x] 別Projectの参照を混ぜた入力を作成できない
- [x] 削除済み／欠損参照を判定開始前に検出する
- [x] 同一Projectの有効入力だけをDecisionへ渡せる

## 検証

- [x] Project Scope Integration Test
- [x] cross-project、削除済みNodeの否定Test

## Coordinator Review（2026-09-02、Attempt 6）

Worker-2のAttempt 6は、Codex exec開始前に固定Worker Hostの`local-test-db`環境プロファイル検証で停止した。Report、差分、実行結果を確認し、変更ファイルはなく、Ticketは`IN_PROGRESS`のまま再試行対象とした。これはTicketの実装Blockerではなく、Worker Hostへ安全なloopback `awop_test`接続情報を注入できていない実行環境上の失敗である。Coordinator側の正式DBコンテナ`awop-local-postgres`と専用`awop_test` DBは稼働しており、別途実施したProject Scope Integration 3ケースとCleanupは成功している。Host環境を是正するまで、C2を受入しない。

## Coordinator Review（2026-09-03、Attempt 7）

Worker-1のAttempt 7 Reportを確認し、`_collect`を実行した。AttemptはCodex exec開始前に、Worker Host起動時の安全な`TEST_DATABASE_URL`注入元が無いため停止しており、変更ファイルとTicket固有Validationはない。正式DBコンテナ`awop-local-postgres`の稼働だけではWorker Hostの環境プロファイル条件を満たさない。これは実装結果の受入可否ではなく再試行可能な実行環境エラーであるため、`_request-changes`を実行し、Ticketは`IN_PROGRESS`のまま維持する。固定Worker Hostへloopbackの専用`awop_test`接続情報を安全に注入できる状態を確認後、同じWrite Scopeで再Dispatchする。

2026-09-03、Attempt 8のReportを確認し、`_collect`を実行した。AttemptはCodex exec開始前に`local-test-db`環境プロファイルの「安全な`TEST_DATABASE_URL`注入元が利用不可」で停止し、変更ファイル・Summary・Ticket固有Validationはない。利用者からCoordinator環境に`TEST_DATABASE_URL`があるとの申告はあるが、現在稼働中の固定Worker Hostが起動時環境として安全に解決できたEvidenceは得られていない。これはC2実装の外部依存Blockerではなく、再試行可能なWorker Host環境／起動時注入の実行エラーであるため、`_request-changes`を実行し、Ticketは`IN_PROGRESS`のまま維持する。固定Worker Hostへ専用loopback `awop_test`接続情報を安全に注入した状態を確認後、同じWrite Scopeで再Dispatchする。

## Coordinator Review（2026-09-03、Attempt 9）

Attempt 9のReportを確認し、`_collect`を実行した。CoordinatorのDispatch元では、既存の`awop-local-postgres`にある専用loopback `awop_test`を値非表示で検証してから`local-test-db`を指定したが、固定Worker Host自身の起動時環境プロファイルでは`local-test-db source is unavailable or unsafe`となり、Codex exec開始前に停止した。変更ファイル、Summary、Ticket固有Validation、DB操作はない。既存コンテナ／`awop_test`の不足ではなく、Dispatch後のWorker Hostへ起動時環境が引き継がれていない再試行可能な実行条件であるため、`_request-changes`を実行し、Ticketは`IN_PROGRESS`のまま維持する。固定Worker Hostを専用loopback `awop_test`の安全な環境で再起動または再構成できたことを確認後、同じWrite Scopeで再Dispatchする。

## Coordinator Review（2026-09-03、Attempt 10）

Attempt 10のReportを確認し、`_collect`を実行した。Worker側ではUnit 7件、対象ESLint、`npm run typecheck:web`、非DB Integration harness、`git diff --check`が成功したが、専用DB IntegrationはWorker実行環境からPostgreSQLへ接続できずpartialとなった。Coordinatorが既存の正式DBコンテナ`awop-local-postgres`内の専用`awop_test`へ明示opt-inで接続し、同一Project正常系、cross-project Task拒否、削除済みMap Node拒否の3ケースを成功させ、after hookによるfixture cleanupも確認した。既存データ・Credentialは対象にしていない。

実差分はWrite Scope内に限定され、Schema／Migration／API／Package／既存業務処理の変更はない。Worker側partialの原因は実装ではなくWorker実行環境のDB接続制約であり、Coordinator側の専用DB Integration Evidenceで補完済みである。対象・受け入れ条件・検証のチェックボックスをEvidenceと突合して確認済みとした。次の再試行では完了済みDB Integrationを繰り返さず、現行差分と局所Validationの最終再確認だけを行う。

## Coordinator Review（2026-09-03、Attempt 11）

Attempt 11のReportを確認し、`_collect`を実行した。Workerは既存C2差分を変更せず、Unit 7件、対象ESLint、`npm run typecheck:web`、`git diff --check`を成功させた。専用`awop_test` Integrationの3ケースとfixture cleanupはAttempt 10でCoordinatorが確認済みであり、Attempt 11では再実行していない。Reportの変更Pathはすべて本TicketのWrite Scope内で、追加修正・Blocker・follow-upはない。

実差分、Summary、Acceptance Criteria、局所Validation、専用DB Integration Evidenceを最終突合し、受入条件を満たすことを確認した。
