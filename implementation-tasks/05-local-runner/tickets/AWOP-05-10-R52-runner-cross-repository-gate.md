# AWOP-05-10-R52: Cross Repository検証を通常Runner CIから分離

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- 依存：AWOP-05-10-R46、R51（DONE）
- 対応要件：requirements/05-local-runner.md、全差分PR反映依頼
- 見積もり：0.5人日

## 目的

PR #48 Head13052edはIntegration172件、fail0、pass171、skip1でCIのskip不可Gateが失敗。階層下収集に含まれた `shared Control Plane loader resolves compiled production modules` は別RepositoryのAWOP_CONTROL_PLANE_ROOTを要求し、通常Runner CIにそのビルドはない。通常CIのzero-skip条件を緩めず、外部ビルドを要する検証を専用acceptance Testへ分離する。必須実連携はCoordinatorが最終Control Planeビルドを指定し実行する。

## Write Scope

- `tests/integration/parent-cli-task-gate/parent-cli-runner-http.test.ts`
- `tests/acceptance/shared-control-plane-loader.test.ts`
- `README.md`

## 受け入れ条件

- [x] 外部ビルド依存Testだけをacceptanceへ移し、他の通常Integrationを保持。skip条件を廃止し、専用Testは入力不足時failする
- [x] READMEに専用Testの前提と直接実行方法を記載。通常CIのzero-skip条件と階層下収集、helper安全条件を保持
- [x] 型検査・compile・対象ローカルHTTP Testがskipなし成功し、専用Testの入力不足時failを確認。最終外部ビルド指定の実行はCoordinatorが確認

## 制約・READY判定

Workerは実ユーザーApp・外部接続・DB・配布・Commit・Pushを行わず、製品Codeは変更しない。tsconfigが新Testを含めることを確認。R46/R51 DONE、全Worker IDLE、Scope非重複。最終Control Plane Sourceとcompiled buildが保存され、Coordinatorが専用Gateを所有する。Testを削除するだけでCIを成功化しない。

## Coordinator受入

attempt-01回収済み。外部依存Testのみacceptanceへ移動し、入力不足ではfailすることを確認。型検査・compile・通常HTTP5件pass／skip0、zero-skip CIと収集globを保持。R53の最終Control Plane Buildを指定し、Coordinatorが実Production module loaderを実行してpass1／fail0／skip0。外部API・DB・実AIは使用しない。
