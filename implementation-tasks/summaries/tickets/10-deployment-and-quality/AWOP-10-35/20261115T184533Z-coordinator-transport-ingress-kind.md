# Runner受領の判断整理

- Runnerの通常結果、待機・取消時の停止、Workflow再送、STARTING時の結果／イベントを一つの状態で扱い、Claim／Leaseの判定と受領後の処理へつなげた。再送証拠や期限切れ停止の照合順は維持した。
- 判断条件の組み合わせ1,512通りを変更前後で比較。関連Unit 87件、専用DBのSession／Claim／Lease・権限競合7件と停止・再送・Decision回答36件が成功。型検査、Lint、差分検査も成功した。
