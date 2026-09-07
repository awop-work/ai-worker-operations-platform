# Group BranchとWorktree

このReferenceは、正式なTicket Groupを`implement`へ入れるときに読む。Group Branchは、子Ticketが一件、同一担当、逐次実装であっても必須である。BranchやWorktreeの作成・削除は、この文書だけでは許可されない。ユーザーまたはCoordinatorが対象、統合先、Scopeを明示した場合だけ実行する。

## Groupの対応表

Group開始時に、Task JSONの`context`、Summary、またはCoordinatorが管理する記録へ次を対応付ける。

| 項目 | 必須内容 |
| --- | --- |
| Group | 親TicketまたはTask GroupのCanonical ID |
| Integration target | Repository、統合先Branch、許可された統合方法 |
| Group Branch | Group成果を集めるBranch名、所有者、Base commit |
| Child Task | Task ID、子Ticket、担当、依存、Branch／Worktree |
| Scope | 各Taskのread/write Pathと共有境界 |
| Evidence | 開始Base、変更Commit、検証対象、統合結果 |

Base commitは開始時に記録し、統合前に再取得してRemote更新、対象Branch変更、他Taskの統合を確認する。名前だけでBranchやCommitの同一性を推測しない。

## Group Branchの必須条件

- 正式なTicket Groupが`implement`へ入る前に、Canonical Group ID、Integration target、Group Branch名、所有者、Base commit、各TaskのScopeを既存Task `context`またはCoordinator管理記録へ対応付ける。
- Group BranchはTicket Groupの専用統合先であり、子Ticketが一件、同一担当、または逐次実装でも作成・確認する。実装者はIntegration targetへ直接変更を載せない。
- 開始前と統合前に、Group BranchのBranch名およびrefがIntegration targetのBranch名およびrefと異なることを確認する。同一ならDispatch、実装、統合を停止してCoordinatorへ返す。
- 仕様抽出、Ticket分解、単独のReview／VerifyはGroup Branch必須条件の対象外である。
- 対応付け、Group Branch、Base commit、Scopeのいずれかを確認できない場合、または既存差分の変更所有者／Scope競合、Branch名衝突、Base不一致がある場合は実装を開始せずCoordinatorへ返す。未コミット差分だけでは停止せず、Dispatch時点の差分を基準として記録する。
- 固定Worker Hostとlinked WorktreeのPathが異なる場合も、Git common directoryが一致し、対象WorktreeのBranch／HEAD／Scopeを検証できれば同一Repositoryの実行対象として扱う。Path差だけを理由にAgent Session再起動やmain Worktree上での代替実装を要求しない。
- Group Branchの作成、Checkout、統合、PR準備は、このSkillやReferenceだけでは許可されない。Commit、Push、PR、Branch／Worktree削除、外部接続の権限は別途明示された範囲に限る。

## 分離の判断

- 同一成果を同一担当が安全に変更できる場合は、不要な子WorktreeやBranchを増やさない。
- 並行実装が必要な子だけを別Worktreeへ分離する。分離する子は、変更Path、共有Schema／Contract、順序依存が重ならないことを先に確認する。
- 逐次実装では子Branch／Worktreeを作らず、確認済みの専用Group Branch上で順に実装する。
- 共有Schema、API Contract、Migration、設定を複数Worktreeが変更する場合は、先行Contract Taskへ集約するか、Coordinatorが明示した順序で実行する。
- Group Branchを統合先として使う場合も、子Branchの変更を自動的に親へ反映したとみなさない。各Commit、対象Path、検証結果を照合する。
- 既存のDirty worktreeを分離元として扱うときは、利用者の変更を含めないBaseと対象Pathを確認する。既存差分はDispatch時点の基準として扱い、Scope外の新規差分だけを拒否する。`reset --hard`、広い`clean`、無断stash、無断checkoutで状態を整えない。

## 開始・実装・返却

1. `git status --short`、`git branch --show-current`、必要な`git worktree list`で現状を記録する。
2. Group Branch、Integration target、Base commit、Scopeの対応付けを確認し、Group BranchのBranch名／refとIntegration targetのBranch名／refが異なることを比較する。同一なら作成・Checkout・実装を行わず、Coordinatorへ返す。作成・Checkoutが明示許可されていなければ、存在確認だけを行う。
3. 許可された場合だけGroup Branchを作成し、並行実装が必要な子に限って子Branch／Worktreeを作成する。逐次実装では子Branch／Worktreeを作成しない。
4. Workerは割り当てられたGroup Branchまたは子Worktreeと`write_scope`内だけを変更する。兄弟Branch、Integration target、共有worktreeを直接修正しない。
5. Worker ReportにはGroup Branch、Integration target、Worktree、Base commit、変更Path、Validation、未確認事項をRepository相対Path中心で記録する。Credential、Token、絶対Path、Raw Logは記録しない。
6. Coordinatorは子成果を受け取る前後で、Baseからの差分、Scope、Commit対象、Validation、依存を確認し、子成果をGroup Branchへ統合する。必要な統合はCoordinatorが指定方法で行う。
7. Worktree／Branch削除は、統合確認、未保存変更確認、Taskの明示許可が揃った後だけ行う。削除せず引き渡す場合は残存状態を記録する。

外部Remoteを変更する操作では、対象Repository、Branch、Commit、送信内容、許可を直前に再確認する。Remote状態が変わった、Conflictがある、検証後に差分が変わった場合は、統合を止めて再検証へ戻す。
