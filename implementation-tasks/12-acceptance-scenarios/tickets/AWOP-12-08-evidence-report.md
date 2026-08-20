# AWOP-12-08: 結果とEvidence Report

- 状態：TODO
- 優先度：P0
- 見積もり：1人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：AC-01〜AC-22、20.1
- 依存：AWOP-12-03〜AWOP-12-07

## 目的

Release Candidateごとの受け入れ結果とEvidence欠落を一つのReportで確認できるようにする。

## 対象

- [ ] AC別結果、実行日時、Build、Evidence Linkを集約する
- [ ] FAIL、ERROR、未実行、Evidence欠落を一覧化する

## 対象外

- 結果の自動補正

## 受け入れ条件

- [ ] 不合格または未実行が一件でもあればGateを合格表示しない
- [ ] Reportから元Test結果を追跡できる

## 検証

- [ ] 集計結果の照合
- [ ] Evidence Link切れ確認

## 実装メモ

各Testが出力したEvidenceへの参照をまとめる。同じArtifactをReport用に複製しない。
