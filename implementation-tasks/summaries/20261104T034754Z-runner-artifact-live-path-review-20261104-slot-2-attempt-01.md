# runner-artifact-live-path-review-20261104 実行Summary

- Task: runner-artifact-live-path-review-20261104
- Worker: slot-2
- Attempt: b0c0bba4-47c7-4b89-8f2c-f91b2202495d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-04T03:47:54.307Z

## 実行結果

静的レビューでは、自動送信の実HTTP経路で送信結果不明を再試行可能と誤分類する問題と、手動Previewで未送信が確定した失敗を再試行できなくなる回帰を確認した。受信側の実装と実接続は指定範囲・制約により検証できず、最終受入判断は未完了。

## 変更Path

- なし

## 検証

- 指定範囲の現行ソース、HEADとの差分、要件、AWOP-09-09-R3、先行Summary、対象Unit Testの静的確認: 実施。HEADは7ca261cbe1279c317f675046edb637a188f043cc。テスト、ネットワーク、実ソケット、DB、ブラウザーは契約に従い未使用。

## Findings

- 報告（未検証）: [P1] 実HTTP送信で応答喪失を未送信として再試行する。src/transport/task-transport-http.ts:1080、:1100、:1148はfetchのタイムアウト・例外をUNAVAILABLEに変換し、isSessionFailureCodeがfalseを返すためinvalidateSession=falseを返す。src/transport/transport-session.ts:752、src/artifacts/artifact-secret-send-retry.ts:422はこれを再試行可能と扱う。サーバーが保存した後に応答が失われると同じ呼び出し内で再送され、完了・不確定状態も残らない。HEADにも送信例外を再試行する既存の限界はあったが、今回の送信不確定対策は実production channelではその経路を塞いでいない。セッション失効要否と配送の確実性を混同せず、送信開始前に確定した失敗と結果不明を区別し、実HTTP adapterを通した応答喪失と再接続後の回帰検証が必要。受信側の重複排除は未確認のため、実際の重複保存までは断定しない。
- 報告（未検証）: [P2] 手動Previewの送信先がscan中に消失すると、未送信と分かっていても同じArtifactの再試行が永久に拒否される。src/artifacts/artifact-preview-share.ts:783、:966で送信関数不在を検出して例外化し、src/artifacts/artifact-secret-composition.ts:349は汎用sendArtifactへ渡す。src/artifacts/artifact-secret-send-retry.ts:291、:479はこの例外を不確定として記録する。HEADではcallback例外後の再試行が可能だった。送信関数を呼び出していない場合に限り信頼できる未送信結果を伝え、送信実行後の例外は不確定のまま維持する必要がある。tests/unit/awop-09-09-secret-scanner-composition.test.ts:328は現状の拒否を記述しており、送信先復旧後に成功する回帰を検出しない。
- 報告（未検証）: 確認した事実: src/artifacts/artifact-secret-send-retry.ts:92、:262、:353、:609、:687は同一Retryインスタンス内でArtifact単位の所有権を使う。保存候補からIDを解決して再検査前に取得し、別Artifactには別キーを使う。src/artifacts/artifact-secret-redaction.ts:592、:681は正規Redactionを通る転送・bind adapterを観測する。対象テストには同一Artifactと別Artifactの並行性、adapter、候補経路、証明改変、認可と不確定状態のケースが記述されているが、実行していない。
- 報告（未検証）: 確認した事実: src/runtime/remote-cancel-production-host.ts:834はCompositionとScannerを作り、同じCompositionをTransport Sessionへ渡す。src/artifacts/artifact-secret-composition.ts:439はCompositionごとにRetryを作る。src/transport/transport-session.ts:464の再接続は同じSessionオブジェクト内で行われるため、通常の再接続自体はRetryを作り直さない。別Compositionやプロセス再起動ではsrc/artifacts/artifact-secret-send-retry.ts:92のMapが失われるが、HEADもcompletionとlockをインスタンス内に保持していたため、これは今回新たに生じた回帰とは確認できない。
- 報告（未検証）: 要件の解釈: requirements/05-local-runner.md:143は再送された同じ指示・結果の重複処理防止を要求し、requirements/09-interface-and-artifacts.md:117はControl ServerからRunnerへの操作IDの不変性を定める。AWOP-09-09-R3は同一Artifactのserial ownershipと成功送信の重複防止を要求するが、Runner側の再起動を越える不確定状態の永続化方式までは指定していない。src/transport/transport-session-artifact.ts:148は既存envelopeを送るためoperationIdを保持するものの、Control Server受信側の重複排除と再起動後の復旧は指定読取範囲外で未確認。永続化を唯一の修正として指定する根拠はない。
- 報告（未検証）: 保守性: 先行レビューの完了証明の重複検証は、現在のsendCandidateではsrc/artifacts/artifact-secret-send-retry.ts:612付近の一箇所に整理されている。再検査経路は保存候補・返却候補・Scanner証明を異なる信頼境界で照合しており、確認した範囲では単なる重複と断定しない。ファイルサイズだけを理由とする分割は推奨しない。

## Follow-up

- 実HTTP channelを使い、サーバー処理後の応答喪失、送信前の既知の失敗、再接続後の挙動を検証する。
- 手動Previewで送信先が検査中に消失し、その後復旧するケースを実Compositionで検証する。
- 許可された最終検証環境で受信側の操作ID・Artifact IDの冪等性、実接続、再起動後の復旧、関連Integration TestとCI実行状況を確認する。
