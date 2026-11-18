# RequestのMapとEvidenceの条件整理

- Requestに渡すMapとEvidenceの形式、Repositoryの所属、版、容量、ノードと関係の確認を、それぞれ独立した判定に整理した。
- MapとEvidenceの130通りで変更前後の結果と参照順が一致し、有効なMapの投影も確認した。関連Unit 22件、型検査、Lint、差分チェックが成功した。実DBを使う確認は最終段階に残る。
