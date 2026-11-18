# Runner Worktree発行前の差し替え防止

- Worker: Coordinator
- Attempt: ユーザー承認による直接反映
- Outcome: partial
- Execution Repository: Runner
- Updated At: 2026-11-05T16:34:00Z

## 実行結果

Worktreeの準備後、実行用capabilityの初回発行前にDirectoryを差し替えても通過する問題を修正した。準備時にDirectoryのidentityを保持し、再利用と発行時に照合する。

## 変更Path

- `src/repository/task-worktree-lifecycle.ts`。
- `tests/unit/task-worktree-prepare-outcomes.test.ts`。

## 検証

- Runnerの本体型検査、全testのTypeScript compile、`git diff --check`が成功。
- 現在のソースから生成したWorktree・process isolation unit 24件、Finalizer対象2件、実行準備の失効対象1件が成功。準備後・初回発行前の差し替えと再利用の拒否を含む。
- 実Git、Checkpoint worker、native、integrationとブラウザ検証は未実行。

## Findings

- ディレクトリ入れ替えへの対処は、同一Lifecycle内のprepare後からcapability発行・再利用までを対象とする。
- 正式受入とレビュー指摘の修正確認は未実施。

## Follow-up

- 同一最終ソースで必要な実Git、native、integrationおよびブラウザ検証をまとめて行う。
