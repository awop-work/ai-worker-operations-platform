# runner-http-outcomes-final-review-20261104 実行Summary

- Task: runner-http-outcomes-final-review-20261104
- Worker: slot-1
- Attempt: d96c635c-1794-436d-ba5f-ff6e23908b1e
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-03T16:24:53.455Z

## 実行結果

読み取り専用の静的レビューで、artifact composition の実行時検証に移行漏れを1件確認しました。指定された6ファイルのSHA256は一致しました。テストは実行しておらず、全経路の安全性を保証するレビューは完了していません。

## 変更Path

- なし

## 検証

- shasum -a 256 対象6ファイル: TASK_CONTRACTの指定値とすべて一致。
- 対象差分、要件、直接テストの静的確認: 実施。テストやネットワーク操作は実行していない。

## Findings

- 報告（未検証）: 【指摘・中】src/transport/transport-session-guards.ts:81 の isArtifactSecretComposition は旧 sendArtifact メソッドだけを確認しますが、src/transport/transport-session.ts:773 は新しい sendArtifactWithOutcome を呼び出します。そのため旧契約だけを持つ設定が初期化時に受理され、artifact送信時に TypeError が捕捉されて ARTIFACT_SECRET_SCAN_REQUIRED になります。未検査送信にはなりませんが、設定不備の検出が遅れ、既存の旧契約実装では artifact 送信が失敗します。新契約をガードで検証し、旧メソッドのみの設定を拒否する直接テストが必要です。
- 報告（未検証）: 【観測】src/transport/task-transport-http.ts:297 および :930 では stale 本文を優先し、認証・stale・credential失敗を即時回復へ、一時障害を polling へ分類しています。src/transport/transport-session.ts:234 は不正な送信結果や予期しない例外を Session 退役側に倒します。関連Unit TestにはHTTP分類、通知、claim再接続、timeout、abortのケースがあります。
- 報告（未検証）: 【観測】src/transport/transport-session.ts:753 と src/artifacts/artifact-secret-send-retry.ts:358 は、snapshotとdigestの確認後にscanner発行のproofと認可を再確認して送信します。送信結果は例外のmetadataを読まずに伝搬します。確認した範囲で未検査送信やscanner owner迂回の新規回帰は確認できませんでした。
- 報告（未検証）: 【既存・未検証】src/transport/task-transport-http.ts:841 のsleepUntilは通常のタイマー完了時にabort listenerを削除しません。このコードはHEADにも存在するため今回の移行による回帰ではありません。長時間polling時の影響は実行検証していません。
- 報告（未検証）: 【品質・未確認】対象の大きなretry実装にはproof、認可、receipt、再試行の結合がありますが、全変更理由と独立した分割境界までは確認できていません。不要な旧経路についても全利用側を網羅できていないため、削除対象を断定していません。

## Follow-up

- composition guardの新契約検証と、旧メソッドのみの設定を含む直接テストを確認する。
- 読み取り専用制約を外さずに実行可能な環境で、対象Unit Testと型検査を行い、artifactの両scanner経路、送信失敗後のreceipt順序、Session通知を確認する。
