# AWOP-07-04-C1: 不明点Routing契約とfixture

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.2、10.7
- 対応AC：AC-15、AC-16
- 親チケット：AWOP-07-04
- 依存：AWOP-07-04-C0、IP-04のSupervisorとExplore契約

## Write Scope

- `src/control-server/conflict/uncertainty-routing.ts`（C0のRouting結果を契約接続へ渡す最小変更だけ）
- `src/control-server/conflict/uncertainty-routing-contract.ts`（新規。Routing理由、不足Evidence、Supervisor Proposal境界の契約だけ）
- `tests/unit/awop-07-04-routing-contract.test.ts`（Routing理由と不足Evidenceの最小Unit Testだけ）
- `tests/integration/awop-07-04-supervisor-proposal-routing.test.ts`（複合不明点からSupervisor Proposal境界までの最小Integration Testだけ）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-04-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Supervisor Adapter内部、Explore実行、Human Gate lifecycle、Task作成・永続化、既存Conflict Input／Snapshot／Decision、Prisma Schema／Migration、画面／Route、既存Testの無関係な拡張、`package.json`、共有tsconfig、Ticket statusは変更しない。C0のRouting規則を再実装せず、追加の全体回帰Testや未承認のProposal項目が必要になった場合は実装を広げずCoordinatorへ返す。

## 目的

振り分け理由と不足Evidenceを構造化し、Supervisor Proposalとの契約を複合不明点fixtureで検証する。

## 対象

- [x] Routing理由と不足Evidence Schemaを定義する
- [x] Supervisor Proposalとの契約を接続する
- [x] 未登録Repository、coverage不足だけ、複数種類の不明点をfixture化する

## 受け入れ条件

- [x] Clarifying／Explore後に残る意味関係だけをConflict Reviewへ渡す
- [x] coverage不足だけの入力を自動Exploreへ送らない
- [x] 複合不明点でも各理由を追跡できる

## 検証

- [x] Supervisor Proposal Integration Test
- [x] Routing否定fixture

## Coordinator受入記録（2026-09-15）

Worker-2のattempt-01 Report、回収Summary、Control Planeの実差分を突合した。変更は本TicketのWrite ScopeにあるRouting契約とUnit／Integration Testだけで、C0の `routeUncertainty` を再実装していない。要件10.2／10.7に従い、`TASK_RELATION`だけを残す場合はConflict Reviewへ渡し、`COVERAGE_ONLY`は`NO_ACTION`、`UNREGISTERED_REPOSITORY`は実装を開始しない保留として扱う。複合不明点とRouting否定fixtureで各理由を保持することも確認した。

Evidence：Unit 4件、Supervisor Proposal Integration 2件、web／control-plane-tests typecheck、compiled test build、対象ESLint、`git diff --check`がすべて成功。Integration Testは既存の共有tsconfigが直下のIntegration Testをcompiled対象に含めないため、Worker Report記載のJiti実行で確認し、共有tsconfigは変更していない。不要な全体回帰Testは追加されていない。
