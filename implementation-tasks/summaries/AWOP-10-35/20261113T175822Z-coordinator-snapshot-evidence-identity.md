# SnapshotとEvidenceの照合を整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 修正・局所検証済み。実DB確認は横断検証時に実施する。
- Execution Repository: control-plane

## 変更

Evaluator結果とSnapshotを照合する項目を対象、Execution、Contractのまとまりで整理した。Evidenceの再送でも、同一性を構成する項目をまとめて照合する。判定順と不一致時の拒否は維持した。

## 検証

- 各項目の不一致と、例外を投げるgetterを含む100ケースで、変更前後の判定と参照順が一致した。
- SnapshotとEvidenceの関連テスト19件、型検査、ESLint、差分検査が成功した。反映先は検証した内容と一致した。
