# worktree-capability-outcome-slice-20261104 実行Summary

- Task: worktree-capability-outcome-slice-20261104
- Worker: slot-1
- Attempt: 59100a8c-b2c1-4508-b055-899383493e1d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-04T14:43:20.452Z

## 実行結果

Worktree の検証失敗を isolation の作成と policy 再検証から gate へ明示的に伝え、worktree-boundary-unavailable に分類するよう修正した。予期しない例外と credential environment の失敗も別々に検証した。ただし、失効テストは WeakSet に登録した fake capability を使用しており、lifecycle が実際に発行した capability での再現は未検証。

## 変更Path

- src/security/process-isolation.ts
- src/execution/task-execution-gate-preparation.ts
- src/repository/task-worktree-lifecycle.ts
- src/finalizer/task-worktree-binding.ts
- tests/unit/awop-05-08-process-isolation.test.ts
- tests/unit/awop-05-08-runner-boundary-composition.test.ts

## 検証

- ./node_modules/.bin/tsc -p tsconfig.json --noEmit: 成功。
- ./node_modules/.bin/tsc -p tsconfig.test.json --outDir "$task_tmp": 新規一時ディレクトリへのコンパイルが成功。終了コード 0 を直接確認し、ディレクトリを保持した。
- node --test --test-name-pattern='worktree validation rejects|isolation composition rejects|invalidating a worktree|refuses policy issuance|classifies unexpected Worktree' <compiled process-isolation test> <compiled runner-boundary-composition test>: 最終変更後、指定した fake テスト 5 件が成功。初回実行は一時ディレクトリから既存の @awop/protocol を解決できず失敗したため、一時ディレクトリに既存 node_modules へのリンクを置いて再実行した。
- git diff --check: 成功。

## Findings

- 報告（未検証）: gate 初回確認後、isolation 作成中、発行前、gate の policy 再検証時の失効を fake capability で検証した。shape getter の例外、依存先の例外、credential environment の拒否もそれぞれ分類を確認した。
- 報告（未検証）: process group と VM の既存 assertValid 例外契約を維持した。finalizer の先行差分で変わっていた失敗を PRECONDITION_UNMET に戻したが、この修正専用の実行テストは行っていない。
- 報告（未検証）: 未移行の lifecycle・Git 呼び出し側向けに、一時 adapter として task-worktree-path.ts の assertNoSymlinkComponents、readFilesystemIdentity、assertFilesystemIdentityUnchanged、inspectTarget、および task-worktree-lifecycle-support.ts の assertTaskWorktreeExecutionBoundary、resolveTaskWorktreePath が残る。
- 報告（未検証）: 既存の広範な未コミット差分を保持した。実 Git、native、全体テストは実行していない。

## Follow-up

- 実際に lifecycle が発行した Worktree capability を fake Git 環境で gate の初回検証後に失効させる回帰テストを追加し、finalizer の公開失敗コードも対象 fake テストで確認する。
- 残る lifecycle 作成・Git エラー移行と実 Git／native の検証は親タスクおよび最終 grouped verification で実施する。
