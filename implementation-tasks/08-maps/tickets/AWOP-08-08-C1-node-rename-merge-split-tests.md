# AWOP-08-08-C1: Node rename・merge・split同一性試験

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.10、13.11
- 対応AC：AC-09、AC-12
- 親チケット：AWOP-08-08
- 依存：AWOP-08-08-C0

## 目的

rename、delete、merge、split候補をChange Setとして扱い、同一性を確定できない場合は自動適用しない。

## 対象

- [ ] 表示名、Path、Symbol変更時の継続判定入力を実装する
- [ ] rename／delete／merge／split候補を生成する
- [ ] 循環merge、retired再利用を拒否する

## 受け入れ条件

- [ ] MERGED Nodeは有効な統合先を持つ
- [ ] 同一性不明／splitを自動確定しない
- [ ] AIだけでNode同一性を確定しない

## 検証

- [ ] rename／merge／split否定Test
