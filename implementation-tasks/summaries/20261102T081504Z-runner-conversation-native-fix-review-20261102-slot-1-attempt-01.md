# runner-conversation-native-fix-review-20261102 実行Summary

- Task: runner-conversation-native-fix-review-20261102
- Worker: slot-1
- Attempt: d6561960-3b11-4915-8447-dbf322224092
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-02T08:15:04.928Z

## 実行結果

未適用パッチを読み取り専用でレビューし、エラー分類の到達性に関する2件の回帰を確認した。Journalや再試行処理の変更による追加の具体的な回帰は確認できなかった。

## 変更Path

- なし

## 検証

- 静的レビュー: 指定パッチ、Runnerのsrc・tests、対象requirementsを照合: 完了。パッチは適用せず、テストや実装は実行していない。

## Findings

- 報告（未検証）: [P2] 新しいエラーコード取得関数をruntime入口から公開する — src/runtime/main.ts:383。パッチは既存のRunnerConversationErrorとisRunnerConversationErrorのexportを削除する一方、代替のgetRunnerConversationErrorCodeをexportしない。runtime入口から公開されるSupervisorやJournalの呼び出し元は、新しいnative Errorにcodeプロパティがないため、STALE_SESSION、JOURNAL_UNAVAILABLE、TRANSPORT_FAILEDなどをその入口だけでは判別できなくなる。既存の直接import利用者も移行が必要となる。
- 報告（未検証）: [P2] Production Hostの入力エラーも分類可能にする — src/runtime/runner-conversation-production-host.ts:135。パッチはHost自身の入力検証で未登録のnew Errorを投げるため、同じ無効入力でもHostの検証で失敗した場合はgetRunnerConversationErrorCodeがundefinedを返し、Supervisor側で失敗した場合はINVALID_INPUTを返す。現在はどちらもINVALID_INPUTである。Host経由の利用者が入力不正と不明な障害を区別できるよう、Host発行分にも同じ信頼できる分類を適用する必要がある。
- 報告（未検証）: 観察: productionの生成経路はsrc/runtime/remote-cancel-production-host.ts:1143からProduction Hostへ入り、Hostはsrc/runtime/runner-conversation-production-host.ts:176でreceiveCommandAndSendをtransportに渡す。CLI経路はsrc/runtime/cli.ts:143、175からstartFromCliを呼ぶ。runtime入口はsrc/runtime/main.ts:379でSupervisor、Journal、エラーAPIを再exportする。Runner conversation固有の本番コードのcode消費者はsrc/runtime/runner-conversation.ts:605のsafeStopReasonForDeliveryErrorで、receiveCommandAndSendとstartFromCliの配送失敗をSTALE_SESSIONかRUNNER_UNAVAILABLEに写像する。HTTP transportの独自エラーコード消費はsrc/transport/conversation-transport-http.ts:546にあり、別のエラー体系である。
- 報告（未検証）: 観察: sendResultは送信前後にRunner ID、Session ID、restore generationを検査し、transportからの例外はTRANSPORT_FAILEDへ包む。パッチ後も自ら発行したSTALE_SESSIONだけをRUNNER_SESSION_STALEに写像し、偽装された外部Errorのcodeを信用しない。transport側の例外は従来も包まれるため、そのorigin由来のstale codeを直接伝播しない点は今回の新規回帰とは判定しなかった。
- 報告（未検証）: 観察: src/runtime/runner-conversation.ts:941、990、1031、1221ではJournalの読取、未完了予約の安全停止、予約、結果保存を行う。src/transport/conversation-transport-http.ts:538では完了済み結果を同一identityで再送し、AI呼び出しを再実行しない。これらはrequirements/05-local-runner.md:143の古い更新の拒否と重複防止、requirements/03-request-contract.md:80の通信失敗時に完了とみなさない要件に関係する。requirements/05-local-runner.md:153は切断時の判断待ち停止と安全な理由を要求する。
- 報告（未検証）: 提案する最小検証: runtime入口から新アクセサをimportし、実際のSTALE_SESSION、JOURNAL_UNAVAILABLE、TRANSPORT_FAILEDを分類する型検査と単体テストを追加する。Production Hostの無効options・transportとSupervisor側の無効入力を同じINVALID_INPUTとして確認する。外部がcodeを偽装したErrorはunknown扱いとし、秘密を含む外部メッセージが結果へ出ないことを確認する。
- 報告（未検証）: 提案する回帰検証: tests/unit/awop-09-21-c3-runner-conversation.test.tsの既存の未完了予約、Journal障害、Session切替、配送後のSession変更、秘密検査を実行し、tests/unit/awop-09-21-c3-runner-conversation-host.test.tsの永続Journal再接続と組み合わせる。配送失敗後の再送では結果identityを維持し、Supervisor呼び出しが増えないことを確認する。Integration Testは存在のみでは実行済みと扱わない。

## Follow-up

- なし
