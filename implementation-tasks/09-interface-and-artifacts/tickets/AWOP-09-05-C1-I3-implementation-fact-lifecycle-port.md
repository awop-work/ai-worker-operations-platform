# AWOP-09-05-C1-I3: IMPLEMENT Integration Fact更新／Task lifecycle Port

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（C1-I2のproduction Read／Auth compositionと重複計上しない）
- 対応要件：`requirements/04-workflow.md` 7.9、`requirements/09-interface-and-artifacts.md` 14.2、`requirements/13-decisions.md` A-06、A-14
- 対応AC：AC-02、AC-14
- 親チケット：AWOP-09-05-C1
- 関連追補：AWOP-09-05-C1-I1、AWOP-09-05-C1-I2
- 依存：AWOP-04-11-D1、AWOP-04-11-D2、AWOP-04-11-D3、AWOP-09-05-C0-I1、AWOP-09-05-C0（DONE相当の成果を確認済み）。AWOP-09-05-C1-I1のpartial attempt-01で得たRoute／Read契約と、AWOP-09-05-C1-I2のpartial attempt-01 Report／compositionを引継ぎ情報として利用する。I1／I2の専用DB再検証と最終受入はI3後に行う
- 所有Repository：`awop-control-plane`

## 目的

AWOP-09-05-C1-I2が確認した不足境界を埋め、Integration Confirmationの成功結果を既存のIMPLEMENT Task lifecycleへtransactionalに渡す、狭いserver-owned Portを提供する。既存のD2判定、Run ControllerのDONE所有、Task version競合、監査・履歴境界を再利用し、Confirmation専用の第二状態機械を作らない。

## Write Scope

- `src/control-server/task-assignment/implementation-done-fact-repository.ts`：IMPLEMENTのserver-owned完了Fact（`integrationConfirmed`）を、ProjectContext・Task version・Execution・actorを検証してtransaction内で更新する狭いPort。既存`TaskStateRepository`のtransaction-bound transition／DONE境界、Task state／process history、optimistic version、Audit append境界を再利用し、一般Task state machineを複製しない
- `src/control-server/workflow/integration-confirmation-production-composition.ts`：C1-I2のproduction Read compositionへ、上記Portを使うWriterを接続する。Browser入力・I2の`IntegrationConfirmationConfirmed`を直接永続化しない
- `src/auth/server-bootstrap.ts`：必要な場合だけ既存production compositionへWriterを渡す接続を更新する
- `tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts`
- `tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts`

既存の`integration-confirmation-contract.ts`、`integration-confirmation-web-operation.ts`、`TaskStateRepository`のtransaction-bound Project／version／Execution境界、Audit Event append、Run Controller／既存DONE遷移を再利用する。`task-state-repository.ts`はAWOP-10-04-C1が所有するため変更しない。既存のRestore／WAITING差分をリセット・削除・整形上書きしない。

## 対象

- [x] Project Scope、Task ID、IMPLEMENT Task、現在のREVIEW／WAITING状態、Execution ID、Runner／Evidenceの最新状態をserver-sideで再確認する
- [x] `expectedTaskVersion`をtransaction内で検証し、最新のImplementation done conditionsの`integrationConfirmed`だけをserver-ownedに更新する。Verifier、Evaluator、Finalizer、Remote、Human Gate、BaselineのFactをBrowserやConfirmation payloadから変更しない
- [x] Fact更新と必要なAuditを同一transactionへ束ね、非DONEのFact更新ではversionを一度だけ増やす。全条件充足時は更新後versionを既存transaction-bound DONE遷移へ渡し、競合・Audit失敗・履歴失敗は全体をrollbackする
- [x] Integration Confirmation後に既存DONE条件を再検査し、未充足ならREVIEWを維持する。全条件充足時だけ既存Run Controller／Task lifecycleのDONE境界へ渡す

## 対象外

- 新しいTask state machine、強制DONE、BrowserだけのDONE、直接Prisma更新をWeb Operationへ追加すること。Adapter以外のBrowser／Route層からTaskを直接更新しない
- `integration-confirmation-contract.ts`の判定意味、Evidence／Remote／Runnerの取得仕様、C1-I1のRoute／CSRF、Web UI、Runner、Protocol、Map Change Approval、Human Gate一般操作
- Schema／Migration、AWOP-10-04のRestore／Re-login仕様、Package、共有設定、main、Ticket以外の実行順文書

## 受け入れ条件

