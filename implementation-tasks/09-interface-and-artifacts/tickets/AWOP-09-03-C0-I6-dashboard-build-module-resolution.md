# AWOP-09-03-C0-I6: Dashboard Production Build import解決

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（C0-I1の既存実装と重複計上しない）
- 種別：C0 Integration Follow-up（CI）
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2、15.1、16.1
- 対応AC：AC-03、AC-04、AC-07、AC-08、AC-14、AC-18
- 親チケット：AWOP-09-03-C0
- 関連親チケット：AWOP-09-03
- 先行Snapshot：AWOP-09-03-C0-I1 attempt-09のDashboard production import graph
- 依存：AWOP-09-03-C0-I2、AWOP-09-03-C0-I3、AWOP-09-03-C0-I4、AWOP-09-03-C0-I5（すべて`DONE`）
- 所有Repository：`awop-control-plane`

## 目的

AWOP-09-03-C0-I1からProduction Compositionへ到達可能になった既存Read ModelのNodeNext相対`.js` importを、Next.js 16／Turbopackと既存Node向けCompileの両方で解決し、Control Plane PR #57の必須Build gateを通す。

## Write Scope

- `next.config.ts`（下記10 importの解決に必要な最小設定だけ）
- `src/control-server/task-assignment/cancel-offline-race-recovery.ts`
- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`
- `src/control-server/conflict/conflict-decision.ts`
- `src/control-server/task-assignment/queue/queue-repository.ts`
- `src/control-server/task-assignment/task-state-lifecycle.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-03-C0-I6/`（CoordinatorがReportからmaterializeするSummary）

変更は次の既存相対importの解決だけに限定する。

- `cancel-review-state-machine.js`
- `claim-reservation-transaction-awop07.js`
- `claim-reservation-transaction-resume.js`
- `conflict-input.js`
- `queue-admission.js`
- `queue-contract.js`
- `queue-scheduler.js`
- `task-state-contract.js`
- `task-state-transition.js`
- `waiting-lease-release.js`

Task状態遷移、Cancel Review、Claim／Reservation、Queue／Scheduler、Conflict、Persistence、認可、Schema／Migration、公開API、Dashboard payloadの業務挙動は変更しない。全Repositoryのimportを一括変換せず、上記以外のPathが必要なら`partial` Reportで理由を返す。

## 対象

- [ ] I1から到達する上記10 importをNext.js 16／Turbopackで解決する
- [ ] 既存のNodeNext Compile／compiled test import rewriteを維持する
- [ ] import解決以外のDomain／Persistence／API挙動を変更しない

## 対象外

- C0-I1のRead projection、serializer、Response、認可Composition、DB Integration fixture
- Task／Execution／Queue／Claim／Lease／Reservation／Conflict／Cancelの状態・判定・永続化変更
- Prisma Schema／Migration、Web、Runner、Protocol、共有Package変更
- I1到達以前から存在するEdge Runtimeの`node:crypto` warningや無関係なRepository-wide refactor

## 受け入れ条件

- [ ] lockfileどおりのNext.js 16.3.4でProduction Buildが上記10件を越えて進み、上記10件の`Module not found`と`there must be a path to a root`が発生しない。後続の推移importと最終Build成功は`AWOP-09-03-C0-I7`が所有する
- [ ] `npm run typecheck`、`npm run lint`、Repository compile／対象Unitが成功する
- [ ] C0-I1のProject／Task Scope、Fail-closed、Read-only、不開示境界とI2〜I5の既存契約を変更しない
- [ ] 差分がWrite Scope内のimport解決だけで、Schema／Migrationおよび業務ロジックを変更しない
- [ ] Control Plane PR #57の最終required CI gateが`AWOP-09-03-C0-I7`へ明示的に引き継がれている

## 検証

- [ ] lockfileどおりのNext.js 16.3.4 Production Buildで指定10 importが解消され、後続失敗がI7 Scopeだけであることを確認する
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run build:repository`と対象compiled Unit
- [ ] `git diff --check`
- [ ] Control Plane CI gate

## Coordinator開始ゲート（2026-09-19）

- C0-I1 attempt-09でroute response／dependency validation graphをI1 Write Scope内へ分離し、従来のTurbopack内部panicを解消した。同SnapshotのBuildは上記10件の既存NodeNext相対`.js` importを明示的に報告した。
- 10件はC0-I1のRoute／Read projection Scope外で、既存task-assignment／claim-reservation／conflict／queue sourceまたは`next.config.ts`が所有する。I1へScopeを混在させず、本Ticketを正式なCI Follow-upとする。
- I2〜I5は`DONE`で、現行I1の未Commit差分と本TicketのWrite Scopeは重複しない。外部Decision、Credential、Schema変更は不要である。
- C0-I1はDB fixtureのtitle／actions assertionと専用`awop_test`再確認を並行して継続できる。I1、C0、C1、C2、親AWOP-09-03は本TicketのBuild／CI受入まで`IN_PROGRESS`または未着手のまま保持する。

## Attempt 2継続判定（2026-09-19）

- 指定した10件は`next.config.ts`のTurbopack aliasで解消し、`npm run typecheck`、`npm run lint`、`npm run build:repository`、対象compiled Unit 157件、`git diff --check`が成功した。業務ロジック、Schema、Migrationは変更していない。
- lockfileどおりのNext.js 16.3.4 buildで、指定10件とは別の相対`.js` import 10件が新たに顕在化した。I6の明示Scopeを拡張せず、正式Follow-up `AWOP-09-03-C0-I7`へ分離する。
- 残り10件、変更後HeadのProduction Build成功、Control Plane PR #57 required CIはI7へ引き継ぐ。I6は指定10件の差分・局所検証とNext.js 16.3.4での解消Evidenceを受入後に`DONE`とし、同一`next.config.ts`のWrite ScopeをI7へ直列に渡す。
