# review-rust-normal-checkpoint-port 実行Summary

- Task: review-rust-normal-checkpoint-port
- Worker: slot-1
- Attempt: 9d510b13-36a8-4298-acf2-056353fc758d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T13:15:47.726Z

## 実行結果

通常 CHECKPOINT は CP の Outbox に存在するが、Rust Runner の claim 後は Cancel として検証され、保存・P4 Receipt 送信へ到達しない。最小修正には独立した通常 Checkpoint 分岐と、既存の停止・保存・Journal・結果配送の接続が必要。CP の Outbox から claim wire への変換は指定された読み取り範囲外のため未確認。

## 変更Path

- なし

## 検証

- 指定された Ticket、要件、CP source、Runner source および旧 revision の読み取り照合: 完了。テストは実行していない。Git の旧 revision 読み取り時に一時キャッシュ作成の警告が出たが、対象ファイルの内容は取得できた。

## Findings

- 報告（未検証）: 【観測・CP carrier】awop-control-plane/crates/awop-control-plane/src/runner_workflow_stop_checkpoint.rs:34-119 は、同一 execution/session/generation の成功済み START result と IMPLEMENTATION workflow を照合し、command_kind=CHECKPOINT、schema_version=1 の Outbox を作る。safe_parameters は repositoryId、operation=CHECKPOINT、source.commandId/operationId、taskContractVersion の ID・version・digest・contract。旧 84ab9b8 の src/runtime/task-checkpoint-command.ts:16-72 は STOP と CHECKPOINT を同じ閉じた内部 carrier として検証する。指定 CP source が発行する具体例は CHECKPOINT であり、STOP 発行経路は確認できていない。
- 報告（未検証）: 【観測・配送の欠落】crates/awop-runner/src/runtime/commands.rs:689-756 の next は claim 後に Host scope を解決するが、payload に operation があると Cancel 検証へ送る。transport/message.rs:919-925 の Cancel 検証は CANCEL だけを認めるため、CP の operation=CHECKPOINT は拒否される。commands.rs:579-582、620-669 の実行・送信分岐も Task と Cancel だけ。さらに同ファイル:381-399 は実行中の停止を poll すると書く一方、next 内の ready() と claim 認可を通るため、通常の新規受領が閉じた場合の停止命令受領資格を別途検証する必要がある。
- 報告（未検証）: 【観測・保存と停止】旧 src/runtime/task-checkpoint-host.ts:382-415、465-479 は発行元 Journal、workflow、Contract を照合し、Host が確認した SAFE_STOP または開始済みで process tree・resource が RELEASED の自然終了だけを成功へ結び付ける。Rust の runtime/lease_checkpoint.rs:192-245 は lease loss 専用で、owns_loss、元 workflow、所有 Worktree、Contract、Git 二重観測、Journal、空 Store、期限、保存後 read-back を確認する。runtime/lease_stop.rs:64-147 は process の SafeStop または VM の resource 解放確認後だけ stop witness を記録する。これは通常命令へ未接続であり、COMPLETED だけを停止証拠にする根拠にはならない。
- 報告（未検証）: 【観測・結果】transport/task_result.rs:189-206、227-268、289-302 には信頼された ResultEvidence による checkpointReceipt と成功投影の口があるが、runtime/installed_vm_task.rs:255-263 の実装は default evidence を返す。runtime/result.rs:153-195 は永続結果を再読込し、現在の認可を再確認して送信し、成功応答後に通知済みにするが、通常 Checkpoint 専用の証拠検証・再送経路はない。旧 task-checkpoint-host.ts:320-339、495-547 は同一 result identity を用い、再送時に Receipt、保存内容、Journal、Worktree と Git を再照合する。
- 報告（未検証）: 【観測・Host と自然終了】runtime/commands.rs:88-93 の checkpoint_worktree は既定で None、runtime.rs:666-702 は Host 準備失敗時に Host なしで起動する。Host なしや未停止では成功 Receipt を作れない。installed_vm_task.rs:489-495 は VM completion の release を受け取るが、通常 Checkpoint 用の永続的な自然終了証拠として再利用できる接続は確認できない。execution/vm_fixture.rs:370-379 には終了時の release 確認があるため、実装ではその信頼された観測を保持できるか確認する必要がある。
- 報告（未検証）: 【提案・最小接続】commands.rs に厳密な STOP/CHECKPOINT carrier と独立 dispatch を追加し、認証・digest・現在 Session/generation・Host が独立に解決した scope を保持する。source operation の Journal と発行 workflow、Contract 全体を照合し、既存 lease_checkpoint の観測・保存処理を通常命令にも使える範囲で共用する。稼働中は既存 stop coordinator の所有権と停止結果を使い、自然終了後は Host の終了・解放証拠を使う。元 P1 の結果報告資格と新規 Task 受領資格を分け、Cancel は従来どおり Checkpoint を作らない。通常起動の安全ゲートは緩めない。
- 報告（未検証）: 【提案・耐障害性】Checkpoint command 自身の intent、結果、Receipt と同一 result ID を Journal に永続化し、送信時・ACK 喪失後・再起動後にも発行元、現在 binding、保存 read-back、Git、Journal、停止証拠と Receipt の対応を再検証する。異なる command、operation、Contract、session/generation、改変された Store・Git・Journal は拒否し、曖昧な操作を再実行しない。停止失敗、未解放、Host なし、保存失敗では成功を発行しない。
- 報告（未検証）: 【観測・既存試験】runtime/lease_checkpoint.rs:332、450-495 の試験は保存重複拒否、stop witness 前の復旧拒否、session 変更後の復旧、Git 改変検出を局所的に確認する。transport/message.rs:309、556 には通常 Task の厳密な durable replay と Cancel の ACK 喪失再送の試験がある。これらは通常 CHECKPOINT の claim→保存→Receipt 送信を証明しない。旧 Ticket の成功 Evidence も旧 TypeScript snapshot に関するもので、現行 Rust の製品経路の証明ではない。
- 報告（未検証）: 【提案・対象試験】通常 claim の CHECKPOINT と STOP、Cancel の非生成、実停止と自然終了の各成功、未停止・resource 未解放・Host なし・保存失敗、元 P1 の結果報告、新規受領停止中の命令処理、未知 operation・本人/scope/session/generation 不一致、応答喪失と再起動で同一結果を再送、Store・Git・Journal・Receipt 改変拒否を、既存 Host 境界と Journal を使って検証する。

## Follow-up

- CP Outbox の CHECKPOINT が claim 応答の envelope にどう投影されるか、および CP 側の Receipt 受理条件を確認するには、該当 CP claim・result 経路の読み取り範囲追加が必要。
- 自然終了の release evidence を Rust の durable result に現在保持しているか、保持していなければどの既存 Host 観測を永続化できるかを実装時に確認する。
