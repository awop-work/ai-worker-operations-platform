# AWOP-08-03-C0: Analyzer resultからChange Set Draft

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.2、13.3、13.12
- 対応AC：AC-09、AC-15
- 親チケット：AWOP-08-03
- 依存：AWOP-08-02

## 目的

Analyzer resultをBaseline Mapへ直接適用せず、Node、Edge、Evidence、未確認事項を持つMap Change Set Draftへ変換する。

## 対象

- [ ] Analyzer resultからMap Change Set Draftへ変換する
- [ ] Node、Edge、Evidence、未確認事項を構造化する
- [ ] 解析できなかった範囲を未確認事項として保持する
- [ ] Project、Repository、Analyzer Version、基準CommitをDraftへ関連付ける

## 対象外

- Baseline Mapへの適用
- ArtifactのSecret検査

## 受け入れ条件

- [ ] AnalyzerがBaseline Mapを直接更新できない
- [ ] 未解析範囲を確定済みNode／Edgeとして扱わない
- [ ] IP-07AがFile Nodeと解析範囲を同じSchemaで参照できる

## 検証

- [ ] result変換のUnit Test
- [ ] Draft Schema Test
