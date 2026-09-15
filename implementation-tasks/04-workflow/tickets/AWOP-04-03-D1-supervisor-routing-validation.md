# AWOP-04-03-D1: Supervisor実行先とServer検証

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.3、7.8、`requirements/13-decisions.md` A-20
- 対応AC：AC-16、AC-19
- 親チケット：AWOP-04-03
- 依存：AWOP-04-03-D0

## Write Scope

- `src/control-server/request/supervisor/requester-runner-supervisor.ts`
- `src/control-server/request/supervisor/supervisor-routing.ts`（新規の場合）
- `src/control-server/request/supervisor/supervisor-proposal-validation.ts`（新規の場合）
- `src/control-server/task-assignment/runner-selection/runner-selection.ts`
- `tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts`
- `tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts`

既存のProposal Schemaを再定義せず、Claim前後の実行先選択とServer側のProject／Contract／Version検証だけを変更する。Runner process、Protocol Repository、Prisma／Migration、Task状態機械、D0／D2の実装、Ticket状態、親Ticket、`EXECUTION_ORDER.md`、領域READMEは変更しない。追加Pathが必要な場合は実装を広げず、Coordinatorへ返す。

## 目的

Claim前後でSupervisor実行先を切り替え、ProposalのProject Scope、Contract範囲、現在VersionをServerで検査する。

## 対象

- [x] Claim前はRequester Runnerを選択する
- [x] Claim後はTask Assignee Runnerを選択する
- [x] Project Scope、Contract範囲、現在Versionを検査する
- [x] 不完全、古い、範囲外Proposalへ理由付き拒否を返す

## 受け入れ条件

- [x] Claim前後で指定どおり実行先が切り替わる
- [x] Project越境、Contract外、stale Proposalを拒否する
- [x] Runner選択不一致を状態変更前に検出する

## 検証

- [x] 実行先切替Integration Test
- [x] stale／範囲外Proposal否定Test
