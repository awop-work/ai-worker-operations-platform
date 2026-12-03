# review-runner-result-session-switch-dec03au 実行Summary

- Task: review-runner-result-session-switch-dec03au
- Worker: slot-1
- Attempt: 736407b3-1194-4648-a708-31465d8020f4
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-03T10:22:30.123Z

## 実行結果

旧84ab9b8とRust f25d5bcの通常Runnerについて、指定された3条件の入口、再利用できる試験・入力、残る判断を確認した。ファイル変更や試験実行は行っていない。

## 変更Path

- なし

## 検証

- ローカルGitの84ab9b8、f25d5bcと指定パリティ資料の読取り: 完了。既存の未コミット差分があるため、ソースの判断には指定コミットの内容を使用した。試験は実行していない。

## Findings

- 報告（未検証）: 送信中の切断・セッション交代: 旧公開入口は src/transport/task-transport-http.ts:868 の createRunnerTaskClaimLoop と、そこから使う transport-session.ts:227 の送信処理。Rustの公開起動入口は crates/awop-runner/src/runtime.rs:627 の serve などで、通常配送は runtime/commands.rs:644 から内部の ResultSender::send_task（runtime/result.rs:154）へ進む。Rust側はHTTP応答後にも認可・セッションを確認し、交代時は通知済みにしない（同:181–194）。再利用候補は transport/message.rs:384–402,436–440 の、配送中にセッションを切り替えるHTTP試験入力。native-test-registration.tsv:443 に同試験の成功記録がある。旧の同条件との直接比較は確認できず、送信先で受理された後に切断した場合の両Runnerの永続状態と次の動作が判断点として残る。
- 報告（未検証）: 送信失敗後の再処理: 旧 createRunnerTaskClaimLoop は送信例外後、有効なセッションなら次のclaimへ戻る（src/transport/task-transport-http.ts:927–950）。Rustも通常の呼出しから保存済み結果を配送し、失敗時には通知済みにしない（runtime/result.rs:163–194）。旧 tests/unit/awop-04-13-runner-workflow.test.ts:409–433 は初回送信を失敗させ、同一命令の再取得で同一結果を2回送る入力を提供する。Rust transport/message.rs:384–402,436–440 は曖昧な応答と再呼出しに使える。workflow-result-shapes.md:99–101 の既存比較では、失敗だけを契機とした自動再送は両経路で見つからず、同じ命令の再取得による再配送はあり得る。残る判断は、実際の通常起動で再取得が成立したとき、保存結果の再利用と通知状態が両版で一致するかである。旧試験の模擬claimは再取得を保証する。
- 報告（未検証）: 再開時の空チェックポイント: 旧公開入口 createRunnerReconnectReconciler().reconcile は src/recovery/reconnect-reconcile.ts:250–267 で EMPTY の後に fresh state を観測する。Rustの公開 recovery::reconnect::reconcile は recovery/reconnect.rs:150–170 で EMPTY を Idle とするが、通常のclaim許可経路は別途 runtime/execution.rs:105–122 で実行中ownerとJournalの静穏性を確認する。旧 tests/unit/awop-05-08-runner-entrypoint.test.ts:291 のチェックポイント不在の通常起動試験と、Rust recovery/reconnect.rs:310–345 の未完了COMMAND・未通知GIT_EXTERNALを含むJournal入力が再利用候補。runner-recovery-and-worker-events.md:24 は読取り結果の一致、native-test-registration.tsv:332 はRustのJournal試験成功を記録する。残る判断は、空チェックポイントに未完了または未通知の記録を組み合わせた場合の、通常起動での受領許可と待機動作が一致するかであり、単体の EMPTY 読取り一致だけでは確定しない。

## Follow-up

- なし
