# Supervisor実行先選択の判定整理

- Supervisorの実行先選択で、入力・Claim・所属の拒否を独自Errorの生成と捕捉で運ぶ処理から、理由Codeを持つ判定結果へ変更した。Claim前後のRunner選択、Project／Assignee／Bindingの検証、拒否順序は維持した。
- Project不一致、Claim状態矛盾、本人不一致とBinding不一致が重なる場合の優先順位を追加確認した。対象型検査・Lint、17件のテスト、変更前後6,489ケースの比較、差分チェックが成功した。
- AWOP-04-03-D1と関連要件に照らした独立レビューで、対象の通常入力に関する回帰や削除対象Errorの外部利用は確認されなかった。実DB Integrationは今回実行していない。
