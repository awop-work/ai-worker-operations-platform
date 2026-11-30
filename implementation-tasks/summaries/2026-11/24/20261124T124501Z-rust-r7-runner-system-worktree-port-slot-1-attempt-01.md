# rust-r7-runner-system-worktree-port 実行Summary

- Task: rust-r7-runner-system-worktree-port
- Worker: slot-1
- Attempt: ef6b9d0f-fa15-4c27-84f5-d2d193cfe558
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-24T12:45:01.680Z

## 実行結果

作成結果が不確実な Worktree について、一覧への登録だけを根拠に実行所有権を発行せず、再作成もしないよう復旧経路を変更した。安全な production Git アダプターの実装と受入条件の検証は未完了。

## 変更Path

- crates/awop-runner/src/repository/worktree.rs

## 検証

- cargo +stable test --offline --locked -p awop-runner repository::: 失敗: 固定された awop-protocol Git 依存がオフラインキャッシュになく、テストを起動できなかった。隔離コピーでも同じ依存が必要なため、実行していない。
- cargo +stable fmt --all -- --check: 成功。
- git diff --check: 成功。ただし変更対象の Rust ファイルは既存の未追跡ファイルであり、このチェックの対象外。

## Findings

- 報告（未検証）: worktree list への登録はチェックアウト完了の証明にならないため、同一 lifecycle 内の不確実な作成後は安全側に拒否する。完全に作成済みの場合も、この暫定対応では再取得できない。
- 報告（未検証）: 既存の未追跡 Rust 移行ファイルと追跡済み差分を保持した。
- 報告（未検証）: production WorktreeGit アダプター、設定変更との競合下での外部フィルター抑止、既存 Worktree とプロセス再起動後の部分チェックアウトの安全な判定は未実装・未検証。

## Follow-up

- 固定 Protocol 依存をオフラインで利用可能にしたうえで、実 Git fixture を使う指定テストを実行する。
- リポジトリ設定の変更と競合しても helper や filter を起動せず、リンク先 Worktree と index の完全性を証明できる作成・観測方式を実装し、互換設定の制約を検証する。
