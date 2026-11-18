# refactor-cp-error-inventory-20261116 実行Summary

- Task: refactor-cp-error-inventory-20261116
- Worker: slot-1
- Attempt: 57e35b25-cb27-4a02-ae49-ee18bdf3c121
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-16T12:38:37.527Z

## 実行結果

指定された本番 TypeScript の範囲で、生成した native Error を返し、呼び出し元が直後に throw することを主目的とする関数は見つかりませんでした。修正候補はありません。

## 変更Path

- なし

## 検証

- src 内の native Error コンストラクター、複数行の生成、コンストラクターの別名、throw 時の関数呼び出しを読み取り専用で検索: 該当候補なし。テスト、実装、DB・外部サービスへのアクセスは実行していません。

## Findings

- 報告（未検証）: src/control-server/runner-transport/task-transport.ts:394 の failTaskTransport は Error に code、diagnostic、name を設定して登録した後、同じ関数内で throw します。Error を呼び出し元に返すファクトリーではありません。
- 報告（未検証）: src/control-server/runner-transport/task-transport.ts:2907 の checkpointReceiptError は生成直後に throw されますが、同ファイル:2963 で参照同一性を照合し、結果を ingress rejection に変換するために保持されています。対象の関数間の間接生成には該当しません。
- 報告（未検証）: src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-runtime.ts:6 の savepointFailure は、渡された cause を格納した通常のオブジェクトを返します。同ファイル:132 では新しい Error が cause として渡されますが、throw されるのはラッパーオブジェクトです。
- 報告（未検証）: src/control-server/task-assignment/queue/queue-repository-contract.ts:58 の Error は凍結された共有値として保存され、同ファイル:65 で参照同一性によるコード判定に使われます。src/auth/server-bootstrap.ts:204 の共有 Error も同ファイル:1300 などで同一性を照合します。いずれも呼び出しごとに新しい Error を返す関数ではありません。
- 報告（未検証）: src/control-server/persistence/task-contract-repository.ts:115 の runContractTransaction は複数の Error をトランザクション用に保持して operation に渡し、同ファイル:108 で同一性を照合します。Error を直ちに throw するために返す関数ではありません。

## Follow-up

- なし
