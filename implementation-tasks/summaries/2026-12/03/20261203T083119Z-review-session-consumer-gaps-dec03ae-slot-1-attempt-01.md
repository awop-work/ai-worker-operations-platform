# review-session-consumer-gaps-dec03ae 実行Summary

- Task: review-session-consumer-gaps-dec03ae
- Worker: slot-1
- Attempt: c3691ebe-7ecd-4b20-86d0-f7bf89f7049d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T08:31:19.645Z

## 実行結果

固定コミットの接続後の一部経路を照合した。既存の66条件は接続失敗の比較であり、送受信・切断の全公開操作を網羅する証拠ではない。全操作の通常起動からの到達性と両版の試験結果をまだ照合できていない。

## 変更Path

- なし

## 検証

- git rev-parse 84ab9b8 f25d5bc: 両コミットをローカルで確認した。
- 既存試験: 今回の試験実行は行っていない。既存記録では旧 message-authorization 11件、heartbeat-lease 7件が成功しているが、今回の全操作の両版比較を示すものではない。

## Findings

- 報告（未検証）: 確認済み範囲: runner-registration.md:52 と runner-session-connection-failures.tsv の66条件は接続処理と候補チャネルを対象とする。接続後の送受信・切断は別途判定が必要。
- 報告（未検証）: Command受信: 旧 src/transport/transport-session.ts:596–616 は認可後にdispatchする。通常の呼出経路は src/runtime/remote-cancel-production-host.ts:1721–1731、src/transport/task-transport-http.ts:927–942、src/runtime/main.ts:733–735、src/execution/runner-task-ingress.ts:977。Rust対応は crates/awop-runner/src/transport/message.rs:1053–1088 と runtime/commands.rs:633。ただし runtime.rs:666–704 では通常起動でTask Hostがない場合があり、検証関数の存在だけを通常のTask実行の証拠にはできない。旧 tests/unit/awop-05-05-transport-session/message-authorization.test.ts:14–29 は合成依存先でCommand受理とResult送信を検査し、legacy-suite-results.tsv:547 に11件成功の記録がある。Rustの同等条件の実行記録は未確認。
- 報告（未検証）: Heartbeat／Lease送信: 旧 transport-session.ts:655–720 はexpectedSessionId、credential、Lease時のscopeを確認し送信する。通常の呼出元は src/transport/heartbeat-lease.ts:404,479、src/execution/runner-task-ingress.ts:1090。Rustは transport/message.rs:1091–1226、runtime.rs:473–504 で送信し、古い予定送信を新しいsessionへ流さない。旧 heartbeat-lease試験7件成功の既存記録は legacy-suite-results.tsv:545。両版で同じ入力・応答を与えた比較とRust試験の実行状況は未確認。
- 報告（未検証）: 切断: 旧 transport-session.ts:207–213,551–554 はactiveを外しchannelを閉じ通知する。通常の復旧経路 src/transport/task-transport-http.ts:903–911 がdisconnectを呼び、同ファイル:1150–1157 の実channelは進行中HTTPをabortする。Rust transport/session.rs:117–124、runtime.rs:1236–1251,1447–1455 に切断と状態解除がある一方、transport/production.rs:750–757 のSessionChannel.closeはフラグ設定であり、送信は別adapterに属する。進行中通信の中断と切断後の応答を両版で比較した試験は未確認で、これだけから動作差は確定できない。
- 報告（未検証）: 旧の共通送信とResult: transport-session.ts:227–251,624–633,722–728 は認可後に送信し、失敗時のinvalidate指定に応じてsessionを破棄する。通常のResult呼出元は task-transport-http.ts:934–942。旧 message-authorization.test.ts:195–220 は合成channelの明示拒否と例外による保持・破棄を検査し、既存成功記録がある。RustのResult送信先と同一条件の試験実行記録は未照合。
- 報告（未検証）: 旧の他の公開操作には acceptMessage／receive、acceptResult／receiveResult、sendCliAvailabilityReport、sendEvent、sendArtifact、sendGitOperationReport、reauthenticate、closeがある（transport-session.ts:556–805）。それぞれの通常起動からの到達性、Rust対応行と試験入力・応答は未完了。独立APIや試験用呼出しを通常機能とは数えていない。

## Follow-up

- 未照合の公開操作について、旧通常起動からの呼出連鎖、Rustの対応処理、既存試験の入力・応答と実行記録を操作別に確認する。
- 切断中の進行中HTTP、送信失敗時のsession保持・破棄、heartbeat／leaseの応答条件について、両版の同一条件の既存証拠を確認する。
