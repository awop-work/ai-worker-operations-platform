# review-installed-conversation-lifecycle-dec03aa 実行Summary

- Task: review-installed-conversation-lifecycle-dec03aa
- Worker: slot-1
- Attempt: 3813fe33-673a-4ba3-976f-11691c715d2b
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T07:49:17.471Z

## 実行結果

固定版の旧SupervisorとRust Hostを比較した。旧版の通常配送では命令処理が直列化され、停止用Adapterは生成されるが、Hostの停止経路には接続されていない。RustのHost内部の予約・停止結果は確認できたが、通常配布の呼出元が読取範囲外のため、通常経路での停止と二重開始の比較は完了できない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 84ab9b8^{commit} / f25d5bc^{commit}: 両固定Commitがローカルに存在することを確認。テストは実行せず、固定版ソースと指定文書を読み取った。

## Findings

- 報告（未検証）: 観測・旧通常経路: 84ab9b8のsrc/runtime/remote-cancel-production-host.ts:930は選択済みProviderからinstalled supervisorと実行root別AdapterのFactoryを構成する。同:972のavailability wrapperはrespondだけを公開し、src/runtime/runner-conversation-production-host.ts:164はそれを会話Supervisorへ渡す。src/runtime/main.ts:759-781の終了処理はtransportのAbortSignalを中断して完了を待つが、installed supervisorのstopは呼ばない。transportも実行中のreceiveCommandAndSendをawaitしており、signalをその呼出へ渡さない（src/transport/conversation-transport-http.ts:542-585）。したがってFactory自体は通常構成に接続されている一方、そのstop口は通常Hostの終了経路に接続されていない。
- 報告（未検証）: 観測・旧の二重呼出: src/runtime/runner-conversation.ts:848-856,863-867は命令処理をPromiseキューで直列化する。後続命令は先行命令の処理終了後にJournalを確認し、同一命令の保存済み結果を再利用する。異なる命令はその後に実行される。直接installed supervisorのrespondを重ねる場合は、登録・binding再確認の後、activeAdapterが存在すれば例外となりAdapterを呼ばない（runner-conversation-production-host.ts:267-315）。上位Supervisorはこの例外をRUNNER_UNAVAILABLEの安全停止に変換する（runner-conversation.ts:1119-1130）。
- 報告（未検証）: 観測・旧の停止と後続処理: installed supervisorのstopはgenerationを進め、稼働中Adapterまたは基本Adapterのstopを呼ぶ。登録待ち中なら、後続のgeneration検査で実行を拒否する。Adapter応答後は受付・承認系でgenerationと登録を再確認し、失敗すれば例外を返す。activeAdapterはfinallyで解放される（runner-conversation-production-host.ts:263-265,308-309,329-348）。Adapter単体では重複startにSAFE_STOPPED/RUNNER_UNAVAILABLEを返し、stopは実行を中断してsettledを待つ（src/runtime/cli-adapters/local-cli-adapter.ts:837-884,915-921）。通常配送のHost停止からこのstopに到達する証拠とは区別する必要がある。
- 報告（未検証）: 試験根拠・旧: tests/unit/installed-conversation-cli-supervisor.test.ts:89-98は登録待ち中のstop後にAdapterが呼ばれないことを検証する。同:105-159はAdapterのcontextProvider待機中に2件目のrespondが拒否され、stop後に先行応答がSAFE_STOPPEDになることを検証する。これは実際のCLI応答中や通常Hostの停止経路の試験ではない。同:188-213はinspect準備待ち中の重複とstopを検証する。tests/unit/awop-09-21-c3-runner-conversation-host.test.ts:122-146はHost.startの再呼出でtransportが1回だけ開始されること、同:165-206は処理終了後の保存済み命令の再送を検証する。これらは稼働中の会話の二重開始や終了直後の新規命令の試験ではない。
- 報告（未検証）: 観測・Rust Host: f25d5bcのcrates/awop-runner/src/conversation/host.rs:260-319は登録・bindingを再確認し、同:361-403はprepare後にJournalを予約する。同一命令がPendingならProcessStoppedを返し、Replayなら保存済み結果を検証する。新規命令はcancelled AtomicBoolをexecute_conversationに渡す（同:414-463）。安全に停止できた場合はSAFE_STOPPED/RUNNER_UNAVAILABLEに変換し、出力結果はJournalへ保存するが、停止確認不能のReleaseBlockerは安全停止に変換せず、関連workspaceを保持する（同:147-160,464-493）。JournalのPendingとReplayの単体試験はconversation/journal.rs:177-213にある。
- 報告（未検証）: 観測・Rust通常経路の限界: crates/awop-runner/src/main.rs:428-456は会話CLIをruntime::status::query_conversationへ渡すが、その実装と通常サービスの会話配送・キャンセル所有者は指定read_scope外である。指定文書docs/migrations/rust/2026-11-30-parity/runner-conversation-result-replay.mdは通常配送の結果送信分岐を参照し、保存済み結果再送の比較を報告するが、停止中または2件目の開始時の呼出を証明しない。よってRustの通常配布でHostのcancelledがどの操作から設定され、二重開始が直列化・拒否・並行実行のどれになるかは未確認。
- 報告（未検証）: 提案: 旧版のFactory生成とstop未接続を別の事実として扱い、Rustの配布サービス側の会話配送、停止・起動管理、対応試験を追加の読取範囲として確認する。待機中、Adapter実行中、終了直後をそれぞれ通常呼出元から追い、結果送信と次の命令の処理まで確認する。

## Follow-up

- Rustの通常配布経路を比較するため、f25d5bcのcrates/awop-runner/src/runtime内の会話配送・サービス起動停止・CLI状態処理と、その対応試験を読取範囲に追加してください。
