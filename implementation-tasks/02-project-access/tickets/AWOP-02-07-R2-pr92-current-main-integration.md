# AWOP-02-07-R2: PR #92 current main統合・D3専用DB再検証

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.5、`requirements/10-deployment-and-quality.md` 18.1
- 対応AC：親AWOP-02-07のBrowser／Runner／Queue／Artifact同一判定と否定系Evidence
- 親チケット：AWOP-02-07
- 依存：AWOP-02-07-R1、AWOP-06-03、AWOP-06-04、PR #92再レビュー指摘

## 目的

PR #92の発生元Branchへ、Coordinator確認時点の`origin/main`（#91／#90統合後Snapshot）を実Mergeし、D3専用Integration Testをその実装Snapshotで再実行する。Browser／Runnerの認可結果からQueue／Artifactへ渡るProject Context、拒否時の下流非到達、Queue rollback／cleanupが、current main統合後も成立することを証明する。

## Write Scope

- `tests/integration/awop-02-07-project-scope.test.ts`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-07-R2/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`origin/main`の非競合変更は、PR #92発生元Branchへの実Merge結果として保持する。Merge以外の製品コード、Schema／Migration、認可入口、Queue／Artifact Repository、Audit Writer、既存Ticket／Summary、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。競合が発生した場合は手動で製品コードを作り替えず、Coordinatorへ返す。秘密情報、環境値、ローカル絶対PathをTest／Logへ出さない。

## Coordinator開始ゲート（2026-09-08）

- PR #92 Headは`79fb397`、発生元Branchは`coordination/awop-02-07`、Integration targetは`main`であり、Branch／refは分離している。
- 現行`origin/main`は`2818d00`で、レビュー記載の#91 merge後`6d802b7`を含む。対象SnapshotはDispatch前に再確認する。
- AWOP-02-07-D0〜D3とR1、AWOP-06-03、AWOP-06-04の必要契約は受入済みで、専用loopback `awop_test`を利用できる。
- R1のWrite Scope（D3 Integration Test）と重複するため、R2は同じTestのcurrent main統合後Evidenceだけを担当し、認可挙動の新規実装は行わない。

## 対象

- [x] `origin/main`をPR #92発生元Branchへ実Mergeし、両方の意図を保持した競合なしSnapshotを作る
- [x] 統合後の実`claimTaskInTransaction()`／Artifact経路で、Browser／Runner認可が返す`ALLOWED.projectContext`をそのままQueue／Artifactへ渡すD3 Testを専用DBで再実行する
- [x] Browser／Runnerが`DENIED`のとき下流Repository呼出しが0回で、Queue／Artifact／AuditのDB／Volume副作用が不変であることを確認する
- [x] Queue claim collisionのRollbackとFixture Cleanupを含め、TestがSkipせず完走することを確認する

## 対象外

- 認可入口、Queue／Artifact Repository、Audit、Schema／Migration、Product codeの新規変更
- #91／#90の機能Ticket自体の再実装や別PRのReview対応
- Repository全体Full Checkの子Ticket内重複実行

## 受け入れ条件

- [x] PR #92発生元Branchに対象`origin/main`を親とする実Merge結果があり、unmerged pathとconflict markerがない
- [x] 統合後Snapshotで専用`awop_test`のD3 Integration 2/2（Browser／Runner認可→Queue／Artifact、DENIED no-call、副作用不変、Queue rollback／cleanup）が非Skip・失敗0で成功する
- [x] Testの正常系が独立した`createProjectContext`／`createProjectScopePrincipal`を認可根拠にせず、実認可入口の返却ContextだけでQueue／Artifactへ到達する
- [x] 変更後PR #92のBuild／Lint／Typecheck／Unit Testが成功し、current main統合後SnapshotのCI Evidenceを確認できる
- [x] Test／Error／AuditへToken、Credential、環境値、body、Path、PIDなどを記録しない

## 検証

- [x] `git merge-tree`または実Mergeによる競合／unmerged path確認（対象`origin/main`のrefを記録）
- [x] 専用loopback `awop_test`を明示opt-inしたD3 Integration 2/2（非Skip、Rollback／Cleanup含む）
- [x] 対象TestのLint／Typecheck、`git diff --check`
- [x] 変更後PR #92 CI（Build／Lint／Typecheck／Unit Test）

## 実装メモ

レビュー指摘はcurrent main統合後のEvidence不足であり、R1の認可済みContext接続実装を再変更しない。Merge後の専用DB Testは、#91で更新されたQueueのEligibility／operation replay境界を実際に通る同一Snapshotで実行する。PR CIが全体回帰を担うため、子TicketではRepository全体Commandを重複実行しない。

## Coordinator受入記録（2026-09-08）

- attempt-04のReport、Summary、実差分を突合し、Merge commit `4159a2b`、対象Integration Test、専用DB Evidenceを確認した。Workerによる製品コード・Schema／Migration変更はない。
- `awop_test` のD3 Integration 2/2（非Skip、失敗0、Rollback／Cleanup含む）、対象Lint／Typecheck、競合・conflict markerなし、`git diff --check`の成功を確認した。
- PR #92 head `f2f50ab` のBuild／Lint／Typecheck／Unit Testが全て成功し、merge stateが`CLEAN`であることを確認したため、R2の受入条件を満たした。
