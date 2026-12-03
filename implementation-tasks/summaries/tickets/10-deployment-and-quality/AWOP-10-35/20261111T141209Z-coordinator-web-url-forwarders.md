# Web APIのURL変換中継削除

- Human Gate、Request承認、Dashboard、MapのAPIで、URLパラメータをエンコードするだけの中継関数を削除し、既存の変換を直接呼び出すようにした。
- 関連テスト98件、Web型検査、対象Lint、差分チェックが成功した。ブラウザでの最終確認は未実施。
