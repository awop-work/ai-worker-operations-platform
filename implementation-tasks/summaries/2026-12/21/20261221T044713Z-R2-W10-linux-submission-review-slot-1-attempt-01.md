# R2-W10-linux-submission-review 実行Summary

- Task: R2-W10-linux-submission-review
- Worker: slot-1
- Attempt: 0329c4c6-8c6b-46b6-9016-2ce045a1e694
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-21T04:47:13.939Z

## 実行結果

指定の10ファイルと呼び出し元を静的レビューし、Linuxの停止処理と取得時の権限確認に2件の問題を確認しました。両OSで提出先と検証内容を照合し、保存済み証跡の不一致や競合後の評価を拒否する経路も確認しました。

## 変更Path

- なし

## 検証

- git diff --stat 735d73502647 および git ls-files --others --exclude-standard: 指定ブランチと基準コミットが一致。追跡差分8件、未追跡2件を確認。
- 差分・呼び出し元・試験コードの静的照合: 提出先、専用作業領域、内容識別子、競合、再選択、再送、停止判定を確認。実行禁止のためMacの16件は提供情報のみ。Linux両アーキテクチャのビルドと通常ホストでの動作は未確認。

## Findings

- 報告（未検証）: [P1] Gitの親が先に終了しても残存プロセスの停止を続ける — crates/awop-runner/src/repository/system_worktree/finalizer/submission_process.rs:138-150。キャンセルでSIGTERMを送った後、Git本体が先に終了するとtry_waitで回収してループを抜けます。同じグループに取得用の子プロセスが残っていてもSIGKILLへ進みません。RELEASE_BLOCKERにはなりますが、子プロセスを残したまま作業領域の破棄に進みます。AC-08の強制終了条件を満たすため、グループの識別を保持したまま残存確認と強制停止を行う必要があります。
- 報告（未検証）: [P2] 取得開始時に実行権限の期限を確認する — crates/awop-runner/src/runtime/submission.rs:186-199。Fetchが確認する期限は比較開始から30秒で、命令のリース期限とは独立しています。runtime/stage_execution.rs:593-615では別スレッドに常時trueの判定を渡し、25ミリ秒間隔で失効を通知します。直前の確認後にリースが切れると、次の通知までにfetchを開始できます。結果は後段で拒否されますが、期限後の通信は防げません。取得直前にも命令の有効期限を照合してください。

## Follow-up

- 隔離Linux環境で、SIGTERM後に親だけが終了するケースと、取得直前にリースが失効するケースを確認してください。現行のsubmission_process.rs:176-208は実行中のキャンセルを試験していません。
