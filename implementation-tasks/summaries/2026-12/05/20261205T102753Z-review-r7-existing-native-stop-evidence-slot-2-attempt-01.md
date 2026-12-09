# review-r7-existing-native-stop-evidence 実行Summary

- Task: review-r7-existing-native-stop-evidence
- Worker: slot-2
- Attempt: f861412b-a9c5-49c7-b997-f9b396179464
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T10:27:53.569Z

## 実行結果

通常の Rust Runner には、起動後に停止した初期解析について、全子孫の所有と終了を証明する既存の観測手段がない。グループ消滅や直接の子プロセスの回収だけで結果を確定することはできない。現状の fail-closed を維持し、完全な所有と終了を証明できる手段が得られた場合に限って停止結果を保存するのが妥当である。

## 変更Path

- なし

## 検証

- 指定されたソース、要件、Ticket、先行レビューの読み取り: 実施。テスト、実装、サービス起動、外部接続は行っていない。

## Findings

- 報告（未検証）: 観測された事実: crates/awop-runner/src/process/supervisor.rs:305 は macOS の waitid(WNOWAIT) で直接の子の終了を確認し、proc_listpgrppids で同じグループの他メンバーがいないことを確認した後に child.wait() でその子を回収する。これは直接の子の完了と観測時のグループ静止を示すが、別グループへ離脱した子孫の不存在や、その子孫の完了を証明しない。列挙失敗や不完全な列挙はエラーになる。
- 報告（未検証）: 観測された事実: 同ファイル:410 の stop は TERM、期限後の KILL とグループ待機に加え DescendantObserver を要求する。同:519 は不完全・利用不能の観測を blocker にし、既知 PID の生存も確認する。通常の installed 経路は crates/awop-runner/src/runtime.rs:1184 で observer に None を渡し、Git snapshot も crates/awop-runner/src/analysis/git_snapshot.rs:96 で独立に None を渡す。crates/awop-runner/src/security/vm_native_host.rs:94 の StopClock は Unavailable を返し、resource_probe.rs:148 の固定空観測は probe 用であり、通常の初期解析に対する完全な所有の根拠ではない。
- 報告（未検証）: 観測された事実: process_io.rs:294 の正常終了はグループ待機と stdout・stderr の EOF を必要とするため、直接の子とグループ、開いた出力パイプについての証拠にはなる。しかしパイプを閉じて離脱した子孫を排除できず、完全な所有の証拠にはならない。stop の既知 PID 確認も、未知の離脱子孫がいないことを示さない。
- 報告（未検証）: 観測された事実: runtime/initial_analysis.rs:211,237 と runtime/initial_analysis_mailbox.rs:134 は session 交代だけでなく停止、期限切れ、登録変更も current の失効として取消フラグへ伝える。process_io.rs:245 は起動後にこの要求を検出すると停止処理へ進む。単に取消フラグを外して既存処理の自然完了を待つと、これらの取消要求を失う。
- 報告（未検証）: 観測された事実: semantic supervisor には process_io.rs:158 の90秒期限があるが、Git と bridge の execute／execute_analysis には実行期限が設定されていない。同:166 の2秒ずつは停止要求後の TERM・KILL 待機であり、session 喪失後の自然完了を待つ期限ではない。mailbox の timeout は送信待ち用であり、worker 実行の期限ではない（initial_analysis_mailbox.rs:35,49,60,234）。
- 報告（未検証）: 観測された事実: 確認済み停止は analysis/supervisor.rs:27 と analysis/handler.rs:232 を経て ProcessStopped になり、analysis/transport.rs:103 で RESULT_UNCERTAIN を保存する。観測不能な停止は ReleaseBlocker のまま伝播し、runtime/initial_analysis.rs:309 で後続解析を止める。結果を保存できる最も早い既存の分岐は transport.rs:103 だが、通常経路ではその前提となる信頼できる停止証拠が不足する。
- 報告（未検証）: 提案: 現在のコードだけでは、起動後の停止を安全に確定する小さな接続変更は成立しない。完全な所有と全子孫の終了を証明できる通常ホストの仕組みが必要であり、観測時に PID が見えないことを Complete として扱ってはならない。その仕組みが実証された場合のみ、Git を含む各起動経路に同じ証拠を渡し、既存の ProcessStopped と journal 分岐を利用する。利用不能・不完全・生存・観測エラーは引き続き ReleaseBlocker とする。
- 報告（未検証）: 提案する検証: 証拠を提供できる実装が得られた場合、直接子の正常終了、グループ内子孫の残存、グループ外へ離脱した子孫、観測不能・不完全、PID の再利用や観測競合、session 交代・期限切れ・停止要求を検証する。安全が確認された場合のみ RESULT_UNCERTAIN の保存と再送を確認し、未確認時は STARTED の保持と後続 claim の停止を確認する。

## Follow-up

- 通常の macOS ホストで、プロセス開始から終了まで完全な子孫所有を証明できる具体的な仕組みが存在するか、別途検証する必要がある。
