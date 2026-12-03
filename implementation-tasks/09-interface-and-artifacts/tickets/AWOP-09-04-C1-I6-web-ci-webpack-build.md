# AWOP-09-04-C1-I6: Web CI Webpack Build接続

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 種別：Parent Integration Follow-up
- 対応要件：`requirements/09-interface-and-artifacts.md` 14.1
- 対応AC：AC-11、AC-22
- 親チケット：AWOP-09-04
- 関連チケット：AWOP-09-04-C1、AWOP-09-04-C1-I3
- 依存：AWOP-09-04-C1-I3、AWOP-09-04-C1-I5、Web PR #5最終Head `9e789b2`
- 所有Repository：`awop-web`

## 目的

I3で確定したwebpackのNodeNext `.js`解決を標準`npm run build`とPR CIから使用し、AWOP-09-04のWeb親Snapshotを通常Gateでbuild可能にする。

## Write Scope

- `package.json`（既存`build` scriptへwebpack modeを明示する最小変更だけ）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-04-C1-I6/`（Coordinator回収時に生成するSummaryだけ）

上記以外のPackage script、Dependency／Lockfile、Next設定、Application source、Test、CI Workflow、Ticket statusは変更しない。

## 対象

- [ ] 標準`npm run build`をI3で検証済みのwebpack構成へ接続する
- [ ] `npm run check`のBuild段階をCIと同じ入口で成功させる

## 対象外

- Turbopack設定またはAlias体系の新設
- Application source、API／DTO、画面挙動の変更
- 新PackageまたはLockfile変更

## 受け入れ条件

- [ ] `npm run build`がHuman Gate、Dashboard、Request、Project／Runner設定Routeを含め成功する
- [ ] `npm run check`が標準CI入口として成功する
- [ ] I3のwebpack extension alias、既存development rewrite、Runtime挙動を変更しない

## 検証

- [ ] `npm run build`
- [ ] `npm run check`
- [ ] `git diff --check`

## 実装メモ

Next.js 16の既定Turbopackと既存webpack設定の不一致を、検証済みwebpack modeの明示だけで解消する。別Bundler対応へScopeを広げない。