- [x] server-owned PortがProject越境、非IMPLEMENT Task、Offline、古いTask version、Execution不一致、候補／Evidence不一致、既確認済み重複を安定した理由Codeで拒否し、Taskを変更しない
- [x] 正常Confirmationは最新のD2 `CONFIRMED`結果とEvidence／Snapshot／Remote identityをtransaction内で再検証し、`integrationConfirmed`以外の完了Factを変更せず、Audit／履歴とversionを整合させる
- [x] 他のDONE条件が未充足なら`REVIEW`を維持し、更新後のserver-owned versionを返す。Browserの`doneEligible`だけでDONEへ進めない
- [x] 全DONE条件が再検査で充足した場合だけ既存Run Controller／Task lifecycleのDONE遷移を通り、Task state／process historyとversionが既存規約どおりになる。新しい直接DONE経路を作らない
- [x] 同一versionの同時Confirmationは一件だけ成功し、他はversion／concurrency理由で拒否される。Audit／Task更新／履歴のいずれかが失敗した場合は全体がrollbackする

## 検証

- [x] Unit Test：Port入力、Project／Task／Execution／Evidence／Runner境界、Fact保持、REVIEW維持、DONE境界、重複／競合、Audit／履歴失敗のfail-closed
- [x] 専用`awop_test` DB Integration：正常Confirmation、各否定経路、同時実行、rollback、未充足REVIEW、全条件充足時の既存DONE遷移をskipなしで確認する
- [x] `npm run db:validate`、対象Typecheck、対象Lint、architecture／file-size check、`git diff --check`

## 実装メモ

I2 attempt-01はproduction Read／Auth compositionとfail-closed POSTまで実装したが、既存`TaskStateRepository`がIMPLEMENTの完了Fact更新を表現できないためpartialとなった。本Ticketではその所有境界だけを追加する。既存のTask／Execution／Evidence lifecycleでtransactionとAuditを表現できない場合は、未監査の直書きやDONE迂回をせずpartial Reportで不足を返す。I3受入後にI2を再Dispatchし、専用DBのConcurrency／Rollback／REVIEW／DONE gateを完了させる。

## Coordinator回収記録（2026-09-21、attempt-01）

- `worker-host/worker-1/AWOP-09-05-C1-I3/attempt-01/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I3`で`REVIEW / partial`として回収した。
- server-owned Implementation done-fact Port、既存Task lifecycleのtransaction接続、I2 composition接続、Unit／Integration Testを実装し、Unit 6/6、対象TypeScript diagnostics、対象Lint、Prisma validate、`git diff --check`は成功した。
- 専用`awop_test` Integration 3件（partial REVIEW、全条件DONE、同一version Concurrency）はDB環境不足でskipされ、正常系／DONE／Concurrencyの必須Gateが未確認である。I3は受入せず`IN_PROGRESS`を維持する。
- `awop-local-postgres`の稼働を確認した。Worker Hostへloopbackの専用`awop_test`接続を`local-test-db`で注入して再Dispatchし、skipなしのIntegration検証を行う。

## Coordinator回収記録（2026-09-21、attempt-06）

- `worker-host/worker-2/AWOP-09-05-C1-I3/attempt-06/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I3`で`REVIEW / partial`として回収した。
- evidence_refsのfixture修正、Unit 6/6、対象Typecheck／Lint、`db:validate`、architecture／file-size check、`git diff --check`は成功した。
- Coordinatorで専用DB Integrationを再実行したところ、fixtureの`COMPLETED` Claimに`released_at`が設定されておらず、`claims_released_at_check`で3件ともfixture生成前に失敗した。これは実装修正ではなくTest fixtureの未整合であるため、I3は受入せず`IN_PROGRESS`を維持し、Claimの終了時刻を含む正しいfixtureへ修正してから再検証する。

## Coordinator回収記録（2026-09-21、attempt-07）

- `worker-host/worker-2/AWOP-09-05-C1-I3/attempt-07/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I3`で`REVIEW / partial`として回収した。
- evidence_refsを空配列にし、`COMPLETED` Claimへ`released_at`を設定したfixture修正、Unit 6/6、対象Lint、`db:validate`、architecture／file-size check、`git diff --check`は成功した。
- 専用`awop_test` DB Integration 3件はPrisma接続hookでPostgreSQLへ到達できず、fixture生成前に失敗した。対象Typecheckも並行変更中のAWOP-10-04テストにある既存のTS1308で完了しなかった。I3は受入せず`IN_PROGRESS`を維持し、専用DB接続下で3件をskipなしで再検証する。

