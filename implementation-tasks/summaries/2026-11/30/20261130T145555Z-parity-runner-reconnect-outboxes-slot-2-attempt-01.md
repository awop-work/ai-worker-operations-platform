# parity-runner-reconnect-outboxes 実行Summary

- Task: parity-runner-reconnect-outboxes
- Worker: slot-2
- Attempt: ae494ed8-7281-46d9-9f38-0a57427f9ae4
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T14:55:55.512Z

## 実行結果

指定コミットの読み取り比較では、同一restore generationでsessionだけが変わった場合、旧版・配布版とも旧sessionに結び付いたタスクresultとheartbeatをそのまま再送できないことを確認した。eventとartifactは確認できた経路を下記に示すが、4種別の全記録について再送有無を確定する証拠は得られなかった。

## 変更Path

- なし

## 検証

- git rev-parse 84ab9b8 f25d5bc、指定read scopeに対するgit ls-tree・git grep・git show: 指定版のコミット現物を読み取り比較した。テストや実装は実行していない。

## Findings

- 報告（未検証）: 観測事実 — result: 旧84ab9b8のタスクclaim loopはclaimの結果を送信し、失敗時はpollまたはrecoveryへ戻る（src/transport/task-transport-http.ts:903、:934）。タスクJournalの通常replayはexecutionId・sessionId・restoreGenerationの一致を要求する（src/journal/operation-journal-contract.ts:670）。配布f25d5bcも保存済みresultの送信に、commandのsessionと現在sessionの一致およびJournalの完全一致replayを要求する（crates/awop-runner/src/runtime/result.rs:120、:153、crates/awop-runner/src/state/journal.rs:117、:411）。したがって旧sessionのタスクresult記録は、新sessionへそのまま再送されない。
- 報告（未検証）: 観測事実 — event: 旧版のWAITING eventは未送達時に再試行ループがあり、保存されたclaimとsessionのID一致を要求して送る。workflow由来の場合はsourceとclaim・sessionの照合も必要である（src/runtime/cli-task-coordinator-state.ts:436、:751）。保存状態が新sessionにどう移行するかを含む全条件は確認できず、session変更後に再送されるWAITING記録の範囲は確定できない。配布版の指定範囲ではWAITING eventの送信・再送経路を確認できなかったが、検索だけでは全eventの不在を証明できない。
- 報告（未検証）: 観測事実 — artifact: 旧版transportは旧sessionのmessageを拒否し、送信時にSecret scan compositionを呼ぶ（src/transport/transport-session.ts:353、:738）。compositionの実体は指定read scope外のため、再接続後の記録再送を確定できない。配布版のinstalled artifactはメモリ内ReceiptHistoryを使い、同一identityのPriorUnknownは観測で未送達と確定した場合にのみ再送へ進む。現在session・承認・task leaseの確認も必要である（crates/awop-runner/src/runtime/installed_artifact.rs:42、:134、crates/awop-runner/src/artifacts/send.rs:67、:204）。自動再送起点と観測結果の全条件は未確定。
- 報告（未検証）: 観測事実 — heartbeat: 旧版は送信ごとに現在sessionのheartbeatを生成し、遅れた期限は再生せず、session変更時に旧leaseを失効させる（src/transport/transport-session.ts:655、src/transport/heartbeat-lease.ts:261、:292）。配布版も新規operation IDでheartbeatを生成し、期限を飛ばして新規送信し、session変更時に旧leaseを失効させる（crates/awop-runner/src/transport/message.rs:1091、crates/awop-runner/src/transport/heartbeat.rs:106、:197）。未送達の旧heartbeat記録そのものは再送されない。
- 報告（未検証）: 未解決 — 旧版artifact compositionおよび再接続状態遷移の一部は指定read scope外にある。仕様・受入条件の正本については具体的な対象文書が指定されておらず、今回の結論はコード現物の観測に限る。Finalizerと会話は調査対象から除外した。

## Follow-up

- 4種別の全記録を確定するには、旧版artifact compositionと再接続状態遷移の実装を含むread scope、および対象要件文書を指定する必要がある。
