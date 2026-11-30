# runner-worktree-git-producer-outcomes-20261105 実行Summary

- Task: runner-worktree-git-producer-outcomes-20261105
- Worker: slot-2
- Attempt: 0c1baa9a-acbf-4d11-aefc-5fbe057c081a
- Outcome: blocked
- Execution Repository: runner
- Updated At: 2026-11-05T00:44:58.668Z

## 実行結果

既存差分と対象契約を調査しましたが、Lifecycle の Git 注入境界の移行方針を確定できず、コードは変更していません。

## 変更Path

- なし

## 検証

- ./node_modules/.bin/tsc --ignoreConfig --target ES2022 --lib ES2022 --module NodeNext --moduleResolution NodeNext --strict --esModuleInterop --skipLibCheck --types node --noEmit tests/integration/awop-04-13-runner-workflow.test.ts tests/unit/task-worktree-input-outcomes.test.ts tests/unit/task-worktree-observation-fake.test.ts tests/unit/awop-05-08-process-isolation.test.ts: 成功。変更前の対象ファイルと依存先の型検査。
- git diff --check: 成功。既存差分を含む現在のスナップショットを確認。

## Findings

- 報告（未検証）: TaskWorktreeLifecycle の既存 runGit は Worktree 操作と repository identity の両方に渡される。後者は成功時に文字列を返し、失敗時に例外を送出する独立契約であり、特に branch の不存在判定も例外に依存する。
- 報告（未検証）: Worktree 側を明示結果に変更しつつ、同じ注入関数を identity に渡して従来の呼び出し順と失敗動作を維持するには、identity 側の契約変更、結果から例外への変換、または独立した注入口への変更が必要になる。前二者は今回の制約に抵触し、最後の案は既存注入契約を変更するため判断を保留した。
- 報告（未検証）: grouped fake テスト、実 Git・native integration、lint は実行していない。package.json に lint スクリプトはない。checkpoint worker の失敗・timeout・保存なしの専用 fake カバレッジは確認できていない。既存の integration outcome consumer は変更していない。

## Follow-up

- Lifecycle に repository identity 専用の別の Git runner 注入口を設け、既存 fake を二つの注入口へ移行する方針を採用できるか判断してください。その場合、従来の単一 runGit 注入契約は変わります。
