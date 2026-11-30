# Runner Worktree capabilityの調査と修正案

- Worker: Coordinator
- Attempt: 手動調査・差分案
- Outcome: partial
- Execution Repository: Runner
- Updated At: 2026-11-05T16:17:00Z

## 実行結果

独立レビューを受け、公開されている登録集合へ未発行オブジェクトを追加すると検査を通過することを隔離環境で再現した。登録集合を非公開にし、テストをLifecycleの正規発行へ移す差分案を作成した。Runnerの実ソースには未反映。

## 変更Path

- 差分案の対象: `src/repository/task-worktree-lifecycle.ts`、`src/repository/task-worktree-lifecycle-support.ts`、関連unit・Finalizer test。
- 差分案と実行時の診断情報は共通基盤の内部領域に保持。

## 検証

- 差分案の適用可能性、仮想適用した本体・全testの型検査を確認。
- 仮想適用でWorktree・process isolationのunit 23件、Finalizer対象2件、実行準備の失効対象1件が成功。
- 実Gitを使うCheckpoint、native、integration、ブラウザは未実行。

## Findings

- 元の変更前から登録集合が公開され、今回の受入条件である偽造不能性を満たしていない。
- prepare後、capability発行前にWorktreeを別の通常Directoryへ置き換えても発行されることもfake Git fixtureで再現した。この問題は本差分案に含めていない。

## Follow-up

- 差分案のテスト移行と検証計画を確認して反映し、両方の問題の解消を確認する。
- 残るリファクタリングと、実環境を含む最終一括検証を続ける。
