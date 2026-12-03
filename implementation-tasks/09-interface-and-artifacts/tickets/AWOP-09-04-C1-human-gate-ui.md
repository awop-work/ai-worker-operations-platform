# AWOP-09-04-C1: Human Gate Inbox・再提出画面

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 対応AC：AC-11、AC-22
- 親チケット：AWOP-09-04
- 依存：AWOP-07、AWOP-09-01、AWOP-09-04-C1-I1、AWOP-09-04-C1-I2、AWOP-09-04-C1-I3、AWOP-09-04-C1-I4、AWOP-09-04-C1-I5

## Write Scope

- `src/app/projects/[projectId]/gates/page.tsx`（ProjectスコープのHuman Gate Inbox Routeだけ）
- `src/app/human-gates/`（Human Gateの既存API adapter、入力検証、表示用logic、Component、Styleの新規Fileだけ）
- `tests/human-gates/`（現在承認者、判断材料、選択肢、履歴、差し戻し／再提出／再エスカレーション、disabled状態を保証する最小UI／logic Testだけ）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-04-C1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

既存の同一Origin `BrowserApiClient` と承認済みHuman Gate API／DTOだけを利用し、Control Plane API／Domain／認証・認可・状態遷移、DB／Schema／Migration、Protocol、Runner、既存のRequest／Contract／Approval／Dashboard／Project設定／Runner設定画面、`src/browser/api-client.ts`、`package.json`、共有設定、既存Test、Ticket status、README、`EXECUTION_ORDER.md`、mainは変更しない。新しいEndpoint、API／DTO、権限判定、Domain状態機械、直接DBアクセス、条件付き承認UIは追加しない。既存API境界が未提供または必要な操作を表現できない場合は、推測実装せず`partial` Reportで不足境界を返す。

## 目的

Human Gateの現在承認者、判断材料、選択肢、履歴と差し戻し・再提出・再エスカレーション操作を表示する。

## Control Plane Integration Follow-up

- [AWOP-09-04-C1-I1](./AWOP-09-04-C1-I1-human-gate-browser-api.md) は、C1 attempt-01で不足が判明した同一Origin Human Gate GET／POST APIと固定DTOのRoute／Read境界を担当する。
- [AWOP-09-04-C1-I2](./AWOP-09-04-C1-I2-human-gate-browser-composition.md) は、09-03-C0-I1と重なるProcess-owned CompositionをI1から分離して担当する。I1／I2受入後にC1を同じ正式Ticketから再Dispatchし、C1の成果は親Web PR #5、I1／I2の成果は親Control Plane PR #45へ統合する。
- [AWOP-09-04-C1-I4](./AWOP-09-04-C1-I4-human-gate-browser-actor-context.md) は、本番画面で欠けていたSession由来Actor ContextをControl Planeの一覧Responseへ追加する。
- [AWOP-09-04-C1-I5](./AWOP-09-04-C1-I5-human-gate-authenticated-action-wiring.md) は、I4のActor Contextと既存double-submit CSRF CookieをWebへ接続し、caller inputへ依存しない送信前制御を成立させる。

## 対象

- [ ] Human Gate Inboxを実装する
- [ ] 判断材料、選択肢、履歴を表示する
- [ ] 差し戻し、再提出、再エスカレーション操作を接続する

## 受け入れ条件

- [ ] 現在承認者と履歴を明示する
- [ ] 権限／状態に合わない判断を送信しない
- [ ] 条件付き承認UIを追加しない

## 検証

- [ ] Gate操作UI Integration Test

## Coordinator開始ゲート（2026-09-17）

- `AWOP-07`の関連正式Ticket群、`AWOP-09-01`、`AWOP-09-04-C0`、`AWOP-09-04-C0-I1`を`DONE`として受入済みであり、C1の依存を満たす。
- `AWOP-09-04-C2`は`IN_PROGRESS`だが、変更範囲はProject／Runner設定のためC1の`src/app/human-gates/`および`src/app/projects/[projectId]/gates/`と競合しない。C1とC2はExecution Orderどおり並行できる。
- C1を`READY`へ昇格し、`none`／`web`でWorker-1のattempt-01へDispatchした。実装成果はC1専用PRを作らず、Coordinatorが既存のAWOP-09-04 Web親PR #5へ統合する。
- WebはServer Componentを既定とし、必要なClient境界だけを局所化する。Projectスコープ、認証・認可、Gate操作の最終可否はServer／API Contractを正本とし、UIはRead Modelに基づく表示と送信前制御に限定する。

## Coordinator回収記録（2026-09-17、attempt-01）

- Worker-1のReportをRuntime Rootから確認し、`_collect AWOP-09-04-C1`で`REVIEW / partial`として回収した。変更Pathはなく、製品コードは変更されていない。
- `git diff --check`は成功したが、依存未提供のためTest、Typecheck、Buildは実行されていない。Control PlaneにHuman Gate用の同一Origin Browser GET／POST APIと固定DTOがなく、Ticketの禁止範囲へ新Endpoint／DTOを追加しない判断は適切である。
- C1の未充足ACは残るため、C1と親`AWOP-09-04`は`IN_PROGRESS`を維持する。API／DTO境界が正式提供されるまで`_accept`／`_block`とC1専用PR作成は行わない。

## Coordinator Follow-up起票記録（2026-09-17）

- C1 attempt-01の不足を、既存C1のWrite Scope拡張ではなく[AWOP-09-04-C1-I1](./AWOP-09-04-C1-I1-human-gate-browser-api.md)と[AWOP-09-04-C1-I2](./AWOP-09-04-C1-I2-human-gate-browser-composition.md)へ分離した。C1はI1／I2受入まで`IN_PROGRESS`で保持し、両方を完了扱いにするまでUIの再Dispatchは行わない。

## Coordinator回収記録（2026-09-17、C1-I1 attempt-03）

- `AWOP-09-04-C1-I1`はReport回収、差分・受入条件・Validation確認後に`DONE`へ受入した。
- `AWOP-09-04-C1-I2`は`AWOP-09-03-C0-I1`とのComposition Scope重複が残るため`BACKLOG`であり、I2受入までC1のUI再Dispatchは行わない。C1は`IN_PROGRESS`を維持する。

## Coordinator回収記録（2026-09-20、attempt-05）

- Worker-1の`completed` Reportを確認し、`_collect AWOP-09-04-C1`で`REVIEW / completed`として回収した。7つの変更PathはWrite Scope内で、Worker報告のTest、Typecheck、Lint、webpack Build、差分検査は成功している。
- ただし本番Routeは`HumanGates`へ`currentUserId`と`csrfToken`を渡さず、現行Componentは全操作を無効にする。さらにRoot Layoutに`csrf-token` Metaはなく、操作を有効化してもPOST前に`CSRF_TOKEN_MISSING`となる。親ACの送信前拒否とServer側拒否、およびC1の操作接続を満たさないため受入しない。
- Session由来Actor ContextをControl Planeで固定するC1-I4と、そのContextおよび既存double-submit CSRF CookieをWebへ接続するC1-I5へ不足境界を分離した。C1は`IN_PROGRESS`のまま保持し、I4／I5受入後に親Acceptanceを再確認する。
