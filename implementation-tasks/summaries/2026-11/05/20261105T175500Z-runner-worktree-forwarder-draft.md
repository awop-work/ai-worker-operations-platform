# Worktree中継入口の整理案

- Worker: Coordinator
- Outcome: partial（差分案、実ソース未反映）
- Execution Repository: Runner
- Updated At: 2026-11-05T17:55:00Z

## 実行結果

利用されていないWorktree lifecycleの中継関数・別名と、同じoperationに委譲するだけの未使用method、Finalizer resolverの未使用aliasを削除する差分を準備した。既存testの重複assertを整理し、terminal操作の再送は本来のoperationで確認する。Worktreeの状態、identity、capability発行とGit操作は変更しない。

## 検証

- Runnerの本体・全testを差分案で仮想的にコンパイルし成功。
- fake Git、Finalizer、Worktreeの偽造・失効・置換、process isolationとterminal replayを含む73件が成功。
- 実Git、Checkpoint、Native、integrationは未実施。

## Follow-up

- 実ソースへの反映後、変更したWorktreeの指摘について現行内容で修正確認を更新する。
- 実環境の一括検証と受入を行う。
