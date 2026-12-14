# R2-W01-receipt-integration 実行Summary

- Task: R2-W01-receipt-integration
- Worker: slot-2
- Attempt: af686fc1-0106-4352-a032-82177aca1529
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-14T12:45:25.343Z

## 実行結果

未コミット差分をAWOP-17-01-C2～C4、§16.5、§18.2、AC-37と静的に照合した。3リポジトリの契約固定版は7642fd65bで一致する。サーバーは照会時に本人、Project、現在の権限、復元世代、元の受領記録を確認し、Runnerでは要求内容と元のセッションも照合する。照会だけで新規受領に進まないことを確認した。一方、確定済みの拒否や失敗が照会待ちとして残り、正常な再受領を妨げる経路がある。Runnerの通常起動・再接続から自動照会への接続とHTTP共通層は読み取り範囲外で、実端末、実ブラウザ、専用DBでの復旧は未検証。別工程AWOP-17-09の受領専用APIと固定契約上の未実装7操作は指摘対象から除外した。

## 変更Path

- なし

## 検証

- git --no-optional-locks status --short -uall -- <指定された各リポジトリの対象パス>: Control Plane、Web、Runnerの未コミット変更を確認した。
- git diff HEAD -- <指定された対象パス>: 受領処理、照会、永続状態、応答分類、関連テストと依存固定情報を静的に確認した。
- rg -n --heading / nl -ba -w1: 指定された要件、設計、Ticket、呼び出し元、永続化処理を照合した。実行試験と外部接続は行っていない。

## Findings

- 報告（未検証）: [P1] 保守中の受付拒否を確定した未保存として返す — awop-control-plane/crates/awop-control-plane/src/browser_assignment_change.rs:108-112、runner_task_receipt.rs:265-268。runtime.rs:190-197で保守停止中に受付許可を取得できない場合、受領はコミット前に終了するが、両経路とも従来の汎用503を返す。Webはtask-assignee.tsx:44-50、Runnerはruntime/task_cli.rs:578-593で結果不明として記録を保持する。保存記録が存在しないため、保守解除後も照会では解消できない。§16.5、C3・C4に従い、保存前に確定した受付拒否を利用側が識別できる応答にする必要がある。
- 報告（未検証）: [P1] Runnerの送信前に確定した認証拒否で保留記録を解除する — awop-runner/crates/awop-runner/src/transport/cli_task_read.rs:472-494、runtime/task_cli.rs:578-593。要求送信とサーバー受付の間にセッションが交代すると、Control Planeのrunner_task_receipt.rs:199-212は受領前に401を返す。Runnerはこの応答もDelivery::Unknownとして保持し、DBエラーの確定失敗に該当しないためpendingReceiptを解除しない。元の操作には保存記録がなく、再接続後もruntime/task_cli.rs:394-417が他の受領・再開まで遮断する。C4の失敗理由と必要な対処を返す条件を満たさない。
- 報告（未検証）: [P1] 確定済みの過去の受領と新しい受領操作を区別する — awop-runner/crates/awop-runner/src/runtime/task_cli.rs:397-418。受領成功後はstate/cli_task.rs:615-627がlastReceiptを保存する。実行開始前に担当変更で受領が解除され、同じ本人に再割当された場合も、同じTaskというだけで過去の照会に固定される。新しい操作IDを明示しても416行で結果不明となり、新規受領できない。解除時に旧実行が無効になることはControl Planeのvendor/workflow/awop-workflow/src/assignment_change.rs:146-170で確認できる。AC-06とC4に従い、未照合の操作と、失効が確認できた過去の確定操作を区別する必要がある。
- 報告（未検証）: [P2] Webで画面切替後に届いた確定失敗を元の保留記録へ反映する — awop-web/src/app/project-dashboard/task-assignee.tsx:143-164。自己受領のPOST送信後に別Taskへ切り替え、その後DB_WRITE_FAILEDやDB_TEMPORARILY_UNAVAILABLEが返ると、151行の世代判定で保留記録の削除前に終了する。元のTaskを開き直すと92-99行が存在しない受領を照会し続け、再試行できない。C3の確定失敗と結果不明の区別を維持するため、画面更新の抑止と元の操作に対応する保存記録の更新を分離する必要がある。
- 報告（未検証）: [P2] Runnerの照会で返された拒否理由を利用者に伝える — awop-runner/crates/awop-runner/src/transport/cli_task_read.rs:382-392、runtime/task_cli.rs:180-184、429-435。応答消失後に受領権限が失効すると、Control Planeのrunner_task_receipt.rs:219-228、365-368はREJECTEDとPROJECT_ACCESS_DENIEDを返す。RunnerはDUPLICATE以外を一律InvalidResponseに変換し、利用者には接続確認を求める結果不明だけを返す。権限の回復が必要なことを判断できない。C4の失敗理由と対処の案内に従い、再送禁止を維持したまま、照会拒否と通信失敗を区別する必要がある。
- 報告（未検証）: [P2] 担当変更の保存結果が不明な間も同じPOSTを抑止する — awop-web/src/app/project-dashboard/task-assignee.tsx:143-167、196-210。別の担当者への変更または割当解除でDB_WRITE_OUTCOME_UNKNOWNを受け取った場合、照会と保留処理はselectingSelfの場合に限定され、警告を表示した後も同じ変更を送信できる。Control Planeのbrowser_assignment_change.rs:117-129はこれらの変更にも同じ結果不明応答を返す。§16.5の照合前に同じ操作を繰り返さない条件に従い、最新状態を確認するまで再送を抑止する必要がある。

## Follow-up

- Runnerの通常起動・再接続時の自動照会を確認するには、crates/awop-runner/src/runtime.rs、runtime/app.rs、runtime/recovery_session.rs、transport/http.rsの該当箇所を読み取り範囲に追加する必要がある。
