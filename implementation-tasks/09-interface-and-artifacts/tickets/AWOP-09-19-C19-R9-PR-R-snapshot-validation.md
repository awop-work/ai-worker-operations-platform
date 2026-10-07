# AWOP-09-19-C19-R9-PR-R: runnerのR9 PR Snapshot統合検証

- 状態：BACKLOG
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

- `dist/r9-pr-integration/` の生成物・ローカル依存。tracked変更はpackage.json/package-lock.jsonのみ。Source/Testの問題があれば編集前にCoordinatorへ原因を報告する。

## 作業

実コマンドのCWDはSession Worktree内dist/r9-pr-integration。CoordinatorがOwner Git common directoryを共有するlinked worktreeとR9限定Source/Testを準備済み。Branch delivery/map-evidence-r9-20261007とBaseを確認する。元Session Worktree、通常checkout、稼働中RunnerのSource/依存、他者差分を変更しない。Commit/Push/PRはCoordinator担当でWorkerは行わない。

親のCoordinator記録に供給されるProtocol Commit SHAをpackage/lockの@awop/protocolへ固定する。公開依存をlocal file/pathへ変えない。必要な初回Installのみ行い、元Session node_modulesを共有して書き換えない。必要な型検査、対象Test、LintをPR Snapshotで実行する。既存広範な成功Testは担当交代だけで反復せず、CIに必要全体回帰を委譲できる。test compileとrequest-intake provider/transportの対象Test、runtime buildを確認する。Native/署名/Installed更新は不要。

## 受け入れ条件

- [ ] Base/Branch、限定Scopeと独立依存を確認し、R9のPR Snapshotが必要な型検査/build/対象Test/Lintに成功する。
- [ ] Consumerは供給されたProtocol Commitをpackage/lockで固定し、他の依存変更を持ち込まない。Protocol側はこの条件の対象外。
- [ ] 実コマンド・結果と未確認CI/DBを区別したcompleted Reportを提出する。実行失敗や修正途中はpartialで戻し、外部前提以外でblockedにしない。

## 検証

- [ ] 上記Snapshotの必要局所検証、git diff --check、tracked変更のScope確認。外部AIや実会話は送信しない。
