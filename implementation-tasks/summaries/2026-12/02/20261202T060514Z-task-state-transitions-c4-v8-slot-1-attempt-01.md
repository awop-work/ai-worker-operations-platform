# task-state-transitions-c4-v8 実行Summary

- Task: task-state-transitions-c4-v8
- Worker: slot-1
- Attempt: 2fe12806-3c50-4eb1-92a2-056e179e14c2
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T06:05:14.842Z

## 実行結果

旧版の主要な状態遷移と通常製品の呼出元、復元・再開・取消しに関する既存実測を確認した。確認した差は既存資料に記録済みで、新しい移植漏れとは判定していない。全公開操作について原典の全呼出先とRust側の更新を照合する受入条件は未完了。

## 変更Path

- なし

## 検証

- git show / git grep（26d9455、81a55d6）と指定されたparity資料の読取: 読取照合のみ実施。新規テスト、DB操作、環境構築は実施していない。

## Findings

- 報告（未検証）: 観測事実: 旧 task-state-transition.ts:76 以降の表示状態遷移は READY→IN_PROGRESS/CANCELING、IN_PROGRESS→WAITING/REVIEW/CANCELING、WAITING→IN_PROGRESS/CANCELING、REVIEW→IN_PROGRESS/DONE/CANCELING、CANCELING→CANCELED。IMPLEMENTには REVIEW↔WAITING もあり、Task種別ごとの内部段階遷移、版・Execution・操作主体の検査を組み合わせる。
- 報告（未検証）: 観測事実: 旧 task-state-repository.ts の公開操作は transition、cancel、readWaitingResumeTarget、resume と、復元用 moveExecutionsToWaitingForRestore。通常製品の transition 呼出元には queue/queue-repository.ts:1071、runner-transport/task-transport.ts:3145、workflow/task-workflow-production-continuation.ts:277 など、resume には claim-reservation/claim-reservation-waiting-resume.ts:634、復元には backup/backup-restore.ts:338 がある。validateTaskStateTransition は task-state-lifecycle.ts:471 と cancel-state-machine.ts:696 などから利用される。canTransitionTaskState と isTaskStateProcess は確認した旧本体に外部呼出がなく、後者は旧unit testで使用される。
- 報告（未検証）: 既存実測: restore-state-handover.md は126条件で旧復元とRust restore.rsを比較し、標準復元で進行中TaskのWAITING化、既存WAITINGの理由・版保持、整合性違反時の巻戻しが一致したと記録する。理由文字列に区切りを含む2条件は差があるが、同資料は通常CLIが理由を指定しないと明記する。
- 報告（未検証）: 既存実測・利用者への影響: all-findings.md:152 と restore-state-handover.md は、旧版が保存できる nextOperator=SUPERVISOR の待機TaskをRustの再開前検査が拒否すると記録する。Rust task_state_store.rs:21 の許可値にSUPERVISORがなく、runner_task_resume.rs:82 がその検査を呼ぶため、該当Taskは再開できない。これは新規発見ではない。
- 報告（未検証）: 既存実測・利用者への影響: cancel-recovery.md は、成功結果が保存済みで全予約が先に解放された場合、旧配送完了処理はCANCELEDに進める一方、Rustの自動復旧は対象を選べずCANCELINGに残ると記録する。通常の結果APIでの配送は同じ状態から完了できる。
- 報告（未検証）: 既存実測・利用者への影響: findings.md:36 は、増分Map適用が最後の完了条件となる場合、旧 map-change-set-apply-repository.ts:1489 はTaskをREVIEWからDONEに進めるが、RustのMap適用は同じ遷移を行わないと記録する。同資料は配布版で当該適用関数を自動起動する経路を確認できていない。
- 報告（未検証）: 未調査: source-behavior-index.tsv:564–567 自体は3ファイルを「挙動は部分照合」としている。各公開関数・repository操作の全呼出先、内部段階の各辺、取消し・履歴・競合ガードのRust側対応と通常入口までの到達性は網羅できていない。対応実装がないと確認したのではなく、未調査である。

## Follow-up

- source-symbol-uses.tsvの3ファイルの各宣言を起点に旧原典の全呼出先を確認し、各製品経路を81a55d6のDB更新・履歴・競合条件と既存実測資料に対応付ける。
