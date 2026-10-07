# AWOP-09-19-C19-R9-PR-C: control-planeのR9 PR Snapshot統合検証

- 状態：DONE
- 所有Repository：awop-control-plane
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
- `src/control-server/request/request-intake-context.ts`
- `src/control-server/request/request-intake-map-evidence.ts`
- `src/control-server/request/request-intake-result-ingress.ts`
- `src/control-server/request/supervisor/supervisor-proposal-validation-core.ts`
- `tests/unit/request-intake-context.test.ts`
- `tests/unit/request-intake-result-ingress.test.ts`
- `tests/integration/request-intake-conversation.test.ts`

- `dist/r9-pr-integration/` の生成物・ローカル依存。tracked変更はpackage.json/package-lock.jsonのみ。Source/Testの問題があれば編集前にCoordinatorへ原因を報告する。

## 作業

実コマンドのCWDはSession Worktree内dist/r9-pr-integration。CoordinatorがOwner Git common directoryを共有するlinked worktreeとR9限定Source/Testを準備済み。Branch delivery/map-evidence-r9-20261007とBaseを確認する。元Session Worktree、通常checkout、稼働中RunnerのSource/依存、他者差分を変更しない。Commit/Push/PRはCoordinator担当でWorkerは行わない。

親のCoordinator記録に供給されるProtocol Commit SHAをpackage/lockの@awop/protocolへ固定する。公開依存をlocal file/pathへ変えない。必要な初回Installのみ行い、元Session node_modulesを共有して書き換えない。必要な型検査、対象Test、LintをPR Snapshotで実行する。既存広範な成功Testは担当交代だけで反復せず、CIに必要全体回帰を委譲できる。Coordinatorが隔離awop_test bootstrapでPR SnapshotのDB48件を確認するので、専用DB入力なしのskipを成功と記録しない。

## 受け入れ条件

- [x] Base/Branch、限定Scopeと独立依存を確認し、R9のPR Snapshotが必要な型検査/build/対象Test/Lintに成功する。
- [x] Consumerは供給されたProtocol Commitをpackage/lockで固定し、他の依存変更を持ち込まない。Protocol側はこの条件の対象外。
- [x] 実コマンド・結果と未確認CI/DBを区別したcompleted Reportを提出する。実行失敗や修正途中はpartialで戻し、外部前提以外でblockedにしない。

## 検証

- [x] 上記Snapshotの必要局所検証、git diff --check、tracked変更のScope確認。外部AIや実会話は送信しない。

## Coordinator供給Protocol

Protocol受入済みCommitは36e17c6bb2956c679b6d42060e1c040d0d5fc04c。依存URLはgithub:awop-work/awop-protocol#36e17c6bb2956c679b6d42060e1c040d0d5fc04c。公開GitHubへPush済みの固定Commitをmanifestとlockへ揃える。Local install/cache不足は具体的実行結果を返し、依存URLをローカル参照へ迂回しない。共有node_modulesを変更せず独立Installを行う。

## Coordinator受入

attempt-01 Reportを回収し、PR SnapshotのSource/Test 7ファイルと固定Protocol package/lockだけの差分を確認。独立npm ci、Repository build、14件Unit、対象Lintとdiff checkの成功を再利用した。DB bootstrap実行時にSnapshotのPrisma Clientがstubだったため公式db:generateを実行し、生成Clientで専用awop_testの一意な隔離schemaを使用した。PR用Runnerの.test-distを供給し、48件成功、失敗/cancelled/skip/todoは0、exit0。開発DBは変更せず、schemaはfinallyで削除した。全体回帰はPR CIへ委譲する。
