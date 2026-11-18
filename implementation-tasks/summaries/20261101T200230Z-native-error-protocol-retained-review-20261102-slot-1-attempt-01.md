# native-error-protocol-retained-review-20261102 実行Summary

- Task: native-error-protocol-retained-review-20261102
- Worker: slot-1
- Attempt: 4d7df16b-a67e-4560-817e-a6ed81b038dc
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-01T20:02:30.925Z

## 実行結果

13 個の Object.assign による Error 生成箇所を確認し、複数の実際の metadata・identity 消費を特定した。throw-only wrapper のインライン化は候補になるが、全 Consumer の例外経路を追跡しきれていないため、metadata を除去して直接 Error に置換できる family は確定できなかった。

## 変更Path

- なし

## 検証

- rg による指定範囲の Error 生成箇所、識別子、Consumer、テストの読み取り: 実施。テスト、実装、ネットワーク接続は依頼に従い実行していない。

## Findings

- 報告（未検証）: 【消費あり】common/operation-validation-error.ts の発行済み identity と code は、awop-control-plane/src/control-server/request/supervisor/requester-runner-supervisor-dispatch.ts:79 で stale と payload mismatch の分類に使われる。同 tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:617 以降も code を検証する。単純な Error への置換は応答分類を変える。
- 報告（未検証）: 【消費あり】runner-api/request-intake-contract.ts:80 の name と INVALID_REFERENCE は、awop-runner/src/runtime/cli-adapters/local-cli-adapter.ts:285 が直接読み、会話検証結果へ変換する。Protocol の tests/request-intake-contract.test.ts:104 と Control Plane の tests/integration/awop-04-13-continuity-validation.test.ts:306 も code を検証する。
- 報告（未検証）: 【消費あり】runner-api/runner-conversation-contract.ts:414 の code は、awop-control-plane/src/app/api/runner/v1/conversation/route-support.ts:41 で HTTP 400 の判定に使われる。同 src/control-server/request/request-conversation-contract.ts:99 は factory を直接呼ぶ。名前付き guard の不在は除去可能性の根拠にならない。
- 報告（未検証）: 【消費あり】runner-api/task-transport.ts:190 の発行済み identity は、awop-control-plane/src/app/api/runner/v1/messages/route.ts:68 と commands/claim/route.ts:65 で入力エラーの HTTP 400 判定に使われる。Protocol の tests/task-transport.test.ts:26、:219 も guard を検証する。
- 報告（未検証）: 【消費あり】runner-api/task-contract-schema.ts の identity は awop-runner/src/runtime/cli-adapters/local-cli-adapter.ts:272 と awop-control-plane/src/control-server/persistence/task-contract-repository.ts:232 などで分岐に使われる。runner-api/clarifying-contract.ts の identity と field は同 control-plane/src/control-server/persistence/clarifying-question-repository.ts:617 で入力エラーへ変換される。
- 報告（未検証）: 【消費あり】common/contracts.ts の identity は common/internal-api-contract.ts:363 などで利用され、common/internal-api-contract.ts:725 は発行済み InternalApiContractError の code と field を公開エラー payload に変換する。browser-api/project-removal-snapshot.ts:149、:185 は ProjectRemovalContractError の field を引き継ぐ。
- 報告（未検証）: 【未確定】runner-api/task-checkpoint-receipt.ts:90 の parser 例外は awop-control-plane/src/control-server/persistence/task-checkpoint-receipt-repository.ts:138 では種類を問わず捕捉される一方、同 src/control-server/runner-transport/task-transport.ts:310 は同じ code を診断候補に含める。他の伝播経路を確認するまで metadata の除去は推奨できない。
- 報告（未検証）: 【未確定】runner-api/remote-cancel-transport.ts:165 と runner-api/remote-cancel-post-revert-confirmation.ts:36 は直接 Error の候補だが、前者と同じ code は awop-control-plane/src/control-server/runner-transport/remote-cancel-transport.ts:26 および関連 route で扱われる。後者は同 Protocol ファイル:151 で発行済み identity を使い再送出する。例外の伝播と診断への影響をさらに確認する必要がある。
- 報告（未検証）: 【提案】runner-api/task-checkpoint-receipt.ts:97、remote-cancel-transport.ts:194、task-transport.ts:319 などの throw-only wrapper は、現行 factory の呼び出しと投げる値を維持したままインライン化できる候補である。これは wrapper 除去の提案であり、Error metadata の除去を意味しない。
- 報告（未検証）: 【互換性】tests/boundary-entrypoints.test.ts:145 と tests/error-api.types.ts:13 は公開 factory、metadata、型を検証する。旧 constructor の変更は依頼で許可されているが、変更する場合はこれらのテストと実際の Consumer を併せて更新する必要がある。

## Follow-up

- 残る各 family について、parser 呼び出しから汎用の code/name、cause、ログ・診断処理まで追跡し、Runner・Control Plane・Web の関連テストを個別に確認する。
- 特に pairing、project removal、remote cancel、checkpoint の全例外経路と、common の共有・内部 API Error の Consumer を確認してから、直接 built-in Error に変更可能な family を確定する。
