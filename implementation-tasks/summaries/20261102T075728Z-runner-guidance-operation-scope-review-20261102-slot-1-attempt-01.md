# runner-guidance-operation-scope-review-20261102 実行Summary

- Task: runner-guidance-operation-scope-review-20261102
- Worker: slot-1
- Attempt: d16feab2-6d02-444b-829f-58e293f04ee1
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-02T07:57:28.947Z

## 実行結果

静的レビューで、Coordinatorエラーの発行元を偽装できる既存の経路がパッチ後も残ることを確認した。Runner guidanceの操作間再利用については、パッチのWeakSetが操作ごとに生成されることを確認した。パッチは未適用のためテストは実行していない。

## 変更Path

- なし

## 検証

- パッチ、対象コード、呼び出し元、関連テスト、requirementsの静的照合: 完了。ファイル変更、パッチ適用、実行テストは行っていない。

## Findings

- 報告（未検証）: [P2] Coordinatorエラーの発行元はcodeだけで引き続き偽装できる。パッチ後のsrc/runtime/cli-task-coordinator.ts:68付近のgetRunnerCliTaskCoordinatorErrorCodeは、WeakMapに存在しないErrorでも既知のcodeを受け入れる。例えばdecisionAnswer.answerがcode = "SESSION_STALE"を持つ任意のErrorを投げると、同ファイル:880付近のcatchはそれをCoordinator発行と判断してそのまま再送出し、本来のDECISION_ANSWER_FAILEDに変換しない。finalizer.startやexecution.stopのcatchにも同じ問題があり、エラー分類を誤らせる。これはパッチが新たに導入した欠陥ではないが、Coordinator error provenanceの修正範囲に残る問題である。tests/unit/awop-09-22-c3-runner-cli-coordinator.test.ts:265付近の既存テストはcodeベースの受理を明示的に維持している。提案: 信頼する依存エラーの契約を明確にしたうえで、外部コールバック境界では文字列codeだけをCoordinator発行の証拠とせず、偽装codeと別操作で発行されたエラーの再投入をテストする。
- 報告（未検証）: 確認事項: src/runtime/runner-cli-bridge.ts:131付近のパッチは要求ごとにWeakSetを生成し、readDefaultsとtaskContextの呼び出し自体の例外を包み直す。結果オブジェクトのgetterが以前のguidanceを投げても、その要求のWeakSetには登録されていないため表示用guidanceとして扱われない。watchのresolveRunnerTaskDecisionにも呼び出し単位のWeakSetが使われる。
- 報告（未検証）: 検証限界: 追加されたgetterテストは、WeakSetを渡さずに直接生成した以前のエラーを再投入しており、実際に別のbridge操作で登録されたエラーの再投入までは実行検証していない。watchの継続・終了、Coordinatorの状態遷移、表示結果は静的に確認した範囲に限る。

## Follow-up

- なし
