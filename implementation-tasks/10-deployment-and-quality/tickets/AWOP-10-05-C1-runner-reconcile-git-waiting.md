# AWOP-10-05-C1: Runner状態照合とGit WAITING

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18.3
- 対応AC：AC-08、AC-17
- 親チケット：AWOP-10-05
- 依存：AWOP-10-05-C0

## Write Scope

- `reconnect-reconcile.ts`
- `runner-task-ingress.ts`
- `git-operation-reconcile.ts`
- `task-worktree-git.ts`
- `tests/unit/awop-10-05-c1-runner-reconcile-git-waiting.test.ts`
- `tests/integration/awop-10-05-c1-runner-reconcile-git-waiting.test.ts`

既存の通常再接続Reconcilerを拡張し、照合完了前のCommand／Finalizer操作を止め、Worktree／Local Git／Remote差異と結果不明Git操作をWAITINGへ収束させる。C0のCredential／Session発行は変更しない。

## 目的

Checkpoint、Journal、Worktree、Local Git、Remoteを照合し、差異はWAITING理由と復旧手順へ変換する。

## 対象

- [x] Local／Server状態を照合する
- [x] 差異ごとのWAITING理由を保存する
- [x] 結果不明Git操作を観測で確認する
- [x] 照合完了までCommit／Push／PRを禁止する

## 受け入れ条件

- [x] 別Runnerへ自動移行しない
- [x] 不明Git操作を自動再実行しない
- [x] 照合完了前にFinalizer操作を開始しない

## 検証

- [x] Worktree／Remote差異・重複Command Test

## Coordinator受入記録（2026-09-21、attempt-01）

- `worker-host/worker-1/AWOP-10-05-C1/attempt-01/coordination-report.json`を確認し、`_collect AWOP-10-05-C1`で`REVIEW / completed`として回収した。
- Reportの変更5 PathはC1 Write Scope内で、C0の既存未コミット差分は保持されていた。C1専用Unit／Integration 3件、対象TypeScript検査、`git diff --check`を確認した。
- Worktree／Local Git／Remoteの差異をWAITINGへ収束させ、結果不明Git操作を再実行せず観測し、照合完了までTask受信とFinalizerを遮断する実装と否定系を確認した。全体Typecheck／TestのProtocol依存関係不一致は既存診断であり、C1由来ではない。
- AWOP-10-05-C1を受入し、状態をDONEへ更新した。