## Coordinator再検証記録（2026-09-21）

- attempt-07のfixture修正後、Coordinatorの専用`awop_test` DBでIntegration 3件を再実行した。
- PostgreSQL接続は成立したが、3件ともfixture生成時の`claims` INSERTで`INSERT has more expressions than target columns`となった。必須ケースはまだProduct logicへ到達していないため、I3は受入せず`IN_PROGRESS`を維持する。
- `claims` fixtureの列／値対応を修正したretryを同じ正式TicketでDispatchし、3件をskipなしで再検証する。

## Coordinator回収記録（2026-09-21、attempt-08）

- `worker-host/worker-1/AWOP-09-05-C1-I3/attempt-08/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I3`で`REVIEW / partial`として回収した。
- evidence_refs fixture修正、Unit 6/6、対象Typecheck／Lint、`db:validate`、architecture／file-size check、`git diff --check`は成功した。専用DB Integration 3件はWorker HostのPostgreSQL不通で未検証だった。
- Coordinatorの専用DB再検証では、fixture生成時の`claims` INSERTが列数不一致で失敗し、3件ともProduct logicへ到達しなかった。I3は受入せず`IN_PROGRESS`を維持し、fixtureの全INSERTを実スキーマと照合するretryへ戻す。

## Coordinator回収記録（2026-09-21、attempt-09）

- `worker-host/worker-1/AWOP-09-05-C1-I3/attempt-09/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I3`で`REVIEW / partial`として回収した。
- 修正済みfixtureのUnit 6/6、`git diff --check`は成功した。専用DB IntegrationはWorker HostのPostgreSQL不通で未検証だった。
- Coordinatorの専用`awop_test`で3ケースをskipなしで実行でき、fixture生成は成功したが、partial REVIEW／全条件DONEの2件は`INTEGRATION_CONFIRMATION_WEB_UNAVAILABLE`で拒否され、Concurrencyは成功数0（期待1）だった。I3は受入せず`IN_PROGRESS`を維持し、production composition／Fact Portの実DB経路とConcurrency結果を修正してから再検証する。

## Coordinator回収記録（2026-09-21、attempt-10）

- `worker-host/worker-1/AWOP-09-05-C1-I3/attempt-10/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I3`で`REVIEW / partial`として回収した。
- evidence_refs fixture、Unit 6/6、対象Typecheck／Lint、schema／architecture／file-size check、`git diff --check`は成功したが、Worker HostのDB不通によりIntegration 3件は未検証だった。
- Coordinatorで確認済みのProduct logic失敗（production compositionが`INTEGRATION_CONFIRMATION_WEB_UNAVAILABLE`、Fact Port Concurrency成功数0）への実装修正がReportに含まれていないため、I3は受入せず`IN_PROGRESS`を維持する。次回は`hasIntegrationConfirmationProductionPersistence`の実Prisma delegate判定と、Fact Portのtransaction／version競合経路を修正・検証する。

## Coordinator回収記録（2026-09-21、attempt-11）

- `worker-host/worker-1/AWOP-09-05-C1-I3/attempt-11/coordination-report.json`を確認した。`_collect AWOP-09-05-C1-I3`は既に`REVIEW / partial`へ回収済みで、再実行は`cannot collect a report from REVIEW`となった。
- `evidence_refs` fixture修正、Unit 6/6、I2／I3 lifecycle writer回帰10/10、compiled test、対象Typecheck／Lint、`db:validate`、architecture／file-size check、`git diff --check`は成功した。Worker Hostでは専用DBへ接続できず、Integration 3件はfixture生成前に未検証だった。
- Coordinatorで確認済みのProduct logic失敗（production compositionが`INTEGRATION_CONFIRMATION_WEB_UNAVAILABLE`、Fact Port Concurrency成功数0）は未解消で、attempt-11にも実装修正は含まれないため、I3は受入せず`IN_PROGRESS`を維持する。次回は専用DBで3ケースをskipなしに実行し、production Fact Portの実永続化失敗箇所とversion競合経路を修正・検証する。

## Coordinator回収記録（2026-09-21、attempt-12）

