# portproof-runner-restart-effects 実行Summary

- Task: portproof-runner-restart-effects
- Worker: slot-1
- Attempt: 7f9806c0-edb0-438a-93de-7d9b314e3f39
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T11:33:32.443Z

## 実行結果

静的解析で両版のjournal重複処理とRust版の通常service配線を確認した。通常CLIからの再起動後の実動作、および旧版の通常serviceにおける受付可否は確定できていない。実装・ファイル変更は行っていない。

## 変更Path

- なし

## 検証

- git show / git grep at 84ab9b8 and f25d5bc within declared runner scope: 静的読取のみ。テストや実行時の再起動検証は実施していない。作業ツリーには既存変更があるため、結論は作業ツリーではなく指定コミットを根拠とした。

## Findings

- 報告（未検証）: 観測: 旧版のinstalled serviceは src/runtime/main.ts:1517 から起動し、明示的なVM fixture引数だけを解析する。同:1476 は通常設定を構成し、src/runtime/remote-cancel-production-host.ts:763,795 はTask境界を構成する。fixture未指定時は src/runtime/installed-vm-task-boundary.ts:285,293 でbaseを返す。Task claim経路は同 production-host.ts:1684,1721 と src/runtime/main.ts:702,719,723,734 を通り、再接続reconcileがIDLEまたはRESUMEDであることを要求する。通常設定で受付が実際に開くかは、この調査では未確定。
- 報告（未検証）: 観測: 新版の通常 service は crates/awop-runner/src/main.rs:565,576,606,617 から固定journalを読み、installed serviceを起動する。引数なしではテストVM境界は選択されず（同:61、同:667のテスト）、runtime/installed_vm_task.rs:60,64 はhostを作らない。runtime.rs:666,676,691 はhostなしで起動し、同:1348 はhostがある場合だけcommand laneを作る。したがって通常引数のserviceではEXECUTE/CANCELのclaimはこの経路からjournalへ到達せず、重複応答も生成されない。これはjournal APIの挙動と区別する必要がある。
- 報告（未検証）: 観測: 両版とも、同一identity・digest・session・restore generationでintent保存後、result保存前に中断した場合、journalは未完了をDUPLICATEとして扱い副作用を再実行しない。旧 src/journal/operation-journal.ts:337,351,378,384,390、新 crates/awop-runner/src/state/journal.rs:460,475,485,487,492 が根拠。旧 src/execution/runner-task-ingress.ts:429,470 はEXECUTE/CANCELとも DISABLED、reason=process-start-rejected を返す。新 execution/ingress.rs:175,200 および同:442,479 はそれぞれ IngressError::Duplicate を返し、runtime/commands.rs:625,642,649,664 は DispatchFailure::Execution に変換してresult送信へ進まない。新の通常serviceでは前記のとおりこの分岐自体に到達しない。
- 報告（未検証）: 観測: result保存後の同一操作は、旧 journal:378,380 と新 state/journal.rs:487 がREPLAYを返し、副作用を再実行しない。旧 ingress.ts:478,487,501,508 は保存値のparse・状態整合、checkpoint復元等に成功した場合に保存済みTaskExecutionResultを返す。新 ingress.rs:191,198 と同:470,477 は保存結果のresultを返す。新 runtime/commands.rs:643,665 はjournalからresult送信し、runtime/result.rs:153,166,181,187 と同:198,214,231 は認可や保存内容を再検査する。HTTP送信成功は追加条件であり、REPLAYだけから配送成功は結論できない。
- 報告（未検証）: 観測: 新CANCELは自身のoperation IDで記録し、runtime/execution.rs:431,447,462 は一致する実行ownerがある場合だけstopを呼ぶ。ownerがなければ execution-authorization-denied のdisabled結果を記録できる（同:469,471）。保存済みCANCELのreplayにownerは不要だが、現sessionと認可は必要（ingress.rs:156,191,195、runtime/execution.rs:451）。旧CANCELは ingress.ts:521,525 から cancelTaskへ渡る。これらは実プロセスが再起動後に停止済みである証明ではない。
- 報告（未検証）: 観測: 新旧とも保存済みcontextと異なるsession等では上記の同一context replayを前提にできない。旧 src/journal/operation-journal.ts:373,376、新 state/journal.rs:485,486 が照合する。新 recovery/reconnect.rs:16,18 は未完了やUNKNOWNのjournalをidleと判定しない。通常再接続がどのsessionを再取得し、どの時点で再配送を許すかは実測が必要。
- 報告（未検証）: 既存テスト: 旧 tests/unit/awop-05-06-crash-recovery-faults.test.ts:147 は注入した保存障害後にjournalを再生成し、STARTED、DUPLICATE、副作用0を検証する。同:207 は例外からUNKNOWNを記録したAPIのREPLAYを検証する。tests/integration/awop-04-13-host-checkpoint.test.ts:163,225,250 は注入境界と再生成したingressによる停止結果再生を検証するが、通常serviceの強制終了を証明しない。
- 報告（未検証）: 既存テスト: 新 execution/ingress.rs:618 はCANCELのSTARTED、実行中DUPLICATE、保存後REPLAYとstop一回を検証する。runtime/execution.rs:1264 はownerなしCANCEL結果のreplayと古いsession拒否を検証する。runtime/commands.rs:901 および同:1232,1341 はfixture経由のdispatchと送信を検証する。これらは通常CLIプロセスを保存前後で終了・再起動する実測ではない。
- 報告（未検証）: 未解決: journal intent保存前の中断、保存直後・副作用途中・result保存直後・通知ACK喪失の各地点について、旧通常serviceと新fixture有効serviceを別々に起動し、実プロセス・journal・送信結果・session変更を観測する必要がある。通常CLIでの新EXECUTE/CANCELはhost不在のため、そのままでは該当実測を開始できない。旧通常serviceの受付可否、正式要件との整合、旧CANCELの停止後の実状態は未確認。

## Follow-up

- 旧版の通常serviceの受付ゲートと再接続時sessionの追跡、および両版の保存前後のプロセス再起動実測を別途実施する。
