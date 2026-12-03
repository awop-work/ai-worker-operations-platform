# 再接続時のWorktree所属判定を整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 修正・局所検証済み。実Git確認は横断検証時に実施する。
- Execution Repository: runner

## 変更

再接続時にWorktreeとBindingの双方で重複していた所属情報の検査を共通化し、記録とBindingの識別子の一致を一か所で確認するよう整理した。欠損、偽造、異なる所属情報は引き続き拒否する。

## 検証

- 通常値、欠損、不正値、例外を投げるプロパティなど300件以上で、変更前後の判定と参照順を比較した。
- 再接続、Checkpoint、Worktreeの関連テスト56件と、Runnerの型検査が成功した。
- 差分検査が成功し、反映先は検証した内容と一致した。
