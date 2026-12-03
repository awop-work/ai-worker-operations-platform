# Finalizerキューの再送判定

- 通常の再送と同時登録後の再送で重複していたCommand・Continuation照合を一つにまとめ、保存済みResultの解析も一度にした。照合順序と競合時の拒否は維持した。
- 既存の再送・権限・世代確認に加え、同時登録時の保存済みResultの再送と、CommandまたはContinuationの不一致を確認した。対象Unit 12件、型検査、Lint、差分チェックは成功した。
- 実DBを使う最終検証は未実施。
