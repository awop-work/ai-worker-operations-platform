# AWOP-08-08-C0: Node identityと状態lifecycle

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.10、13.11
- 対応AC：AC-09、AC-12
- 親チケット：AWOP-08-08
- 依存：AWOP-08-04、AWOP-08-07

## 目的

変更されないNode IDと識別Key、PROPOSED／ACTIVE／RETIRED／MERGED状態を定義し過去参照を保持する。

## 対象

- [ ] Node IDと識別Keyを定義する
- [ ] PROPOSED→ACTIVE、RETIRED、MERGEDを実装する
- [ ] MERGED先とTask多対多関係を保持する

## 受け入れ条件

- [ ] Path／表示名変更だけで新IDを作らない
- [ ] Remote統合前に新NodeをACTIVEにしない
- [ ] RETIRED／MERGED履歴を保持する

## 検証

- [ ] 状態遷移／参照DB Test
