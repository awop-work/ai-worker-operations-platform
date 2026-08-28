# AWOP-08-05-C0: Impact Map関連付けContract

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.1から13.3、13.10、13.12
- 対応AC：AC-09、AC-15
- 親チケット：AWOP-08-05
- 依存：AWOP-08-04

## 目的

機能、画面、フォーム要素、API契約、DB上の意味をCode Graphへ関連付けるImpact Map Node／Edge Contractを定義する。

## 対象

- [ ] Impact Map Node種別とCode Graph Edge種別を定義する
- [ ] implements、consumes等の関連付け変更案を定義する
- [ ] 既存Node参照とPROPOSED Node提案を区別する
- [ ] 機械判定できない関係を未確認として表現する

## 受け入れ条件

- [ ] Generic AnalyzerがFeature名やUse Caseを自動確定しない
- [ ] PROPOSEDと確定済みNodeを区別できる
- [ ] SupervisorがNode IDやVersionを直接変更できないContractになる

## 検証

- [ ] 関連付けSchema Unit Test
