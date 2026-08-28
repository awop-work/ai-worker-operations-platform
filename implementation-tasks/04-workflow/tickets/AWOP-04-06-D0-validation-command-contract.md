# AWOP-04-06-D0: Validation Command Contract

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.6
- 対応AC：AC-02、AC-13
- 親チケット：AWOP-04-06
- 依存：AWOP-04-05

## 目的

Contractで要求されたValidationと検証対象SnapshotをVerifier Commandへ固定する。

## 対象

- [ ] 必須ValidationをCommandへ固定する
- [ ] Repository、基準Commit、Execution、内容識別子、Contract Versionを記録する
- [ ] Validation種別と実行対象を構造化する

## 受け入れ条件

- [ ] 対象内容とContract Versionを追跡できる
- [ ] Contractにない対象へVerifierを広げない
- [ ] 汎用CI基盤を新設しない

## 検証

- [ ] Command Schema Unit Test
