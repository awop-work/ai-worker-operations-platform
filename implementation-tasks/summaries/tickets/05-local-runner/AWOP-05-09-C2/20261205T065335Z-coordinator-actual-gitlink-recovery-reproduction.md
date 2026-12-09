# AWOP-05-09-C2 実Gitでのサブモジュール復旧の再現

- Worker: coordinator
- Attempt: 手動確認
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T06:55:51Z

## 実行結果

現行の復旧処理をApple Git 2.54.0の同じ環境で実行した。通常の1階層、設定名がパスと異なる1階層、入れ子の3構成に対し、旧方式の観測はいずれもクリーンだった。現行Rustは通常の1階層だけを受理し、旧方式と同じダイジェストを返した。残る2構成はWorktreeの競合として拒否した。

## 変更Path

なし。

## 検証

- Runnerの `repository/system_worktree.rs`（94aa1f90）と `repository/git.rs`（55cd0f12）の観測・照合部分を、既存のRustライブラリを使って局所診断として実行した。
- 合成のlinked Worktreeを同じGit環境で使った。各indexのハッシュとHEADを前後で比較し、変更がないことを確認した。
- 通常の1階層はダイジェストが一致し、復旧処理内の再照合も成功した。診断ではHTTPの再開要求やWorktreeの公開は実行していない。

## Findings

- 現行処理が期待するメタデータ名と実ディレクトリ名の一致、および子のGitlinkを拒否する条件が、実際に復旧を止める。二つの入力条件を同じWorkerタスクに割り当てた。

## Follow-up

修正後に同じ3構成で、ダイジェスト、再照合、元index保持、変更や不正な参照の拒否を確認する。
