# AWOP-07-08-C0: Blocker Schemaと回復手順

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.1から12.3
- 対応AC：AC-07、AC-11
- 親チケット：AWOP-07-08
- 依存：AWOP-07-05、AWOP-07-07

## 目的

WAITING理由をBlockerとして、解除者・対象画面・番号付き手順・確認条件・再開工程まで構造化する。

## 対象

- [ ] Blocker種別、Task、作成理由、再開工程を定義する
- [ ] 解除者、対象画面、番号付き手順、選択肢影響を保存する
- [ ] 機械的解除条件とエスカレーション先を定義する

## 受け入れ条件

- [ ] 「確認してください」だけの解除説明を許可しない
- [ ] Blockerごとに解除者、操作、確認条件、再開工程を取得できる
- [ ] WAITINGとは別の利用者向けBLOCKED状態を追加しない

## 検証

- [ ] Blocker Schema Unit Test
