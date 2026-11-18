# protocol-conversation-error-boundary-design-20261105 実行Summary

- Task: protocol-conversation-error-boundary-design-20261105
- Worker: slot-2
- Attempt: 6d729684-5b54-45f7-a7c7-30a9617b73f3
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-05T01:37:10.487Z

## 実行結果

現行のエラー経路と移行上の制約を特定した。装飾済み Error を直接の built-in Error に置き換えるだけでは HTTP 応答が変わる。公開 parser の Proxy map 早期中断と予期しない例外の分類を同時に維持する、十分に検証可能な最小移行案は未確定。

## 変更Path

- なし

## 検証

- 指定 read scope のソース、テスト、要件、対象スキルの読み取りと参照検索: 実施。コード変更、テスト実行、外部接続は行っていない。

## Findings

- 報告（未検証）: 観察: protocol/runner-api/runner-conversation-contract.ts:413-442 の factory は固定 message の Error に name と code を付け、runnerConversationFailure が throw する。公開 export は runner-api/runner-protocol-contract.ts:289 と runner-api/index.ts:13 を経由する。factory への production 参照として control-plane/src/control-server/request/request-conversation-contract.ts:94-99 に型と wrapper があるが、指定範囲内でその wrapper の呼び出しは見つからなかった。
- 報告（未検証）: 観察: Protocol の command、result、command 対応 result、delivery、response parser は同じ failure 経路を共有する。validateRunnerConversationResult と validateRunnerConversationResultForCommand は任意の例外を INVALID_FORMAT に変換する一方、対応する parse 関数は直接例外を伝播し、別途 outcome の code、field、cause を扱う（runner-api/runner-conversation-contract.ts:1448-1616, 1670-1738, 1822-1937）。serializer は全例外を共通 failure に変換する（同:1939-1985）。
- 報告（未検証）: 観察: control-plane/src/app/api/runner/v1/conversation/delivery/route.ts:30,50 と route-support.ts:24-65 では、code RUNNER_CONVERSATION_CONTRACT_INVALID が HTTP 400 の同名 error に、それ以外の未分類例外が HTTP 503 の REQUEST_CONVERSATION_TRANSPORT_UNAVAILABLE に対応する。通常の不正入力を built-in Error に変えるだけでは 400 が 503 に変わる。restoreGeneration の既存 built-in Error や JSON parse 等の未分類例外も同じ扱いにまとめると、既存の分類を変え得る。
- 報告（未検証）: 観察: send/route.ts:12-13 は parser と JSON parse の例外を既に一律 400 REQUEST_CONVERSATION_TRANSPORT_INPUT_INVALID にする。control-plane/src/control-server/runner-transport/request-conversation-transport.ts:409-430,621-653 は result と照合の例外を別々に扱い、照合失敗は RESULT_MISMATCH へ変換する。request/request-plan-control.ts:2391-2394,2445-2447 もそれぞれ INPUT_INVALID と STALE に変換する。これらの既存 catch を機械的に書き換える必要はない。
- 報告（未検証）: 観察: Runner の production caller は src/runtime/runner-conversation.ts、request-intake-conversation.ts、specification-intent-review-wire.ts と src/transport/conversation-transport-http.ts に存在する。後者:294-303,516-518,560-562 は例外を INVALID_RESPONSE に変換し、:309-323 は HTTP status を独自 failure code に対応付ける。指定された Runner の src/tests に factory 名またはその code の参照は見つからなかった。Protocol の tests/runner-protocol-contract.test.ts:1296-1347 は旧 Error の name や Proxy の例外境界を直接検証するテストであり、production caller ではない。
- 報告（未検証）: 観察: runner-api/runner-conversation-contract.ts:660-685 は Proxy が提供する map を呼び、その callback で不正な choice が例外を投げる。tests/runner-protocol-contract.test.ts:900 の回帰テストはその map の後続処理が中断されることを検証する。単に callback に failure outcome を返しても、独自 map が戻り値を無視できるため同じ振る舞いにはならない。descriptor trap 等の例外の伝播や検証順序も同テスト:1288-1347 が区別する。
- 報告（未検証）: 提案: まず Protocol の通常拒否、他の validator が返す詳細 failure、予期しない例外、serializer の変換を入口ごとに固定し、Control Plane delivery の 400／503 と send の 400 を既存テストで確認する。その上で protocol/runner-api/runner-conversation-contract.ts と公開 export、関連する tests/runner-protocol-contract.test.ts を対象に、直接 throw と必要な outcome の境界を設計する。旧 constructor の公開互換性は依頼により破壊可能だが、consumer 移行と package version は別途決める。
- 報告（未検証）: 提案: 接続先の最小候補は control-plane/src/control-server/request/request-conversation-contract.ts の旧型・wrapper 整理と、delivery/route.ts の入力分類、および既存の会話 transport／route テストである。Runner は現在のコード参照調査では実装変更を必要としない候補だが、固定 Protocol 依存で型検査と対象 transport テストを実行して確認する。Protocol 側では typecheck、対象テスト、最終 snapshot の npm test、npm pack --dry-run、各変更 repository の git diff --check を計画する。

## Follow-up

- 未解決: 装飾・sentinel・registry を使わず、Proxy が提供する map 内の直接 throw を維持しながら、Control Plane が通常の contract 拒否だけを 400 にし、予期しない例外を従来どおり 503 にする具体的な接続方式を確定する必要がある。parser 全体を catch して 400 にする案や、message で判別する案は、この区別を安全に保証できない。
- 本調査は source snapshot の静的確認であり、テストは実行していない。公開 constructor の外部 consumer、固定依存更新方法、正確な package version と実行可能な consumer 検証は未確認。
