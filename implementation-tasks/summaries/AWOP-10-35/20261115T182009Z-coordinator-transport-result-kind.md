# Runner結果受領の状態整理

- 結果受領後に引き渡す通常・待機中停止・取消停止・正確な再送の判定を一つの状態に整理した。Session、Restore Generation、権限、Claim／Leaseの照合と、再送証拠の取得順は維持した。
- 関連Unit 87件、専用DBのSession／Claim／Lease・権限競合7件、停止・Workflow再送・Decision回答のDB検証36件が成功。対象型検査、Lint、差分検査も成功した。
