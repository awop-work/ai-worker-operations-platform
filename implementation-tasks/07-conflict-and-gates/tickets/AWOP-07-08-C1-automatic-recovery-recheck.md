# AWOP-07-08-C1: Blocker自動回復と最新条件再確認

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.1から12.3
- 対応AC：AC-07、AC-11
- 親チケット：AWOP-07-08
- 依存：AWOP-07-08-C0

## Write Scope

- `src/control-server/workflow/blocker-recovery.ts`（新規。C0のBlocker Contractを入力に、Runner再接続・依存完了・承認反映だけを機械的に回復候補とし、最新条件再確認後の新Execution／Queue規則を既存Workflowへ渡す副作用のない境界）
- `tests/integration/awop-07-08-c1-automatic-recovery.test.ts`（機械的解除、Human Gate維持、Queue日時、新Execution識別、承認者不在を確認する最小Integration Testだけ）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-08-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`blocker-contract.ts`、Human Gate Domain／認可、Task／Execution／Queue／Runner永続化、Schema／Migration、Conflict／Task Impact、API／UI、外部CI取得、既存Test、`package.json`、共有tsconfig、Ticket status、README、EXECUTION_ORDER、mainは変更しない。C1は既存Workflowへ渡す回復判断と再確認入力の境界に限定し、Task状態に`BLOCKED`を追加せず、仕様判断・権限拡大・競合解消・範囲追加を自動解除しない。新しいDB／Executionを直接作成せず、永続化接続は後続Workflow統合へ返す。

## 目的

Runner再接続、依存完了、承認反映など機械判定できるBlockerだけを自動回復し、最新条件確認後に新Executionへ進める。

## 対象

- [x] Runner再接続、依存完了、承認反映の回復を接続する
- [x] 仕様、権限拡大、競合、範囲追加はHuman Gateへ残す
- [x] Queue日時と新Execution作成規則を適用する
- [x] 承認者不在時の専用Blockerを作る

## 受け入れ条件

- [x] 機械判定できるBlockerだけを自動解除する
- [x] 仕様判断等を自動解除しない
- [x] 解決後も最新条件を確認して新Executionを作る

## 検証

- [x] 依存完了、Runner再接続、Gate判断Integration Test

## Coordinator開始ゲート（2026-09-15）

- AWOP-07-08-C0、AWOP-07-07、AWOP-07-05は`DONE`で、Blocker／Human Gate／FIFOの固定Contractを利用できる。
- C0の`WAITING`付きBlockerを入力にし、機械的に確認可能なRunner再接続・依存完了・承認反映だけを回復候補として扱う。
- 仕様判断、権限拡大、競合解消、範囲追加、承認者不在はHuman Gateまたは専用Blockerへ残し、最新条件確認後の新ExecutionとQueue規則だけをC1の受入対象とする。

## Coordinator acceptance (2026-09-15)

- completed Reportを確認し、`_collect AWOP-07-08-C1`を実行した。実装差分は`src/control-server/workflow/blocker-recovery.ts`と対象Integration Testの2ファイルに限定され、C0 Contract、永続化、Schema／Migration、API／UI、既存Testは変更していない。
- Coordinator検証：対象Integration Test 4/4 pass、対象ファイルのstrict型検査 pass、対象Lint pass、diff check pass。
- Runner再接続・依存完了・承認反映だけを新Execution候補とし、Task状態`WAITING`、FIFO Queue日時、最新条件の再確認を維持することを確認した。仕様判断等はHuman Gateへ残し、承認者不在はProject Admin向け専用Blockerになる。
- Control Plane全体typecheck／compiled testは既存Scope外`conflict-review-trigger.ts:101`のTS2554で失敗するが、C1対象ファイルのエラーではない。追加の全体回帰Testは実行・追加していない。
