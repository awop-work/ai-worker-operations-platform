# AWOP-04-05-D1: Implementation Resultと停止Proposal

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.5、7.8、`requirements/03-request-contract.md` 6.4
- 対応AC：AC-02、AC-06
- 親チケット：AWOP-04-05
- 依存：AWOP-04-05-D0

## 目的

Worker Resultへ変更識別情報、Validation、未確認事項を構造化し、範囲追加や子Worker要求を直接実行せずProposalとして返す。

## 対象

- [ ] 変更概要、差分識別情報、追加Test、未確認事項をResultへ含める
- [ ] 範囲追加が必要なら変更前に停止Proposalを返す
- [ ] 子Worker要求をTask Proposalとして返す
- [ ] Contract外・不要変更を完了Resultから拒否する

## 受け入れ条件

- [ ] 範囲追加前に停止Proposalを返す
- [ ] Workerが子Workerを直接起動しない
- [ ] Task、Execution、Contract VersionをResultから追跡できる

## 検証

- [ ] Result／Proposal Unit Test
