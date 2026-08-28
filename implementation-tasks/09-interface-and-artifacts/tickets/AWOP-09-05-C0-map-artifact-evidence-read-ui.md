# AWOP-09-05-C0: Map・Artifact・Validation表示

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.3、16
- 対応AC：AC-09、AC-10、AC-12、AC-14
- 親チケット：AWOP-09-05
- 依存：AWOP-04-11、AWOP-08、AWOP-09-08

## 目的

TaskからBaseline Map、Artifact、Validation、Integration Evidenceと作成元を追跡できる表示を提供する。

## 対象

- [ ] 初期解析、Draft、Version、更新状態を表示する
- [ ] Artifact、Evidence、Validationと作成元を表示する
- [ ] Artifact閲覧権限を適用する

## 受け入れ条件

- [ ] Map初期解析の対象、Runner、AI利用を実行前に表示する
- [ ] 権限外Artifactを表示しない
- [ ] 完全Diff／Raw Logを自動表示しない

## 検証

- [ ] Map状態／Artifact権限Component Test
