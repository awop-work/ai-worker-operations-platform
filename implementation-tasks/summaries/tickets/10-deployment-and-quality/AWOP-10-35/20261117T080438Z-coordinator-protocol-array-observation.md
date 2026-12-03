# Protocol配列検証の追加確認

- Worker: coordinator、slot-3（読み取りレビュー）
- Outcome: existing behavior reproduced; no change applied
- Execution Repository: protocol
- Updated At: 2026-11-17T08:04:38Z

## 確認結果

- 独立レビューがCLI Task通知の配列検証に、直接渡された疎なJavaScript配列を受け入れるケースを報告した。Coordinatorは現行parserを合成入力で呼び、長さ2で2番目の要素がない配列と追加キー `01` が受け入れられることを再現した。
- 同じ入力をJSONへ変換してからparserに渡すと、欠けた要素が `null` になり拒否された。これは通常のJSON入力で同じケースを通過できるという証拠ではない。
- 対象の配列形状チェックと `map` は、変更前のProtocol HEAD `b552ec4bff78573ee9376e7b67ea06720378d3e0` にも存在する。今回のnative Error整理では失敗時のエラー生成を変更しているが、この検査条件自体は変更していない。

## 扱い

- 既存の直接JavaScript入力に関する挙動であり、今回の変更が導入した回帰ではない。現行の受理入力を変えるため、挙動を維持するリファクタリングとしては変更していない。全Consumerや他の入力経路に影響がないと確認したわけではない。
