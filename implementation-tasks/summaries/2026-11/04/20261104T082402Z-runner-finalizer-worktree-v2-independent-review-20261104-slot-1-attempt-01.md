# runner-finalizer-worktree-v2-independent-review-20261104 実行Summary

- Task: runner-finalizer-worktree-v2-independent-review-20261104
- Worker: slot-1
- Attempt: c4030830-42f3-4cc3-9a48-2df3630d818e
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-04T08:24:02.390Z

## 実行結果

読み取り専用レビューを完了しました。Finalizer経由では不正なWorktreeを安全停止できますが、通常の不正状態を例外で中継しないという受入条件は満たしていません。

## 変更Path

- なし

## 検証

- 指定範囲の現行ソース、Git差分、要件、Ticket、Summary、テストを静的に照合: 完了。契約に従い、テストや実Git操作は実行していません。

## Findings

- 報告（未検証）: 【要修正】src/finalizer/task-worktree-binding.ts:45-106はWorktree不在や検証失敗を一度nullに変換した後、通常のErrorを生成してthrowします。src/finalizer/git-finalizer.ts:720-730はそのErrorを捕捉してPRECONDITION_UNMETへ変換するため外部操作前には停止しますが、通常の不正状態を例外として中継しています。assertValidも同ファイル:58-79でfalseをタグ付き例外に戻しており、例外を使わない判定への移行は未完了です。値による判定を呼び出し側まで伝える契約を検討してください。
- 報告（未検証）: 観測事実: 変更前後で初期検証はget、存在確認、getExecutionBoundary、capability検証、getRepositoryBinding、Repository ID、Task ID、ACTIVEの順です。再検証はcurrentとcurrentBindingの両取得を先に行い、status、Worktree ID、branch、Project、Repository、base commit、Repository ID、remote、capabilityの順に短絡します。workflow content観測の前後にもassertValidが残っています（src/finalizer/task-worktree-binding.ts:47-97）。Finalizer側はTask／Project／Repositoryとbranchを別途照合します（src/finalizer/git-finalizer.ts:443-485、1093-1106）。
- 報告（未検証）: 観測事実: lifecycle作成時の不正値は以前のタグ付きPRECONDITION_UNMETから通常のErrorに変わり、直接resolveした際の不正状態も通常のErrorになりました。Finalizer経由ではPRECONDITION_UNMETへ変換されます。getterやcapabilityの例外も捕捉されますが、正常系のcapability検証自体には引き続き例外を使います。
- 報告（未検証）: 観測事実: TaskWorktreeLifecycleErrorのタグ付きcapabilityエラー群は残っています。偽造または失効した境界はsrc/repository/task-worktree-lifecycle-support.ts:466-495で検証され、lifecycle側も不在、terminal、identity不一致等をタグ付きエラーで通知します（src/repository/task-worktree-lifecycle.ts:348-395）。RunnerFinalizerExternalErrorも残っており、この変更をエラー移行の完了とは判断できません。
- 報告（未検証）: 観測事実: tests/finalizer/git-finalizer.test.ts:317-359は不正lifecycle、短絡されるgetter、例外を投げるgetter、Worktree不在、偽capabilityをFakeで確認し、Finalizer経由のPRECONDITION_UNMET、呼び出し順、Commit／Push不実行を検証しています。tests/finalizer/git-finalizer.test.ts:278-310は不正bindingの停止とJournal再送を確認します。正規capabilityを用いた各identity変更・失効、content観測中の失効、および観測前後の再検証はこの直接Fakeテストでは到達・検証できません。
- 報告（未検証）: 未検証: 正規capabilityと実GitによるWorktree、index、HEAD、contentの変化を伴う統合経路は、このレビューでは実行していません。既存のFakeポートによる検証結果を実Git検証の代用とは扱えません。

## Follow-up

- 通常の不正状態を例外なしでFinalizerへ伝える設計を確認し、直接resolverとFinalizerの双方で期待するPRECONDITION_UNMETを検証してください。
- 正規capabilityの失効・identity変更とcontent観測前後の失効、および実Gitを使った関連安全境界を、許可された検証環境で確認してください。
