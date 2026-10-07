# AWOP-09-19-C19-R9-PR-P: protocolのR9 PR Snapshot統合検証

- 状態：DONE
- 所有Repository：awop-protocol
- Environment Profile：none
- Group Branch：coordination/initial-analysis-progress-20261006
- PR Delivery Branch：delivery/map-evidence-r9-20261007
- 優先度：P1
- 見積もり：1人日
- 対応要件：親R9-PR、受入済みR9
- 対応AC：親R9-PRの依存固定とSnapshot検証
- 依存：AWOP-09-19-C19-R9-P

## 目的

既存のdirty Session Worktreeを保持し、独立したPR用Snapshotの依存と必要Validationを揃える。

## Write Scope

Reportは実際のlinked worktreeをGit rootとする相対Pathで提出する。以下はその入力/変更Scopeであり、元Session Worktree側への書込許可ではない。

- `runner-api/request-intake-contract.ts`
- `tests/request-intake-contract.test.ts`

- `dist/r9-pr-integration/` の生成物・ローカル依存。Source/Testの変更は必要な既存Validation失敗だけに限定。

## 作業

実コマンドのCWDはSession Worktree内dist/r9-pr-integration。CoordinatorがOwner Git common directoryを共有するlinked worktreeとR9限定Source/Testを準備済み。Branch delivery/map-evidence-r9-20261007とBaseを確認する。元Session Worktree、通常checkout、稼働中RunnerのSource/依存、他者差分を変更しない。Commit/Push/PRはCoordinator担当でWorkerは行わない。

R9の2ファイルだけがtracked差分であることを確認し、typecheck/build/Protocolの全TestをこのPR Snapshotで実行する。node_modulesは既存TypeScript入力のread-only再利用。Protocolのgit依存Consumerがprepareで新契約を生成できることを確認する。

## 受け入れ条件

- [x] Base/Branch、限定Scopeと独立依存を確認し、R9のPR Snapshotが必要な型検査/build/対象Test/Lintに成功する。
- [x] Consumerは供給されたProtocol Commitをpackage/lockで固定し、他の依存変更を持ち込まない。Protocol側はこの条件の対象外。
- [x] 実コマンド・結果と未確認CI/DBを区別したcompleted Reportを提出する。実行失敗や修正途中はpartialで戻し、外部前提以外でblockedにしない。

## 検証

- [x] 上記Snapshotの必要局所検証、git diff --check、tracked変更のScope確認。外部AIや実会話は送信しない。

## Coordinator受入

linked worktreeのBase/Branchと2ファイル差分を確認。Workerのtypecheck/build、119件全成功、pack内容、local git clone→prepare→Consumer import確認を再利用。Reportは実linked root相対PathでScopeを照合し回収した。通常npm git依存InstallはWorkerオフラインcache不足で未確認のため、公開固定SHAのInstallはConsumer子Ticketで確認する。Protocol Sourceに追加修正はない。
