# AWOP-05-09-C2 未初期化のGitlinkを含むWorktreeの復旧

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `runner`
- Updated At: 2026-12-05T01:48:58Z

## 実行結果

既存のCheckpoint復旧時に、隔離したindexとHEADからGitlinkを調べるようにした。Gitlinkのディレクトリが空か欠落していれば旧版と同じ作業状態を計算できる。照合後にディレクトリの有無が変わった場合は復旧を拒否する。

## 変更Path

- `crates/awop-runner/src/repository/system_worktree.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-runner --lib legacy_checkout_keeps_inactive_gitlinks_in_the_checkpoint_digest` で新規試験をビルドし、生成した単体試験バイナリで新規試験が成功。
- 同じバイナリで `repository::` の15件、`cli_task_claim_composes_receive_resume_replay_and_rejection` の1件が成功。
- `rustfmt --check` と `git diff --check` が成功。

## Findings

- `runner@1699715` を基準とする現在の差分で、実Gitの空ディレクトリ、欠落、別の追跡ファイルの未ステージ変更について、旧版相当のindexと作業内容のダイジェストを照合した。照合後のディレクトリ状態の変更と、ファイルのあるサブモジュールは拒否した。
- [再接続照合と新Execution再開](../../../../05-local-runner/tickets/AWOP-05-09-C2-reconnect-reconcile-resume.md) の旧Checkpoint互換性の一部を確認した。

## Follow-up

- ステージ済みのGitlink追加・変更・削除のダイジェストと、初期化済みサブモジュールで照合できる条件を引き続き確認する。署名済み配布版は未検証。
