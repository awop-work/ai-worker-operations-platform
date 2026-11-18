# Contract Draft・Human Gate のエラー整理

- Contract DraftとHuman Gate Decisionのエラー生成関数を削除し、組み込みの `Error` を失敗処理で送出するようにした。認可、古い結果やVersionの拒否、同時判断とトランザクションの境界は維持した。
- 関連Unit Test 43件と隔離した専用DBの結合テスト10件が成功した。エラー属性と発行元識別、ソースと対象テストの型検査、対象Lint、差分の空白検査も成功した。
- 2件の独立レビューでは具体的な退行は見つからなかった。削除した生成関数の利用箇所と実行検証はCoordinatorが確認した。
