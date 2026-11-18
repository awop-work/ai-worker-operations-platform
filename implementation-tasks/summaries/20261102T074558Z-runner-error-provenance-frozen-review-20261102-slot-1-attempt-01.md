# runner-error-provenance-frozen-review-20261102 実行Summary

- Task: runner-error-provenance-frozen-review-20261102
- Worker: slot-1
- Attempt: bb669dc5-e41c-42c5-84a2-3b9e5029279f
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-02T07:45:58.880Z

## 実行結果

読み取り専用で未適用パッチと関連する呼び出し元・テストを確認し、エラーの出所と分類に関する2件の問題を確認しました。パッチの適用可否は確認しましたが、実行時テストは行っていません。

## 変更Path

- なし

## 検証

- git apply --check [local path omitted] 成功。既存の作業ツリーにパッチを適用できることを確認しました。ファイルは変更していません。

## Findings

- 報告（未検証）: [P1] 発行済みガイダンスを依存先が生成・再送でき、任意の内容をCLIへ表示できます。パッチ後の src/runtime/runner-cli-bridge.ts:140 は、readDefaults や taskContext から送出されたエラーも発行元の WeakSet だけで判定します。一方、src/runtime/runner-task-command-defaults.ts:76 の選択肢エラーは公開関数から生成でき、そのメッセージには context の decision.choices が入ります。依存先が任意の選択肢を含む context でそのエラーを取得して送出すると、freeze されていても exit 2 の信頼済みガイダンスとして内容が stderr に出ます。追加テストも依存先が別の発行済みエラーを送出するケースを成功扱いにしています。依存先からの失敗を変換してからローカルのガイダンス生成を行うなど、実際の発生経路で信頼境界を分ける必要があります。
- 報告（未検証）: [P2] Coordinator の発行済みエラーは可変で、登録済み分類より外部の code プロパティが優先されます。パッチ後の src/runtime/cli-task-coordinator.ts:68 では WeakMap 参照前に Reflect.get(value, "code") を行うため、発行済みエラーに別の有効な code を設定すると分類が変わり、throw する getter を設定すると分類が undefined になります。たとえば DECISION_PENDING を別コードに変更できます。発行済みエラーの WeakMap を先に参照し、その分類を不変にする必要があります。追加テストは未発行エラーの cause と既存 code だけを対象にしており、発行済みエラーの変更を検証していません。

## Follow-up

- readDefaults と taskContext が発行済みの別エラーや任意の選択肢を含むエラーを送出するケース、および Coordinator 発行済みエラーの code の変更・getter を検証してください。
- 実行時テストは未実施です。watch の待機状態維持、read／command の表示、legacy code の互換性をパッチ適用後に対象テストで確認してください。
