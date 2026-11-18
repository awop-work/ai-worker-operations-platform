# 再送と再開の識別情報を整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 修正・局所検証済み。実DB確認は横断検証時に実施する。
- Execution Repository: control-plane

## 変更

Remote Cancelの再送、Command結果の再送、待機中Taskの再開について、同一性の判定項目をそれぞれまとめた。Project、Task、Claim、Execution、Session、世代、操作内容の一致と拒否理由の優先順は維持した。

## 検証

- 一致、不一致、例外を投げるgetterなど132ケースで、変更前後の判定とプロパティ参照順が一致した。
- 受領結果の再送、Cancel、待機再開、Finalizerの関連テスト65件が成功した。各識別子の不一致と拒否理由の優先順をテストに追加した。
- 関連型検査、ESLint、差分検査が成功し、反映先は検証した内容と一致した。
