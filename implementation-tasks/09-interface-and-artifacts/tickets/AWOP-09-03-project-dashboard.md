# AWOP-09-03: Project DashboardとTask画面

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：14人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2、[13](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-03、AC-04、AC-07、AC-08、AC-14、AC-18
- 依存：AWOP-09-01、AWOP-03〜AWOP-08のRead Model、B-03

## 目的

利用者がTaskの状態、担当、待機理由、次の操作を一画面から判断できるようにする。

## 対象

- [ ] Project一覧、Task Board、Task Detailを実装する
- [ ] 表示状態、内部工程、Task Group、依存、Queue順、競合を表示する
- [ ] Runner、Human Gate、再開可否、Cancelの操作状態を表示する
- [ ] B-03のCancel後処理失敗では安全な理由Code、attempt数、最終試行日時、Task ID、Runner表示名と固定Titleを表示する

## 対象外

- 進捗率
- Task状態や受領可否のDomain判定

## 受け入れ条件

- [ ] WAITINGに理由、次の操作者、解除手順を表示する
- [ ] disabled操作に競合相手または不足条件を表示する
- [ ] 権限のない操作と他ProjectのTaskを表示しない
- [ ] B-03の失敗画面は「再試行」「手順を表示」だけを提供し、全段階完了まで新しいTask受領とAVAILABLE遷移を表示しない

## 検証

- [ ] Role別Component Test
- [ ] Task状態ごとの表示Test
- [ ] 再接続、再開可能、Cancel Reviewの画面Test
- [ ] B-03のCancel後処理失敗、再試行、PAUSED、AVAILABLE復帰条件の画面Test

## 実装メモ

表示用の変換はRead Modelへ寄せ、画面内でWorkflow規則を再実装しない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-03-C0](./AWOP-09-03-C0-project-task-read-ui.md) | 5 | AWOP-09-01、Read Model | IN_PROGRESS |
| [AWOP-09-03-C1](./AWOP-09-03-C1-waiting-actions-ui.md) | 5 | C0 | TODO |
| [AWOP-09-03-C2](./AWOP-09-03-C2-dashboard-role-state-tests.md) | 4 | C0、C1 | TODO |

合計14人日。C0→C1→C2の順で進め、Workflow規則はRead Model／Domainを正本とする。

### C0 Integration Follow-up

| 追補 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-03-C0-I1](./AWOP-09-03-C0-I1-project-dashboard-read-projection.md) | 5（C0と重複計上しない） | AWOP-09-01、既存Read Model | IN_PROGRESS |

I1はC0のWeb実装を再実装せず、現行Control Planeに不足しているProject一覧／Dashboard／Task DetailのRead-only API Projectionだけを補う。I1受入後にC0をLive APIと既存Web adapterで再確認し、C0の受入後にC1→C2を開始する。

## Coordinator開始記録（2026-09-16）

- `AWOP-09-01`、必要な03〜08のRead Model／Contract、承認済みB-03、C0の非重複Web Write Scopeを確認した。
- C0をREADY化してWorker-2へ`none`／`web`でDispatchし、C0と親をIN_PROGRESSとした。C1／C2はC0受入後までTODOのまま保持する。
- 親Ticketは直接Dispatchせず、C0〜C2の受入後に親のACとB-03表示Gateを確認する。

## C0 Integration Follow-up（2026-09-16）

- C0のWorker-2 attempt-01はWebのProject一覧、Dashboard／Task Board、Task Detailと安全なParse／Scope確認を実装し、対象Typecheck／Lint／Test／Buildを成功させた。一方、現行Control Planeに`/api/projects`、`/api/projects/:projectId/dashboard`、`/api/projects/:projectId/tasks/:taskId`がなく、Live API受入は未完了である。
- [AWOP-09-03-C0-I1](./AWOP-09-03-C0-I1-project-dashboard-read-projection.md)をControl Plane所有の最小Integration Follow-upとして追加した。I1はC0のWeb差分を変更せず、C0の完了前提となるRead-only API Projectionを実装する。
- I1受入までC0と親の完了判定を進めず、C1／C2もC0受入後までTODOのまま保持する。I1の専用DB Integrationが未実行またはskipの場合は成功Evidenceに繰り上げない。

## I1 再試行記録（2026-09-16）

- attempt-01の`partial` Reportを回収した。Project一覧／Dashboard／Task DetailのRead-only API、Session／Project Scope、Fail-closed serializer、専用Unitは成果として確認したが、専用`awop_test` Integrationが1件skipで、TaskGroup表示名およびoperation／cancel-cleanupのRead境界にも未確認事項が残った。
- I1は`IN_PROGRESS`を維持し、`none`／`control-plane`で同一Ticketを再Dispatchする。Integration skipや既存差分によるWrite Scope外の全体TypeScript／Lint失敗は、`BLOCKED`や`DONE`の根拠にしない。
- attempt-02も`partial`で回収した。Coordinator側の専用`awop_test` Integrationは1 passed／0 failed／0 skippedまで補完できたが、TaskGroup表示名およびoperation／cancel-cleanupの既存Read境界は未提供のため、I1と親は`DONE`にしない。
- 不足するoperation／cancel-cleanupの上流依存を解放するため、`AWOP-04-06-D0`を`none`／`control-plane`でWorker-2へDispatchした。I1の同一内容retryやC1／C2の先行Dispatchは、必要なRead境界が揃うまで行わない。
