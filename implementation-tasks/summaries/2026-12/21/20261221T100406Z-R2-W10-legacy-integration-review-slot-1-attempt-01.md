# R2-W10-legacy-integration-review 実行Summary

- Task: R2-W10-legacy-integration-review
- Worker: slot-1
- Attempt: 3feb65fa-5e32-4b4a-be15-5211a9165acb
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-21T10:04:06.860Z

## 実行結果

指定差分と新規ファイルを静的にレビューしました。旧受領の再選択に対する移行制約の修正を確認しました。統合結果の再送、旧データとの互換性、監査保存に関して、修正が必要な経路を5件確認しました。実DBとHTTPでの再現確認は実施していません。

## 変更Path

- なし

## 検証

- git branch --show-current / git rev-parse HEAD / git diff --name-status f022a277b38f / git ls-files --others --exclude-standard（指定範囲）: phase-2/r2-w10、HEAD f022a277b38fを確認。未追跡の移行SQLと受領・統合処理、試験コードを含めて確認しました。
- nl -ba -w1 / rg -n --heading（指定Ticket、要件、移行SQL、Control Plane、固定Workflow、Protocol、Runner、試験コード）: 旧受領の出所、選択版、検証結果、審査記録、命令の取得・応答、統合証拠、監査、完了処理を静的に照合しました。Workflowの固定版は9cb69a5faf7cで設定とロックファイルが一致しています。
- DB移行・ビルド・テスト・実HTTP検証: 契約により未実施。試験コードの確認に限定し、実行成功とは判定していません。

## Findings

- 報告（未検証）: [P1] 照会失敗後に届いた正常な自動確認が拒否されます。crates/awop-control-plane/src/task_submission/integration/observation.rs:54-76,258-297。先に取得した確認命令がMANUAL_INTEGRATION_REMOTE_STATE_UNKNOWN等を返すと、runner_integration_result.rs:249-255は結果を保存してACKNOWLEDGEDにします。固定Workflowのintegration_result.rs:76-91はこの結果を確認待ちにせずREVIEWを維持します。その後、同じ検証版で正常な自動確認が届いても、receiptは既存のACKNOWLEDGED命令を再利用し、priorには統合証拠がないためINVALIDATEDになります。AWOP-17-14-C4.md:38,43とC5.md:44-46に反します。照会不能の記録を保持し、復旧後の新しい観測を別の命令として保存できるようにする必要があります。
- 報告（未検証）: [P1] 再選択していない確認済み旧受領では、自動統合の成功報告に必要な差分記録が存在しません。crates/awop-control-plane/src/task_submission/integration/observation.rs:140-157はTASK_WORKFLOW_SUBMISSION_DIFFを必須とします。一方、task_submission/legacy.rs:224-259は既存の検証と発行記録だけを引き継ぎます。runner_finalizer_automatic_test/submission.rs:866-891,943-963では旧受領に差分を保存せず、288-291で旧受領のPR作成後の確認を試験対象から外しています。この状態で本人確認後に基準ブランチのままPRを作成すると、自動成功報告が拒否されます。detailed-design/sequence/README.md:94-100に沿い、必要な差分を再取得・再検証できる経路を用意してください。旧受領から証拠を推定してはいけません。
- 報告（未検証）: [P1] 手動候補を変更すると、未回答の旧命令が新候補の確認を妨げます。crates/awop-control-plane/src/task_submission.rs:553-559はmanual_targetだけを更新します。既存のintegration-confirmation APIで候補Aの命令を発行し、PENDINGまたはSENTの間にsubmission APIで候補Bを指定すると、runner_integration_result.rs:159-183はAの回答を拒否します。一方、task_submission/integration/observation.rs:59-105は同じ検証版の未回答命令Aを取得してBとの不一致を理由に拒否します。候補Bの正常な自動報告でも待機を解除できません。C5.md:42-46,57に従い、候補の更新と旧命令の失効を同じ取引で処理する必要があります。
- 報告（未検証）: [P2] Draft PRを作らない構成では、完了後の同一確認結果を再送できません。crates/awop-control-plane/src/task_submission/integration.rs:389-395は保存済み命令のreviewSnapshotIdを常にDRAFT_PR命令のsnapshotIdと比較します。固定Workflowのfinalizer_queue/continuation.rs:515-520は自動Pushが有効でDraft PRが無効の場合にCOMMIT対象の確認命令を発行します。この命令でDONEになり応答を失うと、再送時にDRAFT_PRが存在せず拒否されます。runner_integration_result.rs:88-101の通常経路もDONEを扱いません。C5.md:45-46に沿い、照合対象を現在の検証記録から取得し、PRを要求する条件を対象種別に限定してください。
- 報告（未検証）: [P2] 確認命令への回答だけで完了した場合、統合確認の監査が保存されません。crates/awop-control-plane/src/runner_integration_result.rs:231-257は証拠・命令応答・結果を保存し、固定Workflowのintegration_result.rs:400-422から完了判定に進みます。この経路にはgit_operation_reports.rs:8-26の監査保存処理がありません。task_submission/integration.rs:680-706,710-748の監査は別途finalizer/resultsが届いた場合に限られます。確認命令の回答後にRunnerが停止した場合やDraft PRなしの確認では、業務上の完了だけが残ります。requirements/09-interface-and-artifacts.md:315-319およびAC-37に従い、命令回答側でも監査の成否を永続化し、後着通知との重複を防いでください。

## Follow-up

- 移行SQLの静的確認では、20261218050000_legacy_submission_confirmation/migration.sql:107-111の既存トリガーを維持し、20261222030000_legacy_integration_selection/migration.sql:22-68で出所、確認版、担当者、実行、対象、連携、有効な最新検証と再選択後の審査を照合しています。選択版2以降で基準ブランチへ戻す場合も再審査が必要です。専用DBでは移行済み既存行、版3での基準ブランチ復帰、未確認・失効・対象違い、移行失敗時のロールバックを確認してください。
- task_submission/integration.rs:122-175とtask_submission/legacy.rs:283-287で複数対象の連携を再確認し、task_submission/pair_test.rs:575-645に片方の失効と後着回答の試験があります。git_operation_reports.rs:8-26では監査単独の失敗をセーブポイントで分離しています。これらの実DBでの競合・後続解放・監査失敗の結果は未確認です。
- 旧形式の統合結果についてはrunner_integration_result.rs:203-228でobservationを除いた同一性比較を確認しました。runner_safety_integration_test.rs:285-335に旧JSONを保持する試験があります。上記5件の再現条件を専用DBで追加確認し、結果・証拠・監査・後続解放の件数と取引失敗時の状態を照合してください。
