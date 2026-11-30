# protocol-conversation-error-independent-review-20261106 実行Summary

- Task: protocol-conversation-error-independent-review-20261106
- Worker: slot-1
- Attempt: 4e733e73-b981-4a83-b9a0-2c9996e8385b
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-05T16:17:19.965Z

## 実行結果

読み取り専用で conversation contract と直接利用箇所を確認した。次の最小変更は Protocol の装飾 Error と throw-only wrapper を直接の Error に置き換え、公開 export と対応するテストを更新すること。検証順序、wire 値、認可境界は維持する。

## 変更Path

- なし

## 検証

- 対象範囲のソース、テスト、requirements/03-request-contract.md を読み取り専用で確認: 完了。契約に従いテスト、アプリケーション、ネットワークは実行していない。

## Findings

- 報告（未検証）: 観測: protocol/runner-api/runner-conversation-contract.ts:416-425 の RunnerConversationContractError は固定 message の Error に name と code を付ける公開 factory で、同:444-445 の runnerConversationFailure はそれを throw するだけの wrapper。runner-api/runner-protocol-contract.ts:291 が再 export し、tests/runner-protocol-contract.test.ts:899 以降の多数の assertion が name／code に依存する。指定された Runner・Control Plane の検索範囲には、この constructor の直接参照はなかった。
- 報告（未検証）: 観測: protocol/runner-api/runner-conversation-contract.ts:1681-1688、1830-1838、1935-1948 は不正 payload の装飾 Error と、projectId・contract・reference の通常 Error を分岐する。contract の failure code／field と cause は利用可能な診断情報なので、constructor の除去時に一律の扱いへ変えない。Runner の src/runtime/request-intake-conversation.ts:83-97 は結果型の code／field を safe-stop に変換する。
- 報告（未検証）: 観測: Control Plane の src/control-server/persistence/request-conversation-operation-repository.ts:49-61 には装飾 storeError と throw-only fail があり、src/control-server/runner-transport/request-conversation-transport.ts:61-81、238-268 は装飾 transportError と storeErrorCode／mapStoreError で store failure を transport code に変換する。これらは Protocol constructor の直接参照ではなく、別の移行境界である。コード別の外向き結果と未知エラーの unavailable への変換を維持する必要がある。
- 報告（未検証）: 観測: Control Plane の src/control-server/runner-transport/request-cli-conversation.ts:12-17 は WeakMap で発行済み例外の識別情報を保持し、同:148-158 などで session や owner の不一致を stale にする。これは単なる文字列照合ではなく発行元の識別を含むため、任意の例外の code を信用する変更は認可上の安全性を損なうおそれがある。指定範囲内に getter の呼び出し元は見つからず、範囲外の HTTP 境界は未確認。
- 報告（未検証）: 観測: delivery 検証は protocol/runner-api/runner-conversation-contract.ts:1853-1875、1883-1898 で version、runnerId、sessionId、restoreGeneration、内側 command の順に判定する。tests/runner-protocol-contract.test.ts:1690-1745 は複数不正値の優先順と Proxy の例外境界を明示している。descriptor、sessionId、restoreGeneration 等の Proxy trap は一部そのまま伝播する一方、serializer は catch して固定エラーに変換する。同:1910-1929 もその差を確認している。これは現行テストで明示された挙動であり、通常の JSON wire 入力で安全性の不具合になるという証拠は得られなかった。
- 報告（未検証）: 観測: protocol/runner-api/runner-conversation-contract.ts:2073-2119 の serializer は検証済み値を JSON.stringify し、例外を固定エラーに変換するが、戻り値が undefined の場合を検査しない。JSON.stringify が置換された場合や共有 prototype の toJSON が undefined を返す環境では、宣言上 string の API が undefined を返し得る。通常の JSON 入力だけでその状態に至る証拠はなく、影響は共有実行環境の変更がある場合に限定される。
- 報告（未検証）: 提案: Protocol 内の failure 呼び出しを固定 message の直接 throw に置き換え、constructor の定義と再 export を削除し、装飾 name／code を前提とするテストを更新する。serializer の安全な例外変換、既存の入力検証順・結果コード・JSON のフィールドと順序は保持する。Control Plane の store／transport と WeakMap は独立した境界として扱い、呼び出し側の分類と認可を確認するまで同じ機械的置換に含めない。
- 報告（未検証）: 制限: 提供された要件は Request の権限、再取得、情報公開を規定するが、個々の例外名や Proxy trap の伝播を規定しない。外部 Consumer、指定範囲外の HTTP route、実行時の実証は確認していない。

## Follow-up

- なし
