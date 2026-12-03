# 初期解析の未対応形式判定

- Runnerの初期解析Draftで、未対応形式に対応するGit Entry種別を求めて照合する形に整理した。Binary、Symlink、Submoduleの既存判定、Tree外の拒否、重複Pathの拒否を維持した。
- 対象Unitの変更前後5件が成功し、skipはない。各形式の有効な組合せと不一致、Tree外、重複Pathを追加で確認した。テストTypeScriptコンパイルと反映後のファイル一致、`git diff --check`も成功した。
