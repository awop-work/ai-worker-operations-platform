# AWOP-09-03-C0-I7: Dashboard Production Build推移import解決

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（C0-I6の既存実装と重複計上しない）
- 種別：C0 Integration Follow-up（CI）
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2、15.1、16.1
- 対応AC：AC-03、AC-04、AC-07、AC-08、AC-14、AC-18
- 親チケット：AWOP-09-03-C0
- 関連親チケット：AWOP-09-03
- 先行Snapshot：AWOP-09-03-C0-I6 attempt-02のDashboard production import graph
- 依存：AWOP-09-03-C0-I6（指定10 import解決済み、TicketはCI待ちで`IN_PROGRESS`）
- 所有Repository：`awop-control-plane`

## 目的

AWOP-09-03-C0-I6で解決した10 importの先にある既存NodeNext相対`.js` importを、Next.js 16／Turbopackと既存Node向けCompileの両方で解決し、Control Plane PR #57のProduction Build gateを通す。

## Write Scope

- `next.config.ts`（下記10 importの解決に必要な最小設定だけ）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-03-C0-I7/`（CoordinatorがReportからmaterializeするSummary）

変更は次の既存相対importの解決だけに限定する。

- `cancel-state-machine.js`
- `command-outbox-contract.js`
- `conflict-decision.js`
- `conflict-snapshot.js`
- `map-constraints/contracts.js`
- `map-constraints/nodes.js`
- `map-constraints/relations.js`
- `map-constraints/version.js`
- `task-state-lifecycle.js`
- `verification-snapshot-contract.js`

Attempt 1のProduction Buildで上記解決後に到達した、同じMap／Cancel module subgraphの次の4 importも継続Scopeとする。

- `cancel-audit-boundary.js`
- `map-constraints/contracts.js`から到達する同一directoryの`contracts.js`
- `map-constraints/contracts.js`から到達する同一directoryの`input.js`
- `map-constraints/contracts.js`から到達する同一directoryの`version.js`

Task状態遷移、Cancel、Command Outbox、Conflict、Map、Verification Snapshot、Persistence、認可、Schema／Migration、公開API、Dashboard payloadの業務挙動は変更しない。全Repositoryのimportを一括変換せず、上記以外のPathが必要なら`partial` Reportで理由を返す。

## 対象

- [ ] I6から到達する上記10 importと、同一subgraphで後続した上記4 importをNext.js 16／Turbopackで解決する
- [ ] 既存のNodeNext Compile／compiled test import rewriteを維持する
- [ ] import解決以外のDomain／Persistence／API挙動を変更しない

## 対象外

- C0-I1のRead projection、serializer、Response、認可Composition、DB Integration fixture
- Task／Execution／Queue／Claim／Lease／Reservation／Conflict／Cancel／Mapの状態・判定・永続化変更
- Prisma Schema／Migration、Web、Runner、Protocol、共有Package変更
- 既存Edge Runtimeの`node:crypto`／`setImmediate` warningや無関係なRepository-wide refactor

## 受け入れ条件

- [ ] lockfileどおりのNext.js 16.3.4で`npm run build:web`が成功し、上記14件の`Module not found`が発生しない
- [ ] `npm run typecheck`、`npm run lint`、Repository compile／対象Unitが成功する
- [ ] C0-I1のProject／Task Scope、Fail-closed、Read-only、不開示境界とI2〜I6の既存契約を変更しない
- [ ] 差分がWrite Scope内のimport解決だけで、Schema／Migrationおよび業務ロジックを変更しない
- [ ] Control Plane PR #57の変更後Headでrequired CIが成功する

## 検証

- [ ] `npm run build:web`
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run build:repository`と対象compiled Unit
- [ ] `git diff --check`
- [ ] Control Plane CI gate

## Coordinator開始ゲート（2026-09-19）

- I6 attempt-02で最初の10 importは解消済みで、Typecheck、Lint、Repository compile、対象compiled Unit 157件、`git diff --check`が成功した。
- 同SnapshotをlockfileどおりのNext.js 16.3.4で再検証し、上記10件だけが次の`Module not found`として確認された。既存Edge Runtime warningは本Ticketの対象外である。
- すべて既存`.ts`実体が存在し、`next.config.ts`の限定aliasで解決可能である。外部Decision、Credential、Schema変更は不要で、I1のDB fixture Scopeとも重複しない。
- I1、I6、C0、C1、C2、親AWOP-09-03は本TicketのBuild／CI受入まで`IN_PROGRESS`または未着手のまま保持する。

## Attempt 1継続判定（2026-09-19）

- 指定10 aliasの追加後、Typecheck、Lint、Repository compile、compiled Unit 842件、`git diff --check`が成功した。
- Production Buildは指定10件を越えて進み、同じMap／Cancel subgraph内の`cancel-audit-boundary.js`、`contracts.js`、`input.js`、`version.js`だけを8 resolution siteで報告した。既存Edge Runtime warningは引き続き対象外である。
- 4件はすべて既存`.ts`実体があり、`next.config.ts`の同じ限定alias方式で解決できるため、本Ticketの継続Scopeとしてattempt 2で処理する。業務ロジック、Schema／Migration、I1 fixtureは変更しない。
