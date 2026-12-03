# Runnerの未使用メソッド中継を削除

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 修正・局所検証済み。横断検証は未完了。
- Execution Repository: runner

## 変更

Journal、Credential、Artifact、Checkpoint、Lease、Task実行から、他のメソッドに転送するだけで製品コードに参照のない19の入口を削除した。既存TestのJournal参照を正規のメソッドに揃え、重複受領・再送・失敗後の確認を維持した。Secret検査で実際に使用する入口は保持した。

## 検証

- Runner本体とTestの型検査、対象差分の検査が成功した。反映先が検証したSourceと一致することを確認した。
- Credential、Journal、Artifact、Checkpoint、Leaseの関連Unit 274件が成功した。
- 実Git・Native・ブラウザを含む横断検証は最後にまとめて実施する。
