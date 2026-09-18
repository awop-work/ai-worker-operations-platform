# AWOP-09-03-C0: Project一覧・Task Board・Detail表示

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2
- 対応AC：AC-03、AC-04、AC-07、AC-08、AC-14、AC-18
- 親チケット：AWOP-09-03
- 依存：AWOP-09-01、AWOP-03〜AWOP-08のRead Model
- 所有Repository：`awop-web`

## Write Scope

- `src/app/projects/page.tsx`（参加Project一覧のPageだけ）
- `src/app/projects/[projectId]/page.tsx`（Project DashboardとTask BoardのPageだけ）
- `src/app/projects/[projectId]/tasks/[taskId]/page.tsx`（Task DetailのPageだけ）
- `src/app/project-dashboard/`（上記3画面で共有するRead Model表示、変換、API adapter、CSS Moduleの新規Fileだけ）
- `tests/project-dashboard/`（Project一覧、Task Board、Task Detailの表示保証に必要な最小Component／logic Testだけ）

既存の`src/app/projects/[projectId]/requests/**`、既存のRequest／Contract／Approval画面、`src/browser/**`、Control PlaneのAPI／Domain／Read Model、Protocol、DB／Schema／Migration、認証・認可、`package.json`、共有設定、既存Test、Ticket status、README、EXECUTION_ORDER、mainは変更しない。既存のRead Model／API Contractを読むだけとし、UIへWorkflow規則、Project Scope、Role判定、状態遷移を複製しない。上記以外のPathや新しいEndpointが必要になった場合は実装を広げず、partial Reportで返す。

## 目的

Project一覧、Task Board、Task Detailを既存Read Modelから表示し、画面内でWorkflow規則を再実装しない。

## 対象

- [ ] Project一覧を実装する
- [ ] Task Board／Task Detailを実装する
- [ ] 表示状態、内部工程、Task Group、依存、Queue順、競合を表示する

## 受け入れ条件

- [ ] 他ProjectのTaskを表示しない
- [ ] Read Modelの状態を画面側で再計算しない
- [ ] Taskの主要な進行情報を一画面から追跡できる

## 検証

- [ ] Task状態別Component Test

## Coordinator開始ゲート（2026-09-16）

- `AWOP-09-01`、`AWOP-03-06`〜`AWOP-03-08`、`AWOP-04-01`〜`AWOP-04-03`、`AWOP-04-05`、`AWOP-05-09`、`AWOP-07-08`、`AWOP-08-05`、`AWOP-08-06`のRead Model／Contract依存はDONEとして受入済みである。AWOP-04-04／04-06／04-07の未完了実装は本C0の表示用Read Model依存ではない。
- B-03 Revision 1は承認済みで、C0は失敗表示の既存安全な値を表示するだけとし、Cancel後処理のDomain判定や操作を実装しない。
- AWOP-06-06はQueue／Claim／Lease／ExecutionのControl Plane範囲でIN_PROGRESSだが、本C0は`awop-web`の新規Dashboard経路だけを変更するためScope競合はない。既存AWOP-09-04のRequest／Contract画面差分もWrite Scopeから除外する。
- DB、外部接続、Control Plane変更は不要。`none`／`web`でDispatchし、Task状態別の最小Component／logic Test、対象Lint、Typecheck、`git diff --check`をTicket固有Validationとする。

## Coordinator Dispatch記録（2026-09-16）

- 依存、B-03、Read Model、Webの非重複Write Scopeを確認し、`_ready`でREADY化した。
- `none`／`web`でWorker-2のattempt-01へDispatchし、C0はIN_PROGRESS。既存AWOP-09-04のRequest／Contract画面差分は変更対象外とする。

## Coordinator受入継続記録（2026-09-16）

- attempt-01の`partial` Reportで、Webの表示差分と対象Validationは有効な成果として回収した。既存Control PlaneにDashboard Read Endpointがないため、AC-03／AC-04／AC-07／AC-08／AC-14／AC-18のLive API確認は未完了である。
- 不足するControl Plane境界は追補Ticket [AWOP-09-03-C0-I1](./AWOP-09-03-C0-I1-project-dashboard-read-projection.md)へ分離した。C0のWrite ScopeへAPI／Domain／Read Modelを追加せず、I1受入後に同じWeb差分のadapter契約、Project Scope、Task状態別表示を再確認する。
- C0は`IN_PROGRESS`を維持し、I1の存在だけでDONEへ変更しない。I1完了後の再試行では、既存Web差分の実Repository Scope、Component／logic Test、対象Lint／Typecheck／Build／差分検査を確認する。

## Coordinator継続ゲート（2026-09-16）

- I1の専用DB Integrationは非Skipで確認済みだが、I1はTaskGroup表示名とoperation／cancel-cleanupの既存Read境界不足により未受入である。したがってC0のLive API再確認と受入は、I1の不足境界が正式に提供された後へ保留する。
- Web C0の部分成果は保持し、Dashboard差分を再実装するretryや、I1未受入のままのC1／C2 Dispatchは行わない。

## Coordinator親PR記録（2026-09-17）

- 親チケット単位のPRへ整理するため、C0の8ファイルは09-03親の[Web PR #7](https://github.com/awop-work/awop-web/pull/7)へ移した。旧C0単独PR #6は重複整理としてClose済みである。
- PR #7は受入の代替ではない。TaskGroup表示名およびoperation／cancel-cleanup Read境界が未提供のため、C0は`IN_PROGRESS`／`partial`を維持する。
