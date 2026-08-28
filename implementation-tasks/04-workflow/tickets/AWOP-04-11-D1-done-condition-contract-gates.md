# AWOP-04-11-D1: DONE条件ANDと外部契約Gate

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.9
- 対応AC：AC-02、AC-14
- 親チケット：AWOP-04-11
- 依存：AWOP-04-11-D0、領域07 Gate契約、領域08 Baseline更新契約

## 目的

Verifier、Evaluator、Finalizer、未解決Gateなし、Baseline更新完了を明示的なAND条件としてDONE判定へ接続する。

## 対象

- [ ] 有効Verifier／Evaluator合格を検査する
- [ ] 必要Finalizer操作完了を検査する
- [ ] 未解決Gateなしを検査する
- [ ] Baseline Map更新完了を検査する

## 受け入れ条件

- [ ] 全条件が揃った場合だけDONEへ進む
- [ ] Map更新／Gate解決未完了ならDONEにしない
- [ ] 汎用Approval Pipelineを作らない

## 検証

- [ ] DONE predicate Unit Test
