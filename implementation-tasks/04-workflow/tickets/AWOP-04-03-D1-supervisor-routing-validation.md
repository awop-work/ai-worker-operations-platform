# AWOP-04-03-D1: Supervisor実行先とServer検証

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.3、7.8、`requirements/13-decisions.md` A-20
- 対応AC：AC-16、AC-19
- 親チケット：AWOP-04-03
- 依存：AWOP-04-03-D0

## 目的

Claim前後でSupervisor実行先を切り替え、ProposalのProject Scope、Contract範囲、現在VersionをServerで検査する。

## 対象

- [ ] Claim前はRequester Runnerを選択する
- [ ] Claim後はTask Assignee Runnerを選択する
- [ ] Project Scope、Contract範囲、現在Versionを検査する
- [ ] 不完全、古い、範囲外Proposalへ理由付き拒否を返す

## 受け入れ条件

- [ ] Claim前後で指定どおり実行先が切り替わる
- [ ] Project越境、Contract外、stale Proposalを拒否する
- [ ] Runner選択不一致を状態変更前に検出する

## 検証

- [ ] 実行先切替Integration Test
- [ ] stale／範囲外Proposal否定Test
