# native-error-runner-retained-review-20261102 実行Summary

- Task: native-error-runner-retained-review-20261102
- Worker: slot-1
- Attempt: e5f03bab-1010-4ac5-8bb4-c244f80d5053
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-01T20:04:35.974Z

## 実行結果

読み取り専用で調査し、直接 Error を生成できる局所的な候補を1件確認した。分類や安全な診断に使われる例と、追加確認が必要な例を区別した。残る全 factory と横断的な利用先の照合は完了していない。

## 変更Path

- なし

## 検証

- rg、sed、find による指定範囲の読み取り: 実施。テスト、実装、ネットワーク接続は契約に従い実行していない。

## Findings

- 報告（未検証）: 安全な局所候補: src/runtime/installation-composition.ts:72 の credentialRemovalError は固定メッセージの組み込み Error を返すだけで、同ファイル:92、:96 の2か所に直接 new Error("Runner Device Credential removal failed.") を置ける。store.delete の例外と NOT_FOUND 以外の失敗を同じ安全なメッセージに変換する現行動作を維持すること。tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:536 のテストは NOT_FOUND とアクセス拒否を確認するが、delete が throw する経路はこのテストでは確認していない。
- 報告（未検証）: 分類が必要: src/tagged-error.ts:4 は Error の name とフィールドに加え WeakMap による非偽装の識別を付与する。src/runtime/runner-task-read-defaults.ts:10 のタグは src/runtime/runner-cli-bridge.ts:142 で安全な入力エラーのメッセージだけを表示するために使われ、tests/unit/runner-cli-bridge.test.ts:140 は偽装された name の詳細を表示しないことを検証する。単純な Error や name 比較への置換は安全性を変える。
- 報告（未検証）: 分類が必要: src/credentials/credential-contract.ts:443 はタグと code によりポリシー拒否を安全な外部結果へ変換する。src/recovery/checkpoint.ts:563 と src/recovery/reconnect-reconcile.ts:232 は checkpoint の code を復旧判断に使い、src/finalizer/git-finalizer.ts:323、:875 は外部操作の失敗分類を使う。src/repository/manual-integration-verification.ts:63 の code も src/execution/runner-task-ingress.ts:802 の待機結果に渡される。これらを無条件の Error に置換することは推奨できない。
- 報告（未検証）: 分類が必要: src/runtime/main.ts:1494、:1501、:1597 の startup タグは、既知の起動失敗に限って案内を stderr に出し、その他は toSafeConfigurationMessage を通す。メッセージが固定であっても、タグの削除には安全な出力分岐の再設計が必要。
- 報告（未検証）: 要確認: src/transport/transport-session-artifact.ts:25 の ArtifactSnapshotError は空メッセージとタグだけを持ち、同ファイル:102 で識別して再送出し、:150 と :165 付近で transport の安全な失敗に変換される。一方、cloneArtifactSnapshotValue と snapshotArtifactPayload は export されており、直接の呼び出し元や汎用診断が name、stack、例外の同一性を観測する可能性を含めた確認が不足している。タグが内部 catch だけに見えることを根拠に削除を安全とは断定できない。
- 報告（未検証）: 要確認: src/artifacts/artifact-secret-send-retry-support.ts:595 の createSendRetryExhausted は Error の name を変更し、src/artifacts/artifact-secret-send-retry.ts:202 で sender の retry 枯渇時に scanner.scanAndSend のコールバックから throw される。外側の catch は lastSendable を使い SEND_FAILED に変換し、tests/unit/awop-09-09-secret-scanner-retry.test.ts:140、:167 に試行回数の検証がある。ただし注入された scanner が例外の name、message、stack を観測する可能性を排除できず、直接 Error への置換を安全と断定できない。
- 報告（未検証）: throw-only wrapper でも、src/execution/runner-task-ingress-parsing.ts:125、src/transport/transport-session-authority.ts:73、src/finalizer/task-worktree-binding.ts:18 は分類付き Error を投げる。wrapper 自体をインライン化する場合も分類を保持する必要がある。

## Follow-up

- 残りの factory について、Runner の全呼び出し経路、汎用診断、公開・注入境界と protocol／control-plane の実利用先、および対応テストを個別に照合する。特に ArtifactSnapshotError と SendRetryExhausted の例外観測契約を確認する。
