# port-runner-digest-normal-wires 実行Summary

- Task: port-runner-digest-normal-wires
- Worker: slot-2
- Attempt: 0fb7f214-99fc-435c-bba1-16efec633f97
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T14:17:25.349Z

## 実行結果

指定2版のRunner側の主要な通常HTTP経路を照合した。キー順の違いは、旧digestが参照するpayloadの直列化順を変える場合に互換性を失う具体的な条件になる。ただし、Finalizer結果とRemote Cancel結果の受信側での重複判定や署名検証は指定read scope外にあり、3群すべてについて旧署名付き再送の成否を断定できない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 84ab9b8^{commit}; git rev-parse --verify f25d5bc^{commit}: 両commitを確認した。実装・テストの実行や外部接続は行っていない。
- git show / git grep at 84ab9b8 and f25d5bc within the declared Runner read scope: 主要な送信、digest照合、replay、および関連fixtureを静的に確認した。全既存試験の照合は完了していない。

## Findings

- 報告（未検証）: 観測：タスクtransport命令は84ab9b8のsrc/transport/transport-session.ts:368-384でparse後のenvelopeをvalidateOperationIdentityResultに渡す。f25d5bcのcrates/awop-runner/src/transport/message.rs:1052-1066は元JSONからRawValueでenvelopeを取り出し、validate_operation_identityに渡す。Valueに変換してから再直列化する経路とは異なり、元のpayload順を検証に渡す設計である。旧src/transport/task-transport-http.ts:597-616は実行用localPayloadを構築し、別途digestを計算する。
- 報告（未検証）: 観測：タスク結果およびタスク取消し結果は、84ab9b8のsrc/transport/task-transport-http.ts:764-785でkind、任意のcheckpointReceipt、workflow、result、integrationConfirmationの順にpayloadを構築しdigestを計算する。通常送信は同ファイル:1114-1139で正規化してPOSTする。f25d5bcのcrates/awop-runner/src/transport/task_result.rs:270-327は結果のフィールド順を明示し、digest計算に使ったpayload文字列をenvelopeへ埋め戻す。crates/awop-runner/src/runtime/result.rs:163-178, 198-259は保存済み結果から同builderを使い、文字列を送る。
- 報告（未検証）: 判定：例えば旧タスク結果payloadの先頭が{"kind":"result","result":...}である場合、一般的なserde Valueのキー順でresultをkindより先に並べて旧digestを保持すれば、digest対象の文字列が変わるため照合が失敗する。順序変更後にdigestも再計算すれば内部整合は取れても、旧operation/resultのdigestと同一になる保証はない。外側envelopeだけの並べ替えから、payloadDigestの不一致は導けない。f25d5bcの明示的なpayload埋め戻しは、この条件を避ける意図を示すが、任意の旧永続結果との互換性を実証するものではない。
- 報告（未検証）: 観測：Finalizer命令は84ab9b8のsrc/transport/finalizer-transport.ts:77-83でparse済みcommandのdigestをenvelopeと比較し、src/runtime/finalizer-production-loop.ts:100でもcommandのdigestを計算する。f25d5bcのcrates/awop-runner/src/transport/finalizer/codec.rs:32-62は旧parserの順序でcommand文字列を組み立て、transport/finalizer.rs:123-159はそのdigestとjournal中の元command文字列のdigestを照合する。同codec.rs:239-245にはCOMMITの固定digest fixtureがあり、一般のValue順による置換ではこの照合を満たさない可能性を具体化している。
- 報告（未検証）: 観測：Finalizer結果の通常HTTP送信は、84ab9b8のsrc/cancel/remote-cancel-http.ts:564-589でcommandとresultを検証してrequestを作り、同:180-200でJSON.stringifyする。f25d5bcはcrates/awop-runner/src/transport/finalizer.rs:39-49でrequestを作り、transport/production.rs:566-578からHTTPへ渡し、transport/http.rs:148-165でserde_json::to_stringする。Runner側で照合するpayloadDigestは上記のcommand用であり、この結果body自体のdigest算出は確認した送信経路にはない。結果bodyの順序差だけで旧受信側の再送が拒否されるかは、この範囲からは判定できない。
- 報告（未検証）: 観測：Remote Cancel結果は84ab9b8のsrc/cancel/remote-cancel-http.ts:600以降から共通postのJSON.stringifyを使う。f25d5bcのcrates/awop-runner/src/transport/remote_cancel.rs:36-65は結果中のpayloadDigestをcommand中の同フィールドと値として比較し、transport/production.rs:519-531およびtransport/http.rs:148-165でValueを直列化して送る。このdigestが結果bodyそのもののキー順を表すとは確認できないため、結果bodyの順序差だけによる旧再送拒否は断定できない。
- 報告（未検証）: 既存fixtureの限界：f25d5bcのcrates/awop-runner/src/transport/message.rs:316以降および:562以降にはdurable replayと取消し結果再送の試験があるが、確認した箇所は旧HTTP bodyとのバイト比較を示していない。transport/finalizer/codec.rs:239-245の固定digestはFinalizer commandのCOMMIT例であり、Finalizer結果やRemote Cancel結果の旧署名付き再送fixtureではない。cancel/outbox.rs:419-443のraw再送fixtureはPost-Revert confirmationであり、Remote Cancel結果そのものの証拠にはできない。

## Follow-up

- 3群の全数判定には、指定read scope内の残る関連fixtureの網羅確認と、必要に応じて受信側のdigest・署名・重複判定の実装および旧署名付き再送fixtureを参照できる明示的なread scopeが必要。
