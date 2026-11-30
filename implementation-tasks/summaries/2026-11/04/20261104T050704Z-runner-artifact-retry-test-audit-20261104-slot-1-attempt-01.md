# runner-artifact-retry-test-audit-20261104 実行Summary

- Task: runner-artifact-retry-test-audit-20261104
- Worker: slot-1
- Attempt: 9585bf38-bb92-412c-8e3d-76b31c0fb8a6
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-04T05:07:04.621Z

## 実行結果

指定範囲を読み取り専用で監査し、HEADからの変更と現行実装を照合した。配送不明と明示的な未送信は両Scanner経路で検証されている一方、復旧と並行実行に具体的なカバレッジ不足がある。

## 変更Path

- なし

## 検証

- git diff HEAD -- tests/unit/awop-09-09-secret-scanner-retry.test.ts、およびHEAD・現行テスト、指定要件、Ticket、実装の読み取り: 実施。制約に従いテストや実装は実行していない。

## Findings

- 報告（未検証）: [P2] 明示的なnot-sentの試行上限到達後、同一Retryインスタンスで後から復旧できることが未検証。tests/unit/awop-09-09-secret-scanner-retry.test.ts:177は同一呼び出し内の再試行成功、同:329と同:681は上限到達時の失敗だけを確認する。src/artifacts/artifact-secret-send-retry.ts:223は不確定状態を保存するため、明示的な未送信まで誤って不確定扱いする回帰を検出できない。両Scanner経路で上限到達後に同じArtifactを再送し、成功・完了と送信回数を確認するケースが必要。
- 報告（未検証）: [P2] 同一Artifactの並行テストで、後続workflowが送信完了後に余分なscanを行う回帰を検出できなくなった。HEADのtests/unit/awop-09-09-secret-scanner-retry.test.ts:325はImmediateQueueへの投入が1回であることを最終確認していた。現行同:527-542は送信中までのscan回数と送信回数を確認するが、完了後のscanCallsを確認せず、queue.callsは認可回数になっている。同:2245-2267は逐次重複のscan回数を確認するが並行ケースではない。Promise.all後にscanCallsと最大同時stage数を確認すると欠落を補える。
- 報告（未検証）: [P2] 配送状態省略のケースは両Scanner経路で直接再送を拒否するが、candidate経路への引き継ぎを確認していない。tests/unit/awop-09-09-secret-scanner-retry.test.ts:142-157に対し、同:2019-2045は例外、同:2049-2069は不正な結果からの不確定状態を全経路で確認する。省略されたdeliveryでもsendCandidateとrescanAndSendが同じArtifactを再送しないことを両Scanner経路で確認すべき。
- 報告（未検証）: HEADの変更された他の主要なアサーションは対応付けできた。scan失敗の再試行と完了は現行テスト同:258-292、送信順序と失敗時の未完了は同:295-355、偽造proof拒否は同:448-465、同一candidateの所有権と完了は同:591-632、異なるArtifactの並行性は同:2098-2135で確認する。candidateの最終scan回数はHEADの1回から現行同:630の2回へ変わったが、同:625と同:2098-2135は非重複と単一送信を確認している。
- 報告（未検証）: HEADのScanner入力例外型・codeの検証は、現行同:448-465でINVALID_INPUT結果と送信阻止へ置換された。HEADの設定エラー型・codeの検証は現行同:635-645でメッセージのみとなり、旧codeの保証は失われている。現行src/artifacts/artifact-secret-send-retry.ts:73-77も通常のErrorを送出しているため、旧codeが外部契約として必要かは指定資料から確定できない。
- 報告（未検証）: 認可・scopeの変更、失効、generation変更のケースは現行同:831-1135、同:1171-1311、同:1832-1886にある。candidate identity・proofは同:386-419、同:1958-1987、同:2098-2165、正当なforwarded adapterは同:1935-1955と同:2245-2267で確認している。別テストファイルやCIの実行状況は指定された読み取り範囲外のため、これらが不足を補うかは判断していない。

## Follow-up

- なし
