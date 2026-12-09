# AWOP-05-09-C2 初期化済みGitlinkのWorktree復旧

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `runner`
- Updated At: 2026-12-05T02:49:26Z

## 実行結果

現在のGitlinkとHEADが一致し、サブモジュールのGitメタデータが既存Worktreeの管理領域内にある場合、隔離した設定とコピーしたindexから作業状態を照合する。クリーンと確認できる場合に旧版のCheckpointと同じWorktreeのダイジェストを作成できる。復旧の直前にもサブモジュールを再照合する。

## 変更Path

- `crates/awop-runner/src/repository/system_worktree.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-runner --lib -- repository:: cli_task_claim_composes_receive_resume_replay_and_rejection conversation` の42件が成功。
- 実Gitのサブモジュールを使い、クリーンな場合に旧版相当のダイジェストが一致し、サブモジュールと親のindexが照合で変更されないことを確認した。照合後の追跡ファイル、index、HEAD、参照先の変更を拒否した。
- `rustfmt --check` と `git diff --check` が成功。

## Findings

- `runner@1699715` の作業ツリーで、親のGitlinkとHEADの一致を確認してから、サブモジュールに隔離した独立のGit観測を適用する。Workerの既存経路の確認報告を回収し、実装と新しい試験はCoordinatorが行った。
- [再接続照合と新Execution再開](../../../../05-local-runner/tickets/AWOP-05-09-C2-reconnect-reconcile-resume.md) の通常のlinked Worktreeを確認した。入れ子のサブモジュールとGitメタデータが想定と異なる場所にある場合は、現在の復旧判定で拒否する。

## Follow-up

- 別配置や入れ子でも旧Checkpointを作成できる場合に、安全に同じ内容を照合できるかを確認する。現在の署名済み配布版とStagingは未検証。
