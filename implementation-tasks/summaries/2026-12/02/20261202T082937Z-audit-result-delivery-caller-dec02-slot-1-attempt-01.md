# audit-result-delivery-caller-dec02 実行Summary

- Task: audit-result-delivery-caller-dec02
- Worker: slot-1
- Attempt: e594e867-767e-4cc2-ae7b-f6982185b45b
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T08:29:37.529Z

## 実行結果

結果送信が有効な場合、409と503はいずれも配送失敗として扱われ、保存済み結果から次ループで自動再送する処理は確認できなかった。通常起動時のRust側の配線と、最終的なUI表示は指定された読取範囲内の証拠だけでは確定できない。

## 変更Path

- なし

## 検証

- 指定されたRunnerのtransport・runtime・executionとRust src、指定された比較資料の読み取り: 既存ソースを静的に確認した。製品の実行、ファイル変更、外部接続は行っていない。
- 旧Runnerの結果配送経路の確認: src/runtime/remote-cancel-production-host.ts:1684,1724-1735では、taskTransportがある場合にclaim loopを起動し、receiveCommandの結果をCLI状態へpublishしてから返す。既定構成は同ファイル:1257-1259でtaskTransportとtaskClaimTransportを渡す。src/transport/task-transport-http.ts:293-316とsrc/transport/http-status.ts:2では、通常の409をREJECTED、503をUNAVAILABLEに分類する。ただし応答本文がTASK_TRANSPORT_SESSION_STALEなら先にSTALE_SESSIONとなる。同ファイル:1134-1148で送信失敗を返し、src/transport/transport-session.ts:227-251,722-727では分類を捨てて共通の送信例外にする。claim loopはsrc/transport/task-transport-http.ts:927-961で例外を捕捉し、有効なセッションなら待機後に新たなclaimへ進む。結果自体を次ループへ持ち越して再送する処理はこの経路にない。同じ命令が再claimされる場合の再送は別条件である。
- 旧Runnerの保持状態と表示前後の確認: src/execution/runner-task-ingress-durable.ts:194-206は永続化結果をNOT_NOTIFIEDとして構成する。src/execution/runner-task-ingress.ts:426-455はJournalを経由するが、結果配送後に通知済みへ更新する処理は確認したclaim loopにない。src/runtime/remote-cancel-production-host.ts:1728-1731ではCLI状態への結果publishがHTTP送信より先に行われるため、HTTP失敗はそのpublishの成否には反映されない。最終的な画面表示やサーバ側表示は指定範囲では確定できない。
- Rust Runnerの結果配送経路の確認: crates/awop-runner/src/runtime/commands.rs:620-646は実行後にResultSender.send_taskを呼び、失敗をResultDeliveryに変換する。同:541-575で呼出元はその結果を破棄する。crates/awop-runner/src/runtime/result.rs:153-195はJournalから結果を再取得して/api/runner/v1/messagesに送信し、409も503も非2xxとしてErr(())を返す。成功条件を満たした場合だけ通知済みに更新するため、失敗時は保存済み結果と未通知状態が残る。同commands.rs:351-445の次ループは完了した処理枠を解放してclaimを続けるが、未通知結果を走査して再送しない。同じ命令が再claimされ、認可などの条件を満たす場合には再配送経路に入り得る。
- 通常起動の配線と比較資料の照合: 旧版は指定範囲内の既定構成でclaim loopの配線を確認できた。RustのSessionLaneの起動・通常構成を確定する入口は指定読取範囲外のcrates/awop-runner/src/runtime.rsにあるため、その配線差は未確定。workflow-result-replay-http.tsv:20-23の409対503はサーバ応答の既存実測であり、Runnerの再送やUI表示の実測ではない。runner-task-http-responses.mdは別の5種類のタスク操作を対象とするため、結果配送の根拠には使えない。

## Findings

- 報告（未検証）: 送信経路が有効で、応答本文がセッション失効を示さない場合、旧RunnerのHTTP層は409をREJECTED、503をUNAVAILABLEに分類する。一方、実際のRustのIMPLEMENTATION結果送信器は両者をErr(())にまとめる。ただし旧Runnerも呼出元に到達する前に共通の送信例外へ変換するため、確認したclaim loopでは409と503の分岐差は残らない。

## Follow-up

- 通常起動時のRust側配線差を確定するには、crates/awop-runner/src/runtime.rsの該当起動部分を読取範囲へ追加する必要がある。
- 最終的なUI表示を確定するには、結果publishの購読先とControl Plane・Webの表示経路、またはその経路の実測が必要である。
