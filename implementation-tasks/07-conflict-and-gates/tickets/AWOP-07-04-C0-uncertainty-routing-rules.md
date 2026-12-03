# AWOP-07-04-C0: 不明点Routing規則

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.2、10.7
- 対応AC：AC-15、AC-16
- 親チケット：AWOP-07-04
- 依存：AWOP-07-03、IP-04のSupervisorとExplore契約

## Write Scope

- `src/control-server/conflict/uncertainty-routing.ts`（新規。不明点種別とRouting結果の副作用なし判定だけ）
- `tests/unit/awop-07-04-uncertainty-routing.test.ts`（6種類のRouting結果と安全側の否定条件を1ファイルで検証する最小Unit Testだけ）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-04-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のConflict Input／Snapshot／Decision、Supervisor Adapter、Explore実行、Human Gate lifecycle、Task作成・永続化、API／UI、Prisma Schema／Migration、既存Test、`package.json`、共有tsconfig、Ticket statusは変更しない。契約接続やIntegration Fixtureが必要になった場合はC1へ広げずCoordinatorへ返す。

## 目的

競合判定に残る不明点をClarifying、Explore、Conflict Review、Human Gate候補、未登録Repository Blockerへ決定的に振り分ける。

## 対象

- [x] Goal／変更後状態／既存Task関係をClarifyingへ戻す
- [x] File／Symbol／API／Data未確認をExploreへ送る
- [x] Task間の意味関係をConflict Reviewへ送る
- [x] 採用仕様／Project優先順位をHuman Gate候補へ送る
- [x] 未登録Repository依存をBlockerへ送る
- [x] coverage率だけではExploreを作らない

## 受け入れ条件

- [x] 技術範囲未確定でImplementation Taskを作らない
- [x] 未登録Repositoryを自動探索しない
- [x] 人が決める仕様をAIだけで解消しない

## 検証

- [x] 不明点種別ごとのRouting Unit Test

## Acceptance Evidence

- `src/control-server/conflict/uncertainty-routing.ts`：6種類の不明点を決定的にRoutingし、未解決の実装を許可しない純粋関数を実装。
- `tests/unit/awop-07-04-uncertainty-routing.test.ts`：6/6 passed。coverage単独を`EXPLORE`へ送らず、未知入力を拒否することを確認。
- 対象ESLint、`typecheck:control-plane-tests`、Control Plane Test build、`git diff --check`：passed。

## Coordinator受入記録（2026-09-15）

attempt-01のReport、Summary、実差分を突合し、指定したConflict routing Moduleと専用Unit Testだけが変更対象であることを確認した。Supervisor／Explore実行、永続化、Human Gate lifecycleはC0の対象外として保持したため、AWOP-07-04-C0を受入可能とする。Integration Fixtureと契約接続はC1へ委譲する。
