# AWOP-08-06-C0: Task Impact Schemaと段階

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.4、13.10、13.11
- 対応AC：AC-02、AC-12、AC-15
- 親チケット：AWOP-08-06
- 依存：AWOP-08-05

## 目的

Task Impactを既存Node ID参照とREAD／WRITE、操作、変更前後前提で表し、PLANNED・VERIFIED・BASELINEの段階を定義する。

## 対象

- [ ] Task、Node ID、READ/WRITE、操作、前提を定義する
- [ ] PLANNED ImpactをVersion固定する
- [ ] VERIFIED／BASELINE段階を定義する
- [ ] Evidence／Validation参照を持つ

## 受け入れ条件

- [ ] PathやSymbolをArtifactへ重複保存しない
- [ ] PLANNED／VERIFIEDを即Baselineへ反映しない
- [ ] 未統合ImpactをConflict Engineで読める

## 検証

- [ ] 段階遷移Unit Test
