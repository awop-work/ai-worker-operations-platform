# R2-W10-worktree-review 実行Summary

- Task: R2-W10-worktree-review
- Worker: slot-1
- Attempt: ae145d4c-2d06-4bee-b35e-4c3712027d05
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-20T18:43:56.015Z

## 実行結果

指定された8ファイルを静的レビューし、修正を推奨する3件を確認しました。リポジトリ別の作成・再取得、旧形式との共存、対象別の終了処理は確認できました。実行直前のGit状態、停止後の所有者、復旧時の未完了命令に確認漏れがあります。

## 変更Path

- なし

## 検証

- git rev-parse --short=12 HEAD / git diff --stat fb878885d147 -- crates/awop-runner/src: phase-2/r2-w10、HEAD fb878885d147。指定された8ファイルの差分を確認。対象範囲内に未追跡ファイルなし。
- 要件・設計・差分・呼び出し元・試験コードの静的照合: AWOP-17-14-C26、C25、AC-08、AC-13、AC-14、AC-37と照合。runtime/lease_checkpoint.rs:759-1035で2対象の作成、差分保持、再取得、旧形式、重複候補、同一実行の再接続を確認。runtime/worktree_host.rs:513-535で異なる実行IDの拒否を確認。
- 製品実行・ビルド・テスト: 読取専用の指定に従い未実施。34件と3件の成功は依頼時の情報であり、独自の実行確認はしていません。

## Findings

- 報告（未検証）: [P1] 実装結果の書き込み直前にもGitの対象を再照合する — crates/awop-runner/src/runtime/stage_execution.rs:1186-1210。発行時にopen_granted_worktreeでブランチとHEADを確認しますが、その後のリース再取得やAI処理中に同じディレクトリで別ブランチへ切り替えられると、実行中のcurrentはディレクトリの同一性と許可しか確認しません（同ファイル:1249-1289）。同じコミットから分岐し対象ファイルが変わらない場合、workflow/stages.rs:439-442,625-637の確認も通り、別ブランチの作業場所へ編集を反映できます。C26:35-36のブランチ不一致拒否を満たすため、起動時と結果反映前に発行時のGit実体、ブランチ、基準コミットを再照合してください。
- 報告（未検証）: [P2] VM停止開始時の所有者を保持して終了処理に渡す — crates/awop-runner/src/runtime/installed_vm_task.rs:922-932。stop_nativeの完了後にexecution_ownerで所有者を取り直しています。repository/worktree.rs:822-844では取得時に命令IDと操作IDを比較せず、finishには取得し直した最新の所有者を渡します。停止待ちの間に同一セッション・実行・リポジトリで別命令が再発行された場合、古い停止処理が新しい所有者を終了できます。runtime/commands.rs:454-460,492-528では実行と取消しを別々に管理しています。停止開始前に元の命令と一致する所有者を取得し、停止後はその所有者をfinishへ渡して再発行を検出してください。
- 報告（未検証）: [P2] 別リポジトリの未完了命令が残る復旧を拒否する — crates/awop-runner/src/recovery/local.rs:278-286。対象Bのチェックポイントに対象AのSTARTED命令が残っていても、Aにはworkflowが埋め込まれないため所有者判定から除外されます。check_journalは保存内容との一致と未確認の外部操作を検査しますが、Aの停止確認はありません（同ファイル:493-504）。retireも対象Bに一致する命令だけを終了するため、AのSTARTED記録が残ります（708-727）。runtime/lease_checkpoint.rs:969-1004の試験でAの完了記録を省いた条件に相当します。AC-08に従い、別対象の未完了命令について停止を確認できない場合は復旧を保留し、完了済みの別対象だけを所有者選択から除外してください。

## Follow-up

- 3件について、発行後の同一コミットでのブランチ切替、停止待ち中の同一実行への別命令発行、同一実行で2対象とも未完了の再接続を回帰試験で確認してください。
- 既存の契約変更時の停止経路も確認が必要です。crates/awop-runner/src/runtime/lease_checkpoint.rs:459-466のsave_changeは全対象のEXECUTE行に単一対象のmatching_workflowを要求するため、別対象の完了済み命令があると保存できません。今回の変更行外の既存処理として、C26の停止対象に含めるか確認してください。
