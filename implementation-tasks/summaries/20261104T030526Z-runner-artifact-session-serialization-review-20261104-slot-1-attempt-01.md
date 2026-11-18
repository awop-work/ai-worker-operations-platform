# runner-artifact-session-serialization-review-20261104 実行Summary

- Task: runner-artifact-session-serialization-review-20261104
- Worker: slot-1
- Attempt: 9aad07bd-20e7-45f1-8ccf-c04717016b4e
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-04T03:05:26.523Z

## 実行結果

静的レビューの結果、送信結果が不明な場合の再送防止と、既存Redaction wrapperの互換性に欠陥があります。先行指摘の、Scanner応答不正後の候補経路と候補ID再検査の直列化は、同じRetryインスタンス内では改善されています。

## 変更Path

- なし

## 検証

- 指定範囲の要件、正式Ticket、先行Summary、実装、差分、対象Unit Testの静的確認: 実施。テスト、ネットワーク、実ソケット、DB、ブラウザーは契約に従い未使用。

## Findings

- 報告（未検証）: [P1] 送信結果が不明でも再送可能です。src/artifacts/artifact-secret-send-retry.ts:270-288は送信例外をinvalidateSession=trueに分類しますが、同ファイル:395-403、:824-826では成功応答だけをdeliveredとし、:855-866の不確定状態への記録もdelivered後に限ります。受信側が処理した後に接続が切れてchannel.sendが例外になると、src/transport/transport-session.ts:227-241、:750-766はSessionを退役しますが、Artifactの不確定状態は残りません。再接続後のsendArtifact、sendCandidate、rescanAndSendは同じArtifactを再送できます。非outcomeの候補送信では例外後に同一呼び出し内で再試行もします。明示的に未送信と判明した失敗と結果不明を区別し、結果不明を両候補経路から参照できる状態として保持する必要があります。対象テスト: tests/unit/awop-09-09-secret-scanner-retry.test.ts:1930はコールバック成功後のScanner応答不正を扱い、送信側が処理後に例外を返すケースを扱っていません。
- 報告（未検証）: [P2] 既存のRedaction転送wrapperやadapterは、正規の候補でも再検査前に拒否されます。src/artifacts/artifact-secret-redaction.ts:582-588、:721は本体のrescan関数だけをWeakMapに登録し、src/artifacts/artifact-secret-send-retry-support.ts:309-315は渡された関数そのものからIDを解決します。そのため { rescan: (...args) => redaction.rescan(...args) } やbind済み関数では、src/artifacts/artifact-secret-send-retry.ts:643-647がREDACTION_REQUIREDを返します。変更前のHEADはrescanを持つportを受け付けて呼び出しており、現行の公開型もrescanを中心とする契約です。任意の入力IDを信用せずに保存元からArtifact IDを取得できる明示的な能力を設計し、従来の正当なwrapperと不正なidentityを回帰確認してください。確認したproduction hostはsrc/runtime/remote-cancel-production-host.ts:834-846でRedactionを構成しておらず、指定範囲内でこのwrapperを使うproduction callerは確認できませんでした。
- 報告（未検証）: [P3] src/artifacts/artifact-secret-send-retry.ts:586-600は完了済みPASSED候補の同じ証明検証を、completedResultForの前後で繰り返します。失敗時の認可・結果順序を維持しつつ判定を一箇所に整理すると、証明条件の変更漏れを減らせます。所有権キーと候補状態の分岐は先行指摘後に整理されており、ファイルサイズだけを根拠とする分割は提案しません。
- 報告（未検証）: 確認した事実: src/artifacts/artifact-secret-send-retry.ts:583-605、:643-651、:675-747は同じRetryインスタンス内でArtifact IDによる所有権を取得し、候補IDをRedactionの保存候補から解決した後、再検査結果のIDを再照合します。完了・不確定状態は候補送信前に確認され、完了時は保存済みScanner証明と認可・payloadを照合します。tests/unit/awop-09-09-secret-scanner-retry.test.ts:1930-2016にはScanner応答不正、転送先Scannerの変更、同一Artifactと別Artifactの並行処理のケースがあります。
- 報告（未検証）: 確認した範囲では所有権はArtifact単位で一度取得され、候補再検査中に別のArtifactロックを取得しないため、この経路にロック順序による循環待ちは見つかりませんでした。tests/unit/awop-09-09-secret-scanner-retry.test.ts:1984-2016は別Artifactが進行することを記述しています。
- 報告（未検証）: 状態とロックはsrc/artifacts/artifact-secret-send-retry.ts:90-96のインスタンス内Mapです。別Retryインスタンス間やプロセス再起動後の重複防止は、この実装だけでは保証されません。指定範囲で確認したproduction経路はCompositionからTransport Sessionへ渡す構成ですが、受信側の冪等性や再起動後の復旧は検証できていません。

## Follow-up

- 送信後の応答喪失を模擬し、再接続後の直接送信と両候補経路で送信回数が増えないことを確認してください。非outcome callbackの例外も対象にしてください。
- Redaction wrapper、bind済みメソッド、正規の保存候補、不正なIDを対象に、直列化と互換性を両立する回帰テストを追加してください。
- 許可された統合環境で実ソケット切断、Session退役、受信側の冪等性、再起動後の状態を確認してください。
