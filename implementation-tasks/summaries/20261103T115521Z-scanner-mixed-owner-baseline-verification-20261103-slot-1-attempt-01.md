# scanner-mixed-owner-baseline-verification-20261103 実行Summary

- Task: scanner-mixed-owner-baseline-verification-20261103
- Worker: slot-1
- Attempt: 15ce6dfe-f9a6-402e-a963-22439c6ba97b
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-03T11:55:21.371Z

## 実行結果

完全ラップされた混在 Scanner の再現結果は、指定シナリオでは HEAD と現行ソースで同じだった。両版とも scanAndSend の転送先 B が検査・認可し、A の検出器と認可 Gate は呼ばれなかった。この観測に限れば、新たなリファクタリング回帰ではなく HEAD にも存在する。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 7ca261cbe1279c317f675046edb637a188f043cc。既存の広範な未コミット差分を確認し、保持した。
- shasum -a 256 src/artifacts/artifact-secret-scanner.ts src/artifacts/artifact-secret-send-retry.ts src/artifacts/artifact-secret-send-retry-support.ts: 現行ソースは指定値と一致。順に 6f8b4968bf0cb204b0fef13625563c45103f11ff65555dd362f43b443c93f845、b633d11c7cc71bd3b6a72b47704e9835f53781aacb183deb1ef833c11d95edcb、29fe182815f3fd943fccbb52657192ca5b6d779834047eb1c18aeadfc810a2ce。
- node [local path omitted] [local path omitted] HEAD の一時スナップショットで、A の検出器は送信を DETECTED として阻止。混在アダプターでは B の検出器が実行され、指定本文・metadata が送信スタブに渡り SENT/PASSED。模擬 Queue の拒否側 A または B を選んだ対照では BLOCKED/FAILED、送信なし。
- node [local path omitted] [local path omitted] 検出・送信・模擬 Queue 拒否の結果は HEAD と同じ。
- node [local path omitted] [local path omitted] 実 Queue とローカル Gate の fixture で、A の拒否は BLOCKED/FAILED、B の許可は B の検出後に SENT/PASSED、B の拒否は BLOCKED/FAILED。混在経路で A の Gate は呼ばれなかった。
- node [local path omitted] [local path omitted] 認可と送信の結果は HEAD と同じ。B の許可 Gate は HEAD の1回に対し現行版では3回呼ばれた。

## Findings

- 報告（未検証）: 送信スタブが受け取った本文は fixture-exact-body、metadata は {"label":"fixture-metadata"}。外部への送信は行っていない。
- 報告（未検証）: HEAD の Scanner／retry／support の SHA-256 は順に b0cc43f6ce72b2408ee1d385184168949352154c228481097f5d28a99d39e571、c5993f804d57aaeed2b40663b5e0fbcc96a9d9797649c56d42b09a3b35030cca、5503006e29279720cef24351873e4eb2862b87cba4ec1a41fd6dbad0bec0caf2。
- 報告（未検証）: 一時スナップショットは実行のため import 拡張子を変更した。HEAD が依存する read scope 外の tagged-error は読み取らず、一時的な最小互換スタブを使用したため、HEAD のエラー型実装そのものは検証していない。
- 報告（未検証）: 本番構成は createInstalledDefaultTaskServiceOptions 内で、選択された executionSlotsQueue を使って Scanner を生成し、その Scanner を composition に直接渡す。指定された読み取り範囲では、信頼できないユーザーが混在アダプターを供給できる実経路は確認できなかった。範囲外を含む全経路の不存在は断定できない。

## Follow-up

- なし
