# protocol-transport-native-boundary-investigation-20261104 実行Summary

- Task: protocol-transport-native-boundary-investigation-20261104
- Worker: slot-2
- Attempt: c4f162ce-2967-4f47-befd-ca590f79e288
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-03T17:28:37.480Z

## 実行結果

Protocol のエラー識別は、検証結果を直接返す境界に置き換えることで削除できる。ただし、現在は無効な CLI availability payload が通常の例外として伝播し、messages route で 503 になるため、すべての parser 例外を 400 に変換すると挙動が変わる。

## 変更Path

- なし

## 検証

- shasum -a 256（契約で指定された Protocol 2 ファイルと Control Plane 2 route）: 4 ファイルとも指定された SHA256 と一致。
- 指定範囲のソース、テスト、要件の読み取り: 実施。制約に従いテストや実装は実行していない。

## Findings

- 報告（未検証）: 観測: Protocol の runner-api/task-transport.ts:184-188 は module-local WeakSet による isTaskTransportContractError を公開し、:303-306 の failure() が固定メッセージの Error を登録して送出する。:636-650 の claim parser は同じ identity のエラーを再送出し、その他の例外を failure() に変換する。tests/task-transport.test.ts:24-38 はその identity を検査する。
- 報告（未検証）: 観測: Control Plane の src/app/api/runner/v1/messages/route.ts:48-91 と src/app/api/runner/v1/commands/claim/route.ts:47-77 は JSON 読込、Protocol parse、依存取得、認証、transport 処理の順で実行する。Protocol 発行エラーおよび既知の入力エラーは固定コードの 400、認証失敗は 401、stale session は 409、messages の ingress rejection は 409、未分類エラーは固定コードの 503。成功は messages が 204、claim が 200。JSON 読込失敗も 400 となる。
- 報告（未検証）: 観測: 同一コードの通常 Error は Protocol の predicate に一致しない。一方、task-transport.ts:486-535 と :641-650 はその内部で発生した例外を既に invalid として包む。:625-633 の CLI availability parser はその catch の外にあり、runner-api/cli-availability-contract.ts:190-205 の通常 Error は route で未分類の 503 となる。したがって現在の 400／503 境界は『すべての無効 payload とすべての予期しない例外』を完全には区別していない。
- 報告（未検証）: 観測: Control Plane の src/control-server/runner-transport/task-transport.ts:562-567、:1061-1066 は各 parser の全例外を局所的に invalid に変換し、:570-575 は claim response parser の失敗を unavailable に変換する。これらは predicate の利用者ではなく、その局所的な分類を変更する必要はない。
- 報告（未検証）: 観測: Runner の src/transport/task-transport-http.ts:1261-1274 は内部で構築した claim request を parse・serialize する。Runner の tests/integration/awop-05-11-c2-task-transport.test.ts:312 は受信 fixture を ingress parse する。提示された調査結果では Runner と Web に predicate の参照はなく、Web に対象 2 parser の参照はない。Runner／Web の追加走査は行っていない。
- 報告（未検証）: 観測: requirements/05-local-runner.md:48-50 は失効時の利用停止とローカルパス・CLI 認証情報の非送信を、:137-143 は各通信での最新権限確認と失効済み更新の拒否を要求する。Protocol の strict record、payload の安全性検査、受理・拒否条件と、route の現行順序を維持する必要がある。
- 報告（未検証）: 提案: まず Protocol の runner-api/task-transport.ts で、明示的な契約違反を値として返す検証経路を用意し、claim と ingress について成功値または invalid を返す公開 API を追加する。既存の throwing parser は同じ検証を利用し、invalid の場合に固定メッセージの通常 Error を送出する。WeakSet、predicate、identity の再送出を削除する。実装時は既存 catch が invalid に変換している範囲と、それ以外から伝播する例外を維持し、例外を一括捕捉しない。特に CLI availability parser の既存 503 を維持する。
- 報告（未検証）: 提案: 次に Control Plane の両 route を新しい検証結果に接続し、明示的 invalid のみを既存の 400 に対応させる。JSON 読込、認証、transport 処理および既存コードの優先順位を維持する。想定外の parser や依存処理の例外は現行の外側の分類に委ねる。Protocol を固定 commit／release で利用する Consumer 更新と、削除された公開 predicate の移行順序を調整する。
- 報告（未検証）: 提案: tests/task-transport.test.ts の identity 専用検査を、検証結果と既存 throwing parser の受理・拒否、固定メッセージ、機密情報非露出の検査に置き換える。既存の全 message kind、ingress command 拒否、version、余分な field、識別子、payload、CLI availability のケースを維持する。Control Plane の tests/unit/awop-05-11-c1-task-transport.test.ts:711-728、:790-858、:918-955 に、両 route の不正 JSON／明示的 invalid の 400、認証前の拒否、未分類 parser／依存例外の 503、CLI availability の現在の 503、成功と既知エラーの固定応答を追加または維持する。
- 報告（未検証）: 未解決: 公開 predicate の登録外 Consumer と配布済み version の supported version／移行条件は指定範囲から確認できない。ユーザーは identity 互換性の削除を許可しているが、公開 export の削除時期と Consumer の固定依存更新には調整が必要。厳密な例外分類の保持には、現在の局所 catch 内で起きた予期しない例外も 400 に変換される点を含めた設計・検証が必要。

## Follow-up

- なし
