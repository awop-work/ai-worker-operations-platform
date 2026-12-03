# AWOP-07-05-C0: FIFO WAITING規則

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.2、10.4、10.7、12.3
- 対応AC：AC-04、AC-15
- 親チケット：AWOP-07-05
- 依存：AWOP-07-03、AWOP-06-05

## Write Scope

- `src/control-server/task-assignment/queue/queue-ordering.ts`（FIFO WAITING predicateと順番根拠の最小変更だけ）
- `src/control-server/task-assignment/queue/queue-contract.ts`（FIFO waiting projection fieldsの最小変更だけ）
- `tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts`
- `tests/integration/awop-07-05-c0-fifo-waiting-rules.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-05-C0/`（Host回収が生成するSummaryだけ）

`queue-repository.ts`、`queue-admission.ts`、`queue-scheduler.ts`（PR #17領域）、Conflict Engine／Decision persistence、Task state、Schema／Migration、API／UI、package／tsconfig、他Ticket・README・EXECUTION_ORDER・status・mainは変更しない。追加Scopeが必要なら実装を広げずCoordinatorへ返す。

## 目的

順番に実行すれば両立するTaskだけをQueue投入日時に基づくWAITING_FOR_TURNへ分類する。

## 対象

- [x] WAITING_FOR_TURNとQueue順を定義する
- [x] 両立可能WRITEと仕様競合を区別する
- [x] 先行Task保留時の順番譲渡を扱う
- [x] Queue日時維持／末尾再投入規則を定義する

## 受け入れ条件

- [x] 両立しない仕様競合をFIFO待ちだけで解除しない
- [x] 通常FIFO待ちにHuman Gateを作らない
- [x] Queue順の根拠を追跡できる

## 検証

- [x] FIFO分類Unit Test

## Coordinator受入Evidence

- 対象差分：`awop-control-plane/src/control-server/task-assignment/queue/queue-contract.ts`、`awop-control-plane/src/control-server/task-assignment/queue/queue-ordering.ts`、対応するUnit／Integration Test。
- Worker Report／Summary：`implementation-tasks/runtime/reports/AWOP-07-05-C0/attempt-01.json`、`implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-05-C0/20260913T024817Z-worker-2-attempt-01.md`
- 検証：Ticket Unit 5/5、Integration 2/2、既存AWOP-06-05 queue regression 10/10、Scoped ESLint、`git diff --check` が成功。Queue timestamp／sequence／task IDの順序根拠、全predecessor frontier、仕様競合のFIFO誤解除防止を差分・テストで確認した。
- 補足：`tsc -p tsconfig.control-plane-tests.json --noEmit`は既存Prisma生成型の不整合（変更外）で失敗。変更ファイル由来の型エラーはなく、Runtime RepositoryのPR CIで全体型検査を再確認する。
