# runner-transport-native-error-outcomes-20261104 実行Summary

- Task: runner-transport-native-error-outcomes-20261104
- Worker: slot-1
- Attempt: 1d4c93e5-6f3f-44f6-b8b4-1906d06e1e1b
- Outcome: blocked
- Execution Repository: runner
- Updated At: 2026-11-03T18:14:31.281Z

## 実行結果

既存の例外伝播と信頼境界を維持したまま Transport エラーの識別を廃止するには、指定された書き込み範囲外の callback 契約を含む変更が必要です。挙動を変更する暫定実装は行っていません。

## 変更Path

- なし

## 検証

- 静的調査（対象要件、Ticket、レビュー、実装、既存差分）: 実施。既存の正規 Transport エラーと任意の callback 例外の扱いが異なることを確認。
- フォーカスされたローカルテストと typecheck: 未実行。実装変更を行っていないため、受け入れ条件の検証は未完了。

## Findings

- 報告（未検証）: src/transport/transport-session.ts:272-284 は credential inspect からの正規 CREDENTIAL_UNAVAILABLE のみを伝播し、その他を AUTHENTICATION_REJECTED に変換する。対応する範囲外の実装は src/credentials/credential-lifecycle.ts:1226-1229。
- 報告（未検証）: src/transport/transport-session.ts:504-511 と 773-784 は connector と artifact composition が投げた正規 Transport エラーを伝播し、その他を安全な固定エラーに変換する。artifact 側の範囲外の実装は src/artifacts/artifact-secret-composition.ts:400-408 と src/artifacts/artifact-secret-send-retry.ts:303。
- 報告（未検証）: src/execution/runner-task-ingress.ts:426-487 は Journal callback、結果解析、復元中の Transport エラーを他の例外と区別する。範囲外の callback 契約は src/journal/operation-journal.ts:683-695 と src/execution/runner-task-ingress-contract.ts:37-38。Journal の記録・復旧と例外伝播を維持する移行方法の検証が必要。
- 報告（未検証）: 例外の code や message を識別に使うと偽装された入力を信用するため、現行の信頼境界を維持できない。既存の未コミット変更は保持した。

## Follow-up

- credential、artifact composition、Journal の該当 callback 契約とその利用側を変更可能な範囲に含め、明示的な結果への同時移行を割り当ててください。connector の契約と利用側も同時に検証する必要があります。
