# AWOP-04-06-D2: Verifier結合・否定試験

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.6
- 対応AC：AC-02、AC-13
- 親チケット：AWOP-04-06
- 依存：AWOP-04-06-D0、AWOP-04-06-D1

## 目的

Mock RunnerからValidation結果を受け取り、対象不一致、欠損、重複を安全に拒否して後続Snapshotへ渡す。

## 対象

- [ ] Mock RunnerとのIntegration Test
- [ ] 必須未実行、結果欠損、重複、対象不一致を拒否する
- [ ] 構造化Validation結果を後続Snapshotへ渡す

## 受け入れ条件

- [ ] stale／対象不一致Resultを現在Executionへ適用しない
- [ ] 重複ResultでValidation件数を増やさない
- [ ] 合格結果から検証対象を一意に追跡できる

## 検証

- [ ] Integration／否定Test
