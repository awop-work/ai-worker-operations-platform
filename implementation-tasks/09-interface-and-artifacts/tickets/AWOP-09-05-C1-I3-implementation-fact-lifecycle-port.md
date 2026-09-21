# AWOP-09-05-C1-I3: IMPLEMENT Integration Fact更新／Task lifecycle Port

- 状態：IN_PROGRESS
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

- [ ] Project Scope、Task ID、IMPLEMENT Task、現在のREVIEW／WAITING状態、Execution ID、Runner／Evidenceの最新状態をserver-sideで再確認する
- [ ] `expectedTaskVersion`をtransaction内で検証し、最新のImplementation done conditionsの`integrationConfirmed`だけをserver-ownedに更新する。Verifier、Evaluator、Finalizer、Remote、Human Gate、BaselineのFactをBrowserやConfirmation payloadから変更しない
- [ ] Fact更新と必要なAuditを同一transactionへ束ね、非DONEのFact更新ではversionを一度だけ増やす。全条件充足時は更新後versionを既存transaction-bound DONE遷移へ渡し、競合・Audit失敗・履歴失敗は全体をrollbackする
- [ ] Integration Confirmation後に既存DONE条件を再検査し、未充足ならREVIEWを維持する。全条件充足時だけ既存Run Controller／Task lifecycleのDONE境界へ渡す

## 対象外

- 新しいTask state machine、強制DONE、BrowserだけのDONE、直接Prisma更新をWeb Operationへ追加すること。Adapter以外のBrowser／Route層からTaskを直接更新しない
- `integration-confirmation-contract.ts`の判定意味、Evidence／Remote／Runnerの取得仕様、C1-I1のRoute／CSRF、Web UI、Runner、Protocol、Map Change Approval、Human Gate一般操作
- Schema／Migration、AWOP-10-04のRestore／Re-login仕様、Package、共有設定、main、Ticket以外の実行順文書

## 受け入れ条件

- [ ] server-owned PortがProject越境、非IMPLEMENT Task、Offline、古いTask version、Execution不一致、候補／Evidence不一致、既確認済み重複を安定した理由Codeで拒否し、Taskを変更しない
- [ ] 正常Confirmationは最新のD2 `CONFIRMED`結果とEvidence／Snapshot／Remote identityをtransaction内で再検証し、`integrationConfirmed`以外の完了Factを変更せず、Audit／履歴とversionを整合させる
- [ ] 他のDONE条件が未充足なら`REVIEW`を維持し、更新後のserver-owned versionを返す。Browserの`doneEligible`だけでDONEへ進めない
- [ ] 全DONE条件が再検査で充足した場合だけ既存Run Controller／Task lifecycleのDONE遷移を通り、Task state／process historyとversionが既存規約どおりになる。新しい直接DONE経路を作らない
- [ ] 同一versionの同時Confirmationは一件だけ成功し、他はversion／concurrency理由で拒否される。Audit／Task更新／履歴のいずれかが失敗した場合は全体がrollbackする

## 検証

- [ ] Unit Test：Port入力、Project／Task／Execution／Evidence／Runner境界、Fact保持、REVIEW維持、DONE境界、重複／競合、Audit／履歴失敗のfail-closed
- [ ] 専用`awop_test` DB Integration：正常Confirmation、各否定経路、同時実行、rollback、未充足REVIEW、全条件充足時の既存DONE遷移をskipなしで確認する
- [ ] `npm run db:validate`、対象Typecheck、対象Lint、architecture／file-size check、`git diff --check`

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
