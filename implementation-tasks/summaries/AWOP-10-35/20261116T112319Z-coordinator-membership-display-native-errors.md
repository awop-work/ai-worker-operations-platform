# Membership・Task Group表示のエラー整理

- MembershipとTask Group表示のエラー生成関数を削除し、既存の失敗処理で組み込みの `Error` を送出するようにした。管理者保護、Project境界、表示元の識別とVersion検査は維持した。
- 関連Unit Test 18件と隔離した専用DBの結合テスト7件が成功した。Membershipのエラー属性・発行元識別、ソースと対象テストの型検査、対象Lint、差分の空白検査も成功した。
- 2件の独立レビューでは具体的な退行は見つからなかった。削除した生成関数の利用箇所と実行検証はCoordinatorが確認した。
