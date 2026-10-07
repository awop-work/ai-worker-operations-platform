# AWOP-09-19-C19-R10-R: Runnerコミット固定コードグラフ解析

- 状態：DONE
- 優先度：P1
- 見積もり：1.5人日
- 対応要件：requirements/08-maps.md §13
- 対応AC：該当なし
- 依存：固定済みR10親契約

## 目的

R10親の該当所有Repositoryの成果を実装・局所検証する。

## Write Scope

awop-runner/src/initial-analysis/、src/analysis/、package.json、tests/の対象範囲

## 受け入れ条件

- [x] [親Ticket](./AWOP-09-19-C19-R10-initial-code-graph.md)の固定契約と該当ACを満たす。
- [x] 旧Draft、Scope/Binding fence、秘密情報保護を保持し、該当Testと型検査を通す。

## 検証

親Ticketの該当unit/transport/DB検証。実データ操作、配布、外部接続、Commit/Push/PRはCoordinator工程。
