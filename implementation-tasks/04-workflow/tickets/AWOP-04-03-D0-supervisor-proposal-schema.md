# AWOP-04-03-D0: Supervisor typed proposal Schema

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.3、7.8、`requirements/13-decisions.md` A-20
- 対応AC：AC-16、AC-19
- 親チケット：AWOP-04-03
- 依存：AWOP-03-02、AWOP-03-04、AWOP-04-01

## 目的

Supervisorの出力を直接状態変更ではなく、Request・Task・Contract Version・Evidenceへ固定したtyped proposalとして定義する。

## Write Scope

- `src/control-server/request/supervisor/requester-runner-supervisor-contract.ts`
- `src/control-server/request/supervisor/supervisor-proposal-contract.ts`（新規の場合）
- `tests/unit/awop-04-03-d0-supervisor-proposal-schema.test.ts`
- `tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts`

既存のRequester／Runner送受信境界を再実装せず、D0のtyped proposal Schemaとその契約検証だけを変更する。Runner process、Protocol Repository、Prisma／Migration、Task状態機械、D1／D2の実行先検査・Run Controller統合、Ticket状態、親Ticket、`EXECUTION_ORDER.md`、領域READMEは変更しない。追加Pathが必要な場合は実装を広げず、Coordinatorへ返す。

## 対象

- [x] Clarifying、Contract Draft、Explore要否、Task Plan Proposalを定義する
- [x] Evidence統合、再計画、Conflict Review要求Proposalを定義する
- [x] Request、Task、Contract Version、Evidence参照を必須化する

## 受け入れ条件

- [x] Supervisor出力だけでTask状態やTaskを変更できない
- [x] 必須IdentityのないProposalを受け付けない
- [x] Proposal種別ごとのPayloadをSchema検証できる

## 検証

- [x] Schema Unit Test
- [x] Mock Adapter契約Test
