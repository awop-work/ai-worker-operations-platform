# Group BranchとWorktree

正式Ticket Groupの実装開始時に読む。各RepositoryでGroupの成果を専用Branchに集約し、Integration targetへ直接実装しない。子が一件・逐次実装でも同じ条件を使う。局所修正・仕様抽出・単独ReviewにGroupの新設を要求しない。

## 記録する対応

正式Ticket、既存のCoordinator記録、Summary／PR Evidenceへ、Canonical Group ID、Repository、Integration target、Group Branch、所有者、Base commit、子Ticketの依存とScopeを対応付ける。Goal・AC・Scopeを複製する手書きTask JSONは作らない。

Group BranchとIntegration targetは異なるBranch名／完全refでなければならない。作成直後に両者が同じCommit SHAを指すことは正常であり、Branchの同一性と混同しない。

## 現在のHostが管理するWorktree

[Coordinationの実行先](../../../coordination/README.md#実行先repository)を使う場合、仕様Repositoryの作業Branch名に対応するSession WorktreeをToolingが所有Repositoryごとに作成・再利用する。同一RepositoryのWorkerはこのWorktreeを共有し、非重複Scopeで作業する。子Ticketごとに追加Branch／Worktreeを要求しない。

別Worktreeへの分離が必要なら、Coordinatorが依存、Git common directory、Branch／HEAD、Scope、統合先を確認して割当を変える。Workerが独自に実行先を変更しない。

PR指摘修正では元PRのHead Branchを作業先として固定する。保護Branch、競合、対象不明の場合は安全な作業コピーに差分を保持し、元PRへ戻す経路を確認する。

## 差分と安全性

開始時にBranch、HEAD、既存差分と所有者を確認する。Dirtyであることだけでは停止せず、Dispatch時点の基準差分と新規変更を区別する。Git common directoryが同じlinked WorktreeはPath差だけで拒否しない。

Scope競合、unmerged path、Branch／Base不一致は解消してから進める。他者の変更を `reset --hard`、広い `clean`、無断stash／checkoutで整えない。共有Worktreeの全体Stage・Commitをしない。

Commit・Push・PRの許可はユーザーの依頼範囲から判断し、許可済み工程を再確認しない。Branch／Worktree削除、Force Push、MainへのMergeは実装開始の許可に含めない。
