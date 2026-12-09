# AWOP-09-19-C11-D1 復旧照合のGitオブジェクト分離

- Worker: Coordinator
- Attempt: 一時インデックスとGitオブジェクトの書き込み先を照合
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T16:29:55Z

## 実行結果

Draft PRの作成元確認は局所試験3件が成功した。Worktree照合では、インデックスだけを一時領域へ分離しても、未登録のblobが元のリポジトリに書かれることを確認した。

## 変更Path

- なし。

## 検証

- 受け入れ済みProtocolをローカル参照して `cargo test --locked --offline -p awop-runner --lib recovery_observation` を実行した。同一リポジトリとフォークの判定を含む3件が成功した。
- 合成リポジトリで `git add` を実行した。一時インデックスと元のオブジェクトディレクトリを使うとblobが元のディレクトリに作成された。書き込み先も一時化し、元のオブジェクトを読み取り用の代替先にすると、元のディレクトリに追加されなかった。外部接続や共有リポジトリの操作は行っていない。

## Findings

- `repository/system_worktree/finalizer.rs@e82a7c5d:235–301` の照合は、一時インデックスを使う `git add` と `git write-tree` を呼ぶ。`repository/system_worktree.rs@bf0f199e:181–196,211–279` では、そのGitオブジェクトの行き先は登録済みリポジトリの共通ディレクトリになっている。

## Follow-up

- 復旧専用の照合で、一時インデックスとオブジェクトをどちらも分離する。不一致で停止した場合も元のリポジトリに変更がないことを確かめる。