- `worker-host/worker-1/AWOP-09-05-C1-I3/attempt-12/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I3`で`REVIEW / partial`として回収した。
- `evidence_refs` fixture、Unit 6/6、I2 writer回帰4/4、compiled test、対象Typecheck／Lint、`db:validate`、architecture／file-size check、`git diff --check`は成功した。Worker Hostでは専用DBへ接続できず、Integration 3件は未検証だった。
- Coordinatorの専用`awop_test`ではDB接続とfixture生成に成功したが、partial REVIEW／全条件DONEの2件が`INTEGRATION_CONFIRMATION_WEB_UNAVAILABLE`で拒否され、Concurrencyは成功数0（期待1）だった。attempt-12にもProduct logic修正は含まれないため、I3は受入せず`IN_PROGRESS`を維持する。次回はFact Portの実永続化失敗（Audit append／DONE遷移を含む）を特定して修正し、専用DB 3ケースをskipなしで再検証する。

## Coordinator回収記録（2026-09-21、attempt-13）

- `worker-host/worker-1/AWOP-09-05-C1-I3/attempt-13/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I3`で`REVIEW / partial`として回収した。
- fixture、Unit 6/6、I2 writer回帰4/4、typecheck／lint／build／`db:validate`／`git diff --check`は成功したが、Worker Hostの専用DB不通によりIntegration 3件はfixture生成前に未検証だった。Reportの変更Pathはfixtureテストのみで、Product logic修正は含まれない。
- attempt-12のCoordinator専用`awop_test`で確認済みのProduct logic失敗（正常系2件の`INTEGRATION_CONFIRMATION_WEB_UNAVAILABLE`、Concurrency成功数0）は未解消のため、I3は受入せず`IN_PROGRESS`を維持する。次回はfixture再修正を繰り返さず、Fact Portの実永続化失敗（Audit append／DONE遷移を含む）とversion競合経路を修正し、専用DB 3ケースをskipなしで再検証する。

## 次回Dispatch指示（2026-09-21）

- Coordinatorの専用`awop_test`ではfixture生成と`hasIntegrationConfirmationProductionPersistence`のdelegate判定まで成功しており、`evidence_refs` fixtureは原因ではない。次回はfixtureだけを変更せず、production Fact Portの`persist`から`AuditEventStore` append、transaction-bound DONE遷移、Serializable version競合までの実DB失敗を特定する。
- `INTEGRATION_CONFIRMATION_WEB_UNAVAILABLE`へ一律変換される前の永続化失敗を、既存のfail-closed境界とRollback規則を壊さない形で修正する。partial REVIEW、全条件DONE、同一version Concurrencyの3ケースを専用DBでskipなしに通し、Product logicの変更Pathと回帰検証をReportへ記録する。

## Coordinator回収記録（2026-09-21、attempt-14）

- `worker-host/worker-1/AWOP-09-05-C1-I3/attempt-14/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I3`で`REVIEW / partial`として回収した。
- Unit 6/6、I2 writer回帰4/4、`db:validate`、対象Typecheck／Lint、architecture／file-size check、`git diff --check`は成功した。Worker環境では`TEST_DATABASE_URL`未設定でIntegration 3件はfixture生成前に失敗し、変更Pathもfixtureテストのみだった。
- attempt-12のCoordinator専用`awop_test`で確認済みのProduct logic失敗（正常系2件の`INTEGRATION_CONFIRMATION_WEB_UNAVAILABLE`、Concurrency成功数0）は未解消である。I3は受入せず`IN_PROGRESS`を維持し、fixture修正の再試行ではなくFact Portの実永続化経路修正とCoordinator DB 3ケースのskipなし再検証を要求する。

## Coordinator回収記録（2026-09-21、attempt-15）

- `worker-host/worker-1/AWOP-09-05-C1-I3/attempt-15/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I3`で`REVIEW / blocked`として回収した。
- `local-test-db`のWorker環境プロファイルが「source unavailable or unsafe」と判定し、Codex execは開始されず、変更Pathと検証結果はなかった。
- これはTicketの外部前提障害ではなく、実行モード選択によるretryableなWorker環境エラーである。`_block`は実行せず、I3は`IN_PROGRESS`を維持する。Coordinator DBは利用可能なため、次回は`none`でProduct logicの修正・検証を継続する。

## Coordinator回収記録（2026-09-22、attempt-16）

