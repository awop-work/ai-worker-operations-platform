# 認可と状態遷移の判定整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 修正・局所検証済み。横断検証は未完了。
- Execution Repository: control-plane

## 変更

確認コードの本人・世代・状態、招待の受諾と保存状態、Project Membershipと権限、Task受領のRunner・実行枠、子Task担当者の条件をそれぞれ順に検査する。失敗時の拒否、失敗分類、照合順と定数時間digest比較を維持した。

## 検証

- 関連型検査、ESLint、差分検査が成功した。
- 関連テスト86件が成功した。拒否・成功・境界値を含む927通りで変更前後の判定と入力の読取順を照合した。
- 実DBの認可・競合・ロールバック検証は横断検証時にまとめて実施する。
