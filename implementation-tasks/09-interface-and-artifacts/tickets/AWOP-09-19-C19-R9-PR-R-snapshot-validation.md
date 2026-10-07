# AWOP-09-19-C19-R9-PR-R: runnerのR9 PR Snapshot統合検証

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/initial-analysis-progress-20261006
- PR Delivery Branch：delivery/map-evidence-r9-20261007
- 優先度：P1
- 見積もり：1人日
- 対応要件：親R9-PR、受入済みR9
- 対応AC：親R9-PRの依存固定とSnapshot検証
- 依存：AWOP-09-19-C19-R9-PR-P

## 目的

既存のdirty Session Worktreeを保持し、独立したPR用Snapshotの依存と必要Validationを揃える。

## Write Scope

Reportは実際のlinked worktreeをGit rootとする相対Pathで提出する。以下はその入力/変更Scopeであり、元Session Worktree側への書込許可ではない。

- `package.json`
- `package-lock.json`
- `src/runtime/request-intake-conversation.ts`
- `tests/unit/request-intake-conversation.test.ts`

- `dist/r9-pr-integration/` の生成物・ローカル依存。tracked変更はpackage.json/package-lock.jsonのみ。Source/Testの問題があれば編集前にCoordinatorへ原因を報告する。

## 作業

実コマンドのCWDはSession Worktree内dist/r9-pr-integration。CoordinatorがOwner Git common directoryを共有するlinked worktreeとR9限定Source/Testを準備済み。Branch delivery/map-evidence-r9-20261007とBaseを確認する。元Session Worktree、通常checkout、稼働中RunnerのSource/依存、他者差分を変更しない。Commit/Push/PRはCoordinator担当でWorkerは行わない。

親のCoordinator記録に供給されるProtocol Commit SHAをpackage/lockの@awop/protocolへ固定する。公開依存をlocal file/pathへ変えない。必要な初回Installのみ行い、元Session node_modulesを共有して書き換えない。必要な型検査、対象Test、LintをPR Snapshotで実行する。既存広範な成功Testは担当交代だけで反復せず、CIに必要全体回帰を委譲できる。test compileとrequest-intake provider/transportの対象Test、runtime buildを確認する。Native/署名/Installed更新は不要。

## 受け入れ条件

- [x] Base/Branch、限定Scopeと独立依存を確認し、R9のPR Snapshotが必要な型検査/build/対象Test/Lint（Ownerに設定がある場合）に成功する。
- [x] Consumerは供給されたProtocol Commitをpackage/lockで固定し、他の依存変更を持ち込まない。Protocol側はこの条件の対象外。
- [x] 実コマンド・結果と未確認CI/DBを区別したcompleted Reportを提出する。実行失敗や修正途中はpartialで戻し、外部前提以外でblockedにしない。

## 検証

- [x] 上記Snapshotの必要局所検証、git diff --check、tracked変更のScope確認。外部AIや実会話は送信しない。

## Coordinator供給Protocol

Protocol受入済みCommitは36e17c6bb2956c679b6d42060e1c040d0d5fc04c。依存URLはgithub:awop-work/awop-protocol#36e17c6bb2956c679b6d42060e1c040d0d5fc04c。公開GitHubへPush済みの固定Commitをmanifestとlockへ揃える。Local install/cache不足は具体的実行結果を返し、依存URLをローカル参照へ迂回しない。共有node_modulesを変更せず独立Installを行う。

## CoordinatorのValidation適用判断

Runnerのpackage/CIにLint設定・Commandがないことを確認した。Lintは適用対象外で、新たなLint導入を本Ticketへ追加しない。独立npm ciでProtocol prepare/buildが成功、manifest/lockの指定SHAと他依存不変を確認。typecheck/test compile/runtime build/対象52件成功、diff checkを受入Evidenceとする。Reportのcompleted handoffだけを整え、成功済み検証の再実行やSource変更は不要。

## Coordinator受入

attempt-02 completed handoffを回収し、独立PR Snapshotの4ファイル、固定SHA/lock integrity、他依存不変を照合した。npm ciのGit prepare/build、typecheck、compile/runtime build、52件成功を再利用し、Lint非適用の判断を記録した。SourceはCommit 4b8bdd86376249bf67fbc23821233296b3c6be26でGitHubへPushし、Runner PR #51を作成済み。全体回帰はPR CIへ委譲する。
