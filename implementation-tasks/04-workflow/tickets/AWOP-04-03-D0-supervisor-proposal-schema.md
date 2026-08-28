# AWOP-04-03-D0: Supervisor typed proposal Schema

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.3、7.8、`requirements/13-decisions.md` A-20
- 対応AC：AC-16、AC-19
- 親チケット：AWOP-04-03
- 依存：AWOP-03-02、AWOP-03-04、AWOP-04-01

## 目的

Supervisorの出力を直接状態変更ではなく、Request・Task・Contract Version・Evidenceへ固定したtyped proposalとして定義する。

## 対象

- [ ] Clarifying、Contract Draft、Explore要否、Task Plan Proposalを定義する
- [ ] Evidence統合、再計画、Conflict Review要求Proposalを定義する
- [ ] Request、Task、Contract Version、Evidence参照を必須化する

## 受け入れ条件

- [ ] Supervisor出力だけでTask状態やTaskを変更できない
- [ ] 必須IdentityのないProposalを受け付けない
- [ ] Proposal種別ごとのPayloadをSchema検証できる

## 検証

- [ ] Schema Unit Test
- [ ] Mock Adapter契約Test
