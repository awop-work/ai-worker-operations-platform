# AWOP-09-19-C11-D1-R1 保存済みFinalizer結果の手動再送

- Worker: Coordinator
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T15:36:55Z

## 実行結果

通常起動の手動Finalizerで、現在のRunner SessionとControl Planeが確認済みの担当タスクに対応する永続結果を再送できるようにした。当該命令のJSONと保存時のダイジェストを読み取り、同じ実行と同じ内容を確認する。送信済みの結果はそのまま返し、未通知なら既存のACCEPTED／DUPLICATE確認まで通知済みにしない。

新しいGit操作には、引き続き作業ツリーの所有と認証済みキュー命令が必要。

## 検証

- Runner `1699715` の作業ツリーで `cargo test --locked --offline -j 2 -p awop-runner --lib finalizer` は16件成功。別Session、別実行、異なるブランチ、破損ダイジェストを拒否した。
- 配送結果が拒否、Sessionが変化した場合に通知済みにしないこと、およびDUPLICATE後の通知済み更新を既存試験で確認した。
- `git diff --check` 成功。

## Follow-up

通常起動から新規Finalizer割当を受け取り、実際にタスクを所有する作業ツリーで実行する経路と、正規配布版での受入検証が残る。
