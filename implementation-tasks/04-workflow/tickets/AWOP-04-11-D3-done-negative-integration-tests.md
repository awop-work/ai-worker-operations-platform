# AWOP-04-11-D3: DONE否定・統合試験

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.9
- 対応AC：AC-02、AC-14
- 親チケット：AWOP-04-11
- 依存：AWOP-04-11-D0、AWOP-04-11-D1、AWOP-04-11-D2

## 目的

DONE条件を一件ずつ欠落させ、Squash、Cherry-pick、Revert、Offline、Evidence偽装を含む否定経路を検証する。

## 対象

- [ ] 各DONE条件欠落を試験する
- [ ] Squash／Cherry-pick／Revertを試験する
- [ ] OfflineとEvidence偽装を試験する
- [ ] 強制DONE経路がないことを確認する

## 受け入れ条件

- [ ] 条件一件欠落でもREVIEW／WAITINGに留まる
- [ ] EvidenceなしDONEと強制DONEを拒否する
- [ ] stale Snapshot／Remote不一致をDONEにしない

## 検証

- [ ] Workflow契約結合・否定Test
