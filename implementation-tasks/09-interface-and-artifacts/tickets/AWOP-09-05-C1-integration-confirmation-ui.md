# AWOP-09-05-C1: Integration Confirmation画面

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.3、16
- 対応AC：AC-14
- 親チケット：AWOP-09-05
- 依存：AWOP-09-05-C0、AWOP-04-11

## 目的

自動確認不能なRemote統合について、候補と必要Evidenceを表示してIntegration Confirmationを独立操作として実装する。

## 対象

- [ ] Confirmation候補と必要Evidenceを表示する
- [ ] Evidence参照を選択して確認する
- [ ] stale Snapshot／Remote Commit操作を拒否する

## 受け入れ条件

- [ ] EvidenceなしでRemote統合済みにできない
- [ ] Map Change Approvalと同じ操作へ統合しない
- [ ] 最新対象を確認して送信する

## 検証

- [ ] Integration Confirmation UI Test
