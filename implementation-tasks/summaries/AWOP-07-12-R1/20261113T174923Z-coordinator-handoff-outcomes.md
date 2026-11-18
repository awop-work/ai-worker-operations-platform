# Remote Cancel Handoffの拒否結果を整理

- Task: AWOP-07-12-R1
- Worker: coordinator
- Outcome: 修正・局所検証済み。実DBの競合・再送確認は横断検証時に実施する。
- Execution Repository: control-plane

## 変更

Remote Cancel Handoffの入力・対象・順序・Payload検証で使っていた独自Errorを廃止し、成功または拒否の結果を明示した。永続化側では既存の拒否分類に変換し、Operation ID、Project、Task、Binding、世代と再送の安全条件を維持した。

使われなくなったHandoffの拒否コードと変換分岐も削除した。

## 検証

- 正常値が成功することを確認したうえで、不正値、対象不一致、例外を投げるプロパティなど250件以上について、変更前後の結果と参照順を比較した。
- Remote Cancelの関連テスト69件と、分類確認を追加した対象テスト13件が成功した。
- 未使用コード削除後の対象テストと変更前後の比較15件も成功した。
- 関連型検査、ESLint、差分検査が成功し、反映先は検証した内容と一致した。
