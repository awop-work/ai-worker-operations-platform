# AWOP-05-10-R53: Runner連携検証が読むClaim RouteをTest Buildへ含める

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop
- 依存：AWOP-05-10-R45（DONE）
- 対応要件：requirements/05-local-runner.md、全差分PR反映依頼
- 見積もり：0.5人日

## 目的

R52の実Control Plane loader acceptanceが、`dist/control-plane-tests/src/app/api/runner/v1/tasks/claim/route-implementation.js` 不在で失敗。Sourceには正式Claim Routeが存在するがtsconfigのIncludeから到達せず、通常Test Buildに生成されない。既存Test BuildへClaim Routeだけを含め、Production sourceを変更せず最終連携検証を可能にする。

## Write Scope

- `tsconfig.control-plane-tests.json`

## 受け入れ条件

- [x] 正式Claim Routeを既存Test型検査・Buildへ含め、指定compiled routeが生成される
- [x] Test型検査・既存Test Build・diff checkが成功。Runtime SourceやDB、認可条件を変更しない

## READY判定・制約

R45 DONE、Worker-2 IDLE、R52のRunner Testと非重複。生成物はCommitしない。WorkerのDB操作・外部接続・Commit／Pushは禁止。Coordinatorが生成後にR52の最終loader acceptanceを実行する。

## Coordinator受入

attempt-01回収済み。差分はTest Build include一行のみ。型検査・既存Build・指定compiled route生成・diff check成功。CoordinatorがR52の実compiled module連携を実行しpass1／fail0／skip0。製品Source・DB変更なし。
