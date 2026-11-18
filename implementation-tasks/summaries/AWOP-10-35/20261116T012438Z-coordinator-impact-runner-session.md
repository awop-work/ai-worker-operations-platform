# Impact結果のRunner・Session照合

- Impact分析の結果照会と受領時に繰り返していたRunner・Sessionの照合を共通化した。受領前とトランザクション内の両方で現在の対象を再確認する順序は維持した。
- RunnerやSessionの途中変更を含む関連Unit 7件と、専用DBでの再接続・古い結果の拒否18件が成功した。対象の型検査、Lint、差分確認も成功した。
