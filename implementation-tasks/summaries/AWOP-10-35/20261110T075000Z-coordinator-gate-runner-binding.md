# Human GateとRunner紐付けの重複入口を整理

- Human Gate判断保存の未使用`create`と、Repository／Runner紐付けの未使用`create`／`allow`を削除し、利用中の`decide`／`authorize`を唯一の入口とした。認可、Project境界、バージョン競合、Transactionの処理は変更していない。
- 認可拒否、競合、ロールバックを含む対象Unit 14件、全ソース・全テストソースの型検査、対象ESLint、差分チェックが成功。実DBの認可・競合確認は最終段階に残る。
- 変更後Source SHA-256：Human Gate `31fcb697d01f165938b922edac71ad9ca29c6b63398b4c68b2548e003478b04f`、Runner紐付け `e5a104a59f0cf7ba85f83fb81ecce554a500e38b494eef27a22464bfe3e587dc`。
