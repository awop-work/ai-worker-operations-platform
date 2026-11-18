# Request影響解析の条件整理

- 保存済みCommand、所有者・Runner、Session、世代、解析結果、MapとEvidenceの判定を、それぞれの不変条件ごとに分けた。失敗時の応答と検査・Transactionの順序は維持した。
- Runner対象の153通りで変更前後の判定と参照順が一致した。関連Unit／API 13件、型検査、Lint、差分チェックが成功した。実DBでの確認は最終段階に残る。
