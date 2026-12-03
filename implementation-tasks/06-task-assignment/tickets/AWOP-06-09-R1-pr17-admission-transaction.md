# AWOP-06-09-R1: PR #17 Admission受領Transaction・安全Queue修正

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（受領Transaction／安全Queue／CI Gate）
- 対応要件：`requirements/06-task-assignment.md` §9.1、`requirements/07-conflict-and-gates.md` §10.4・§10.8、`requirements/10-deployment-and-quality.md` §18.2・§18.6、`requirements/13-decisions.md` A-25／B-09
- 対応AC：AWOP-06-09のAC-23、20.1共通安全確認
- 親チケット：AWOP-06-09
- 対象Ticket：AWOP-06-09
- 対象PR：[Control Plane #17](https://github.com/awop-work/awop-control-plane/pull/17)
- 対象Head Branch：`codex/awop-06-09-parent-pr`
- 依存：AWOP-06-09、AWOP-06-05、AWOP-02-07
- 所有Repository：`awop-control-plane`

## 修正判断

PR #17のProject公平Scheduler、Admission、Safety Queueは要件上必要であり、削除対象ではない。レビューで、Queue投入時だけの任意Admission、既存受領Transactionへの未接続、Safety操作のProject／payloadを含まない重複判定、unitsの二重正規化、通常CIから外れたTest／skip可能なDB Testが確認された。いずれもAWOP-06-09の対象・受け入れ条件と、受領時のAtomic判定・安全処理不変条件に反するため必須修正とする。

完了済みAWOP-06-09のScopeを黙って拡張せず、受領TransactionとCI接続を正式Follow-upへ分離する。B-09の実測前にProductionの具体的な上限値を決めない。

## 目的

測定済みPolicyをQueue投入／再投入だけでなく既存のClaim・Lease・Change Reservation・Execution・Outbox受領Transactionへ必須接続し、安全処理の容量・重複境界を同一の直列化範囲で守り、PR #17の回帰Testを必須CIへ接続する。

## レビュー指摘と仕様突合

- `QueueRepository`の`admission`省略時に上限検査を迂回でき、`claim-reservation-transaction.ts`の受領経路がAdmissionを呼ばないため、ACの受領／部分Commit防止を満たさない。
- `SafetyOperationQueue`の同一`operationId`判定がlane／kindだけで、Projectと処理対象payloadの不一致をaccepted duplicateとして返す。
- `AdmissionController.tryAcquire()`が正規化済みのunitsを1単位として加算し、capacity=1／units=2を誤受理する。
- 新規Unitと専用DB Integrationが通常CI／必須Gateへ入らず、skip／0件を成功扱いにできる。

## Write Scope

- `src/control-server/task-assignment/queue/queue-admission.ts`
- `src/control-server/task-assignment/queue/queue-repository.ts`
- `src/control-server/task-assignment/queue/queue-scheduler.ts`
- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`
- `src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts`
- `tests/unit/control-server/task-assignment/queue/`
- `tests/unit/awop-06-04-child-task-receipt-transaction.test.ts`
- `tests/integration/awop-06-09-project-fair-admission/`
- `tests/integration/awop-06-04-child-task-receipt-transaction.test.ts`
- `tests/integration/awop-09-02-C0-durable-command-outbox.test.ts`
- `tsconfig.control-plane-tests.json`
- `.github/workflows/ci.yml`
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-09-R1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

既存のProject内FIFO、依存、Conflict、Change Reservationの判定規則、B-09の具体値、Web／Runner、Prisma Schema／Migration、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。今回追加した受領境界を既存のdurable Task Group receipt callerへ必須接続するため、`child-task-receipt-transaction.ts`とその既存Unit／Integration Testだけを対象へ含める。今回のfail-closed契約に追従する既存の直接durable claim Integration fixtureとして、AWOP-09-02 C0の測定済みtest Policy供給も対象へ含める。追加Pathが必要な場合は実装を広げず、理由を`partial` Reportへ返す。専用DB Testをskip、Test収集除外、0件成功で回避しない。

## 対象

- [x] Queueのenqueue／requeueと受領Transactionで、明示的に供給されたAdmission Policyを同じTransaction／lock境界で必須評価・確保し、未設定・不完全Policyをfail-closedにする
- [x] 既存のdurable Task Group receipt callerが測定済みPolicyを受領Transactionへ明示供給し、Policy未設定のまま実運用Clientを無制限に通さない
- [x] 既存の直接durable claim Integration callerも測定済みtest Policyを明示供給し、fail-closed受領契約を回避しない
- [x] 上限拒否時にClaim、Lease、Change Reservation、Execution、Outboxを保存せず、同時受領で一件だけが資源を確保する
- [x] Safety Queueの同一操作再送だけをduplicate acceptedとし、Project、kind、処理対象payloadが異なる同一IDを安定したconflictとして拒否する
- [x] Safety unitsを一度だけ正規化し、capacity=1／units=2を評価と`tryAcquire()`の両方で拒否する
- [x] 新規Unit／DB Integrationを通常のcompiled test収集と、専用PostgreSQLのrequired CI Gateへ接続する

## 受け入れ条件

- [x] AWOP-06-09の公平性・安全処理機能を保持し、Queue投入だけでなく受領境界でもProject／サービス上限と予約容量を守る
- [x] 上限到達・同時受領・rollbackで部分状態を残さず、拒否理由と再試行時刻を返す
- [x] Safety操作の同一内容再送は一件の処理へ収束し、Project／payload不一致はaccepted扱いせず、受理済み操作を暗黙に破棄しない
- [x] Admission resourcesのunitsが二重計上／過少計上されず、`tryAcquire`とreleaseの使用量が一致する
- [x] Unitがcompiled Testへ収集され、専用DB Integrationがskip／0件なら失敗するrequired CIで非Skip実行される
- [x] 変更後Headで対象Typecheck、ESLint、`git diff --check`とPR CIが成功する

## 検証

- [x] Admission／Safety Queue Unit Test（Project／payload conflict、units、retry）
- [x] Claim／Lease／Reservation／Execution／Outboxの同時受領・上限拒否・rollback Database Integration Test
- [x] 専用`awop_test`の非Skip required CI Gate（0件／skip失敗）
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`
- [x] PR #17の最新Head／CI（Coordinator確認）

## Coordinator統合操作

Workerの変更を元の#17 Head Branchへ反映し、base／差分／CIを確認する。MergeはこのFollow-upの受入範囲に含めない。

## Coordinator受入Evidence（2026-09-13）

- Attempt 07／08のReport、Summary、実差分を確認し、変更はTicketのWrite Scope内に限定した。AWOP-09-02 C0の既存直接claim Integrationにはtest-onlyの測定済みPolicyを供給し、Production B-09値は追加していない。
- Coordinator専用PostgreSQLでMigration／Reset後に、AWOP-09-02 C0を1/1 pass・0 skip、AWOP-06-04 receipt Integrationを9/9 pass・0 skip、AWOP-06-09 admission Integrationを2/2 pass・0 skipで順次確認した。
- 対象Unit 30件、`npm run build:control-plane-tests`、`npm run typecheck:control-plane-tests`、対象ESLint、YAML parse、`git diff --check`が成功した。
- Control Plane PR #17はHead `e17d25bf78e49af22d9771972701ca247dd0a850`、Base `f81efc274f3ec21d666272ae807411d015ed6069`、Merge状態 `CLEAN`、CI run `34742990484` の `check` が成功、PRはOPENのまま。Mergeは実行していない。
