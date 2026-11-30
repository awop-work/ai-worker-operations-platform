# runner-conversation-native-classification-review-20261102 実行Summary

- Task: runner-conversation-native-classification-review-20261102
- Worker: slot-1
- Attempt: 0410ce3c-e99e-4342-a42d-943ebe149d78
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-02T08:17:51.238Z

## 実行結果

未適用パッチを読み取り専用でレビューした。runtime entry point と production host の分類経路はパッチ上で接続される。一方、既存の送信中の stale-session 例外は unavailable に変換される。指定された読取範囲外の正式 Ticket と外部利用者は確認できていない。

## 変更Path

- なし

## 検証

- git apply --check [local path omitted] 適用可能。パッチは適用していない。
- src、tests、requirements の静的検索と関連経路の確認: 実施。テスト実行は未実施。

## Findings

- 報告（未検証）: 既存の分類問題: src/runtime/runner-conversation.ts:1311 では transport が送信中に stale-session 例外を返しても catch が TRANSPORT_FAILED に置き換えるため、同ファイル:1405 と :1451 の呼び出し元では RUNNER_UNAVAILABLE になる。production HTTP transport は src/transport/conversation-transport-http.ts:515 で session の不一致を検出して独自の stale code を投げる。この問題はパッチ以前から存在し、パッチでも残る。送信中の session 更新時の分類を、秘密情報を含む例外本文に依存せず検証すべきである。
- 報告（未検証）: 観測した production 経路: src/runtime/remote-cancel-production-host.ts:1143 が host を生成し、src/runtime/runner-conversation-production-host.ts:150 が durable journal と supervisor を組み立てる。src/runtime/main.ts:799 と :817 は受信処理と host transport を起動し、src/runtime/cli.ts:143 と :175 は CLI から startFromCli を呼ぶ。host の別名と conversation の別名もそれぞれ production-host.ts:200、runner-conversation.ts:1478 にある。
- 報告（未検証）: Error-code 消費箇所: 指定された src 内では conversation code の内部消費は src/runtime/runner-conversation.ts:605 の stale 判定で、結果を受信時と CLI 時の安全停止理由に変換する。HTTP transport の RUNNER_CONVERSATION_HTTP_STALE_SESSION は別の error code であり、直接同一視できない。パッチは src/runtime/main.ts:380 の旧 factory／predicate export を getter に置換し、host 側で INVALID_INPUT を登録する。追加テストは runtime entry 経由の host 分類を確認するが、scope 外の利用者が旧 export や error.code に依存しているかは未確認。
- 報告（未検証）: 信頼境界: パッチの WeakMap は未登録の外部 Error の code 属性を信用せず、journal／transport の catch は固定メッセージへ置き換える。ただし recordRunnerConversationError は直接 module から export され、任意の Error の分類を登録・上書きできる。これは runtime entry には再 export されないが、module を直接 import できるコードまで登録を制限する仕組みではない。対象の信頼境界がそこまで必要かは未確定。
- 報告（未検証）: 維持すべき挙動: requirements/05-local-runner.md:143 は失効済み更新の拒否と指示・結果の重複処理防止、requirements/12-acceptance-scenarios.md:227 は restore 前 session と command の失効、requirements/09-interface-and-artifacts.md:208 と :224 は raw 出力の自動送信禁止と secret 検査失敗時の隔離を求める。src/runtime/runner-conversation.ts:941 は journal 読取失敗時に安全停止し、:966 以降は identity・restore generation・未完了予約を確認して再実行を防ぎ、保存済み結果を再検査する。
- 報告（未検証）: 最小限の追加検証案: runtime entry から INVALID_INPUT、JOURNAL_UNAVAILABLE、STALE_SESSION、TRANSPORT_FAILED を分類し、未登録 Error の偽 code と秘密を含む依存先例外を拒否する。送信前・送信中の session／restore generation 変更を実 transport を介して確認し、stale と一般 transport 失敗を区別する。失敗後の同一 command 再送で supervisor が二重実行されず、journal の既存 result が再検査されることも確認する。既存の tests/unit/awop-09-21-c3-runner-conversation.test.ts:238、:290、:343 と tests/integration/awop-09-21-c3-runner-conversation.test.ts:553、:609 が関連する。

## Follow-up

- 正式 Ticket・ADR と旧 runtime export の利用者は許可された読取範囲外のため、互換性要件と stale transport の期待分類をそれらと照合する必要がある。
