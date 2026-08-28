# AWOP-08-07-C0: Remote統合後の増分範囲とAnalyzer

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.4、13.5、13.12
- 対応AC：AC-09、AC-12、AC-14
- 親チケット：AWOP-08-07
- 依存：AWOP-08-06、IP-04のIntegration EvidenceとGit内容照合

## 目的

Remote基準Branch統合後のGit差分から、変更Fileと確認済みEdgeで接続する周辺Nodeだけを選びGeneric Analyzerを増分実行する。

## 対象

- [ ] Integration Evidenceと確認時Remote Commitを入力にする
- [ ] 基準CommitからRemote CommitまでのGit差分を取得する
- [ ] 変更Fileと確認済み周辺Nodeを選択する
- [ ] Generic Analyzerを増分実行する

## 受け入れ条件

- [ ] Remote統合確認前に解析適用へ進めない
- [ ] 通常再解析範囲を変更Fileと確認済み周辺Nodeへ限定する
- [ ] Map全体の通常再生成を行わない

## 検証

- [ ] 対象範囲選択Unit Test
- [ ] local Git fixture Integration Test
