# AWOP-04-08-D1: Validation・Evaluator・Verified Impact結合

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.6〜7.7、7.9
- 対応AC：AC-13、AC-14
- 親チケット：AWOP-04-08
- 依存：AWOP-04-08-D0、AWOP-04-06、AWOP-04-07、領域08のVerified Impact契約

## 目的

VerifierとEvaluatorの結果、Verified Impactを同一Snapshotへ固定し、全対象が一致した場合だけ有効化する。

## 対象

- [ ] Validation結果をSnapshotへ関連付ける
- [ ] Evaluator結果を同一Snapshotへ関連付ける
- [ ] Verified Impact Versionを固定する
- [ ] 双方の合格対象一致を検証する

## 受け入れ条件

- [ ] VerifierとEvaluatorが同じ対象へ合格した場合だけ有効になる
- [ ] SnapshotからValidationとVerified Impactを追跡できる
- [ ] 異なるExecution／Contract結果を混ぜない

## 検証

- [ ] DB／Workflow Integration Test
