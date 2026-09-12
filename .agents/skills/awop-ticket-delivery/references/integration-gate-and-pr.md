# 統合GateとPR

依頼された実装をCommit・Push・PRへ運ぶときに読む。対象Repository、Group／PR Head Branch、Integration target、Base／Head、Scope、ACと検証Evidenceを揃える。

## Commit前

staged・unstaged・untrackedを確認し、対象変更と他者差分を区別する。`git diff --check` と対象差分を確認し、Conflict、秘密情報、生成物、Scope外変更を含めない。全修正が完成してから、確認済みのPathだけをCommitする。

[Group Branch](group-branch-worktree.md)の対応を保つ。開始時に同じSHAだったBranchでも別refなら正常だが、統合先そのものへの直接実装は認めない。検証後に変更・Conflict解消・統合を行った場合は、その影響を検証する。

[Validation Ownership](validation-ownership.md)に従い、ACに必要な検証を省略しない。失敗や未確認Gateは成功とせず修正へ戻す。継続可能な失敗を一律に外部Blockerへ分類しない。

## 権限とRemote

「実装してPRを作る」という依頼は、対象範囲のBranch作成・完成後のCommit・Push・PR作成を含む。許可済みの工程ごとに再確認しない。調査だけの依頼をRemote書込みへ拡張しない。Merge、Force Push、公開・本番操作、Branch／Worktree削除は別の許可範囲として扱う。

既存の認証済みConnector／CLIを使う。利用不能なCLIを補うためにCredentialを抽出したり権限を迂回したりしない。利用できる許可済み経路がなければ、作業を保持して具体的な不足を報告する。

Commit・Push・PR作成の通知を失った場合は、Remote Branch、Commit、既存PRを照合してから必要な操作だけを再開する。Git操作を無条件に再実行しない。

## PRと引渡し

正式GroupのPRはGroup Branchから記録済みIntegration targetへ作る。既存PRの指摘修正はそのHead Branchへ反映する。RepositoryごとのPRを製品のTask／Execution更新やBaseline Map更新と結び付けない。

本文には具体的な問題、変更後の挙動、対象Ticket／要件、検証、未確認Gateを書く。PR作成後にHead SHA、差分、CI、競合状態を確認する。Headが変わった場合は影響範囲を再確認する。

PR作成とTicket受入は別の判定である。要求されたAC・Evidenceが未確認ならDONEにしない。最終報告はPR URL、対象Commit、検証結果、残る事項を簡潔に示す。
