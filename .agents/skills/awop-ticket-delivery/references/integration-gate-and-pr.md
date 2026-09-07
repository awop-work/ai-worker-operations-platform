# 統合GateとPR準備

このReferenceは、子Task成果をGroup Branchまたは指定統合先へまとめ、PR準備を判断するときに読む。統合、Commit、Push、PR作成は、依頼またはTaskで明示的に許可された対象・範囲だけで行う。

## 統合Gateの入力

Coordinatorは統合前に次を揃える。

- 親／子TicketのAcceptance Criteriaと対象外、依存Task、Decision／Human Gateの解決状態
- 各WorkerのReport、Summary、Branch／Worktree、Base commit、変更Commit、Validation
- 正式なTicket GroupのCanonical ID、専用Group Branch（子Ticketが一件または逐次実装でも必須）と統合先Branch、対象Repository、許可された統合方法
- 検証Snapshotと現在の差分、Remoteの基準Branch、未統合変更の所有者

正式なTicket Groupの実装成果はIntegration targetへ直接載せず、専用Group Branchへ集約する。Group Branch、所有者、Base commit、Integration target、各TaskのScopeを確認できない場合は統合Gateを開始しない。
開始前と統合GateでGroup BranchのBranch名およびrefとIntegration targetのBranch名およびrefを比較し、同一ならDispatch、実装、統合を停止してCoordinatorへ返す。

## Coordination Taskと製品Taskの境界

- Repository開発用のCoordination Task状態と、製品仕様上のTask／Ticket状態は別の台帳として扱い、一方の状態から他方を推測または更新しない。WorkerのReportやlauncherの状態だけで製品Taskを完了にしない。
- Gate条件が一つでも未達なら、受入済みやPR準備完了とせず、`BLOCKED` Report、`CHANGES_REQUESTED`、またはCoordinatorが作成する追加Taskへ戻す。製品Taskの状態変更は正式なTicket／Coordinatorの責務に限定する。
- 通知喪失、Report欠落、Remote SHA／Branch／PRの不一致があれば、操作を再実行せず、まずRepository・Branch・Commit・Remote・PRの実状態を再取得して差分を照合する。Workerは製品Task状態を直接変更せずCoordination BlockerをCoordinatorへ返す。正式な製品Taskの`WAITING`を含む状態遷移は、要件・Ticket・Coordinatorの正式手順に従い、このSkillで一律に禁止または強制しない。

## 機械的な確認

対象Pathを絞って、少なくとも次を確認する。

```sh
git status --short
git diff --cached --check
git diff --check
git diff --name-status GROUP_BASE...GROUP_HEAD
git diff --cached --name-status
git diff --name-status
git ls-files --others --exclude-standard -- SCOPE_PATH
```

必要な範囲のDiffを読み、次を確認する。

- 変更Pathが予約ScopeとCommit対象に一致する
- Group Branchが記録済みBaseからの専用統合先であり、Integration targetへ直接実装された差分がない
- Group BranchのBranch名／refとIntegration targetのBranch名／refが異なる
- staged、unstaged、untrackedの各Pathと内容をScope分類し、未検査の新規FileをCommitまたはPR対象に含めない
- 誤ったTicket、Summary、生成物、秘密情報、利用者の既存変更を含まない
- Conflict marker、unmerged path、想定外のRemote更新がない
- Acceptance Criteriaごとに実装、Test、Evidenceが対応する
- Validationが変更後の同じ内容へ実行され、検証後に内容が変わっていない

検証後にConflict解消、Rebase、Squash、Cherry-pick、追加修正を行った場合は、変更識別子と対象内容を再確認し、必要なVerifier／Evaluatorを再実行する。Draft PR作成だけではDONEにしない。

## 統合の判断

- 依存、Acceptance、Validation、Summary／Ticket状態、差分、競合、統合先の全条件が揃ったときだけ統合可能とする。
- 子成果の統合先は専用Group Branchに限定し、PR準備時のsourceはGroup Branch、targetは記録済みIntegration targetとする。子Ticketが一件または逐次実装でもこの条件を省略しない。
- Group BranchとIntegration targetのBranch名／refが同一の場合は、他のGateが成功していても統合せず、Coordinatorへ返す。
- 条件が一つでも欠けた場合は`BLOCKED` Report、`CHANGES_REQUESTED`、またはCoordinatorの追加Taskへ戻し、無理にMerge、Commit、Pushしない。
- Conflictは正本とScopeを確認してから解消する。Coordinator所有のMetadata、Ticket状態、`EXECUTION_ORDER.md`をWorkerが勝手に解決しない。
- 統合後は、Group BranchのHead、統合先のRemote SHA、統合方法、時刻、変更識別子、ValidationをEvidenceへ記録する。
- Force Push、自動Merge、未確認のBranch／Worktree削除を行わない。

## Commit／Push／PR

明示許可がある場合でも、直前に対象Repository、Branch、Commit対象Path、Base／Head、送信データを再確認する。許可がない場合は、ローカル検証とPR準備情報の作成までに留める。

PR作成に使う手段は、Repositoryと実行環境で既に確立された認証済みの連携、CLI、またはScriptを先に確認して選ぶ。特定のCLIが利用できないことだけを理由に、Browser操作、Credential抽出、独自API呼び出しへ推測で切り替えない。確立済みの手段が利用不能なら、未作成のまま事実と必要な復旧条件を利用者へ返す。

PR準備情報には次を含める。

- 目的、親／子Ticket、Group Branch、統合先、Base／Head
- 変更PathとScope外変更がない根拠
- Acceptance CriteriaごとのValidation、未確認事項、Summary／Evidence
- Conflict／統合状態、Remote SHA、CI結果または未実行理由
- 残るRisk、次のAction、必要な承認

PRを作成する場合は、sourceを専用Group Branch、targetをTask contextへ記録したIntegration targetとする。Group Branch作成・統合・PR準備の通常工程化は、Commit、Push、PR作成、Branch／Worktree削除、外部接続の許可範囲を拡張しない。

Commit、Push、PR作成の結果通知が失われた場合は、Repository、Branch、Commit、PRの実状態を取得して照合する。操作を無条件に再実行せず、不一致ならWorkerは製品Taskを直接変更せずCoordination BlockerとしてCoordinatorへ返す。正式な製品Task状態の`WAITING`を含む遷移は、要件・Ticket・Coordinatorの正式手順に従う。このSkillの終点は、明示許可を受けたPR作成と引き渡しである。PR後のMerge、Baseline Map更新、製品Taskの完了判定はこのSkillの範囲外とし、別途依頼または正式Ticket scopeに含まれる場合だけ扱う。