- `worker-host/worker-1/AWOP-09-05-C1-I3/attempt-16/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I3`で`REVIEW / partial`として回収した。
- WorkerはProduct logic関連の変更Path、Unit 6/6、対象Typecheck／Lint、`db:validate`、architecture／file-size check、`git diff --check`を報告したが、Worker DB不通でIntegration 3件は未検証だった。
- Coordinatorの専用`awop_test`で3ケースを実行した結果、partial REVIEW／全条件DONEの両ケースは`INTEGRATION_CONFIRMATION_WEB_UNAVAILABLE`、Concurrencyは成功数0だった。追加の内部診断で、両ケースともFact更新後のAudit appendが`AuditEventContractError`の`restoreGeneration`入力不正で失敗していることを特定した。I3は受入せず`IN_PROGRESS`を維持し、Audit contractが受け付けるRestore Generation型への正規化、Rollback、DONE遷移、Concurrencyを修正・再検証する。

## Coordinator回収記録（2026-09-22、attempt-17）

- `worker-host/worker-1/AWOP-09-05-C1-I3/attempt-17/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I3`で`REVIEW / partial`として回収した。
- Unit 6/6、対象Typecheck／Lint、`db:validate`、architecture／file-size check、`git diff --check`は成功したが、Worker DB不通でIntegration 3件は未検証だった。Reportの変更PathはProduct logicを含むが、`restoreGeneration`の正規化修正は確認できなかった。
- Coordinatorの専用`awop_test`を再実行しても、正常系2件は`INTEGRATION_CONFIRMATION_WEB_UNAVAILABLE`、Concurrencyは成功数0（期待1）で、attempt-16のAudit append失敗が再現した。I3は受入せず`IN_PROGRESS`を維持し、`restoreGeneration`をAudit contractの受入型へ正規化した実装と3ケースのskipなし検証を要求する。

## Coordinator回収記録（2026-09-22、attempt-18）

- `worker-host/worker-1/AWOP-09-05-C1-I3/attempt-18/coordination-report.json`を確認し、`_collect AWOP-09-05-C1-I3`で`REVIEW / partial`として回収した。
- Prisma `bigint`の`RestoreGeneration`正規化、Unit 6/6、対象Typecheck／Lint、`db:validate`、architecture／file-size check、`git diff --check`は成功した。Worker DB不通でIntegration 3件はWorker側未検証だった。
- Coordinatorの専用`awop_test`では、3ケースともFact PortのProduct logicを通過した後、`cleanupFixture`が`audit_events`を削除しようとしてappend-only triggerの`55000 audit_events is append-only`で失敗した。I3は受入せず`IN_PROGRESS`を維持する。Auditの削除・trigger無効化は行わず、append-onlyを保持したfixture後処理へ修正し、3ケースをskipなしで再検証する。

## 次回Dispatch指示（2026-09-22）

- Product logicは`restoreGeneration`正規化後に3ケースともAudit append／DONE／Concurrencyの検証地点まで到達している。次回は`tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts`のfixture後処理だけを、Audit append-only規約を保持する形で修正する。
- `audit_events`のDELETE、TRUNCATE、trigger無効化、DB直接改変による回避は行わない。後処理失敗で受入結果をマスクしないよう、専用`awop_test`で3ケースのProduct assertionとAudit／History／version／Concurrency結果をskipなしに確認する。

## Coordinator最終受入確認（2026-09-22、attempt-20／21）

- attempt-20は`local-test-db`環境プロファイルがCodex実行前に`source is unavailable or unsafe`として停止したため、`_collect AWOP-09-05-C1-I3`で`REVIEW / blocked`として回収した。実装修正を伴わないretryableなWorker環境条件であり、外部Blockerとして`_block`せず、Ticketは`IN_PROGRESS`を維持した。
- attempt-21の`completed` Reportを確認し、既存I3差分とappend-only-safeなfixture後処理を保持したまま、`npm run db:validate`、対象Typecheck、対象Lint、architecture／file-size check、`git diff --check`、Unit 6/6が成功していることを確認した。
- Coordinator専用`awop_test`で、部分ConfirmationのREVIEW維持、全条件Confirmationの既存DONE遷移とHistory、同一version同時Confirmationの一件成功・一件拒否を、3/3 skip-freeで確認した。Audit append、Task version、History、Concurrencyの結果は各ACと整合し、`audit_events`の削除・TRUNCATE・trigger無効化は行っていない。
- 実差分をI3のWrite Scopeと突合し、Project／Task／Execution／Runner／Evidence／version境界、重複・否定経路、transaction-bound Fact更新、既存DONE lifecycle、Audit rollback境界を確認した。I3の受入条件とValidation Gateは充足したため、`_accept AWOP-09-05-C1-I3`で`DONE`へ遷移する。
