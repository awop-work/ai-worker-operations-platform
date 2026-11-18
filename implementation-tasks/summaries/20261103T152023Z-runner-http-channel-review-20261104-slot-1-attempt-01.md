# runner-http-channel-review-20261104 実行Summary

- Task: runner-http-channel-review-20261104
- Worker: slot-1
- Attempt: e1a5fd2c-3f8d-4bea-baa5-e5882099d222
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-03T15:20:23.342Z

## 実行結果

HTTP送信失敗からSession破棄・claim loopの再接続までを追跡した。最小の移行は、channelの送信結果にSession破棄要否を明示し、claimも失敗結果を返す構成である。現状の部分変更には、通常のHTTP失敗分類を変えた確定的な回帰は確認できなかったが、例外依存と未検証経路が残る。

## 変更Path

- なし

## 検証

- shasum -a 256 src/transport/task-transport-http.ts: 指定されたSHA256と一致。
- git diff および対象範囲の静的参照検索: 現在の部分差分、送信経路、直接の利用側と関連テストを確認。テストやネットワーク操作は実行していない。

## Findings

- 報告（未検証）: 【観測】src/transport/task-transport-http.ts:320-362では、応答本文のTASK_TRANSPORT_SESSION_STALEを優先し、401/403を認証失敗、408/425/429を除くその他の4xxを拒否、それ以外を利用不可に分類する。認証失敗、stale、credential unavailableだけがSession失敗である。この優先順位と分類は部分変更前と同じ。
- 報告（未検証）: 【観測】src/transport/task-transport-http.ts:1126-1167のchannelはHTTP結果からSession失敗時に自身を閉じた後、タグ付き例外を投げる。src/transport/transport-session.ts:233-237,621-836は8か所のsend失敗を分類し、Session失敗ならactive Sessionを退役して通知し、呼び出し元にはTRANSPORT_SEND_FAILEDを返す。通常のHTTP一時障害・拒否・不正応答ではSessionを維持する。artifact送信はスキャンcompositionを経由するため、同じ結果の伝搬を別途扱う必要がある。
- 報告（未検証）: 【観測】src/transport/task-transport-http.ts:959-980のclaim loopは、claim由来のタグ付きSession失敗、またはsendResult後などにcurrentSessionが無効になった場合にdisconnectとReconcilerを実行する。一時障害ではSessionを維持してpollする。claimのHTTP失敗はchannelだけを閉じるため、currentSessionだけを見てタグ付き例外分類を削除すると、最初の失敗時に再接続しなくなる。contextForSessionのstale、claim応答のidentity不一致も明示結果へ含める必要がある。
- 報告（未検証）: 【観測】src/runtime/remote-cancel-production-host.ts:1566-1568はreportInitialAnalysisProgressをproductionのreportProgressへ渡す。同メソッドはSession失敗でchannelを閉じるが、RunnerTransportSessionのactive Sessionを直接退役しない。次のclaimでstaleが検出されて回復する経路はあるが、progress失敗直後の通知・回復タイミングは未検証であり、今回の差分だけによる新規回帰とは断定できない。
- 報告（未検証）: 【提案】src/transport/transport-session-contract.tsのchannel.sendを成功または明示的な失敗結果に変更し、失敗には少なくともSessionを破棄すべきかを含める。src/transport/transport-session.tsの全送信経路はその結果を処理し、呼び出し元向けTRANSPORT_SEND_FAILEDを維持する。予期しないthrowは安全側でSessionを退役する。artifact callback内でも失敗結果を失わず、既存のスキャン失敗との区別を維持する。
- 報告（未検証）: 【提案】src/transport/task-transport-http.tsではclaimを成功値または固定failure codeの結果にし、claim loopがその結果から即座にrecoverするかpollを続けるかを決める。channelの事前検証で生じるstaleも結果として返す。connectとprogressは既存の呼び出し契約を維持するなら、固定メッセージの通常例外に変換できるが、例外メタデータで動作を判定しない。progressを結果契約に変える場合はproduction hostとreportProgress利用側も更新する必要がある。
- 報告（未検証）: 【直接利用側】必須のproduction変更候補はsrc/transport/task-transport-http.ts、src/transport/transport-session-contract.ts、src/transport/transport-session.ts。channel契約を全実装で必須の結果型にする場合、対象範囲内のテスト用channel実装も型に合わせる。直接HTTP channel.sendとclaimを使うtests/integration/awop-05-11-c2-task-transport.test.ts、tests/integration/awop-09-21-c12/cli-availability-report.test.ts、およびタグ付き例外をassertするtests/unit/awop-05-11-c2-task-transport.test.tsは更新対象。tests/integration/parent-cli-task-gate/parent-cli-production-entry.ts:254-264は削除対象の型ガードを診断に使用するため、固定の安全な診断へ変更が必要。tests/unit/awop-05-05-transport-session/fixtures.tsとtests/unit/awop-09-09-automatic-artifact-snapshot.test.tsの型付きchannelも契約変更時に更新する。
- 報告（未検証）: 【未検証】合成モックで401/403、stale本文、credential失敗、409、408/425/429、503、timeout、abort、送信前のstale、claim応答identity不一致を確認する必要がある。特にSession listener通知、claimの即時recover、sendResultとartifactの失敗、progressとclaimの競合、予期しない例外の安全側処理を検証する。既存のunit testには401、stale、503、一時claim失敗、timeoutの例があるが、この調査では実行していない。
- 報告（未検証）: 【仕様根拠】requirements/05-local-runner.mdの8.2、8.4、8.6は再接続後の安全な受領停止、新Session、失効済みRunnerや古いExecutionの更新拒否を要求する。調査対象の部分差分はHTTP分類を結果化したものの、タグ付き例外の除去は未完了である。

## Follow-up

- なし
