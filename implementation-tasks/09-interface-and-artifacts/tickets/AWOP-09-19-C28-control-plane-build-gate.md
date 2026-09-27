# AWOP-09-19-C28: Control Plane標準Build Gateの復旧

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C27
- 所有Repository：`awop-control-plane`

## Dispatch準備

C27はDONE。Control Plane Group Branch `coordination/awop-09-19-ui-review-followup`のHead `63852490798c6cdde8a9abd43f71855eca4154e4`で、`APP_BASE_URL=http://127.0.0.1:3000 npm run check`はArchitecture・Lint・regular Test（1285 pass、106 DB Gate skip）まで成功し、最後の標準`next build`がTurbopack内部panicで失敗した。同一Head・同一設定の`next build --webpack`はProduction Routeを含め成功した。依存・専用DB・外部接続は不要。RunnerのC11-D1-R2とWrite Scopeが非重複であるため、`none`／`control-plane`でDispatchできる。

## 目的

Control Planeの標準Build入口を、実際に成功するProduction Builderへ接続し、AWOP-09-19の統合Gateを通常Commandで完走できるようにする。

## Write Scope

- `package.json`（`build:web:compiled`のBuilder選択だけ）

## 対象

- [x] `npm run build:web:compiled`、`npm run build`、`npm run check`が同じWebpack Production Buildを使う
- [x] `APP_BASE_URL`の既存必須検査、API Route、Server側の認可・秘密情報境界は変えない

## 対象外

- Turbopack本体・Next.js依存Versionの変更、Runtime機能や公開APIの追加
- DB Gateのskipを成功扱いに変更すること

## 受け入れ条件

- [x] 現行Group Branch Head上で`APP_BASE_URL=http://127.0.0.1:3000 npm run check`がexit 0となり、regular Test件数とDB Gateのskip数を記録する
- [x] `APP_BASE_URL=http://127.0.0.1:3000 npm run build:web:compiled`がProduction Routeを生成し、従来のWebpack成功と一致する
- [x] 変更はBuild scriptの局所差分で、`git diff --check`が通る

## 検証

- [x] 標準`npm run check`と`npm run build:web:compiled`、`git diff --check`

## 実装メモ

`APP_BASE_URL`未設定によるConfigurationErrorは既存の正常な検査であり、このTicketで緩めない。Turbopack内部panicと混同せず、同一設定で比較する。

## Coordinator Review

- attempt-01は`package.json`のBuilder選択変更により`build:web:compiled`と`build`の成功を報告した。一方で標準`npm run check`は1381 pass・3 fail・108 skipでexit 0に届かず、失敗Test名と原因の記載がなかった。変更のCommitもGroup Branchに未反映。TicketはIN_PROGRESSのまま、失敗箇所と再現性の特定、Scope限定Commit、同一Headでの再検証をattempt-02に依頼した。
- attempt-02は`package.json`だけのCommit `5c0fac5198c4d1af88d1b20a63c6e10c95c2ab92`をGroup Branchへ保存した。Worker作業ツリーでは別の未Commit差分を含むTestが3件失敗してpartialを返した。Coordinatorは同Commitのclean隔離checkoutで`APP_BASE_URL=http://127.0.0.1:3000 npm run check`を実行し、Architecture・Lint・Typecheck、regular Test 1285 pass／0 fail／106 DB Gate skip、Webpack Production BuildとRoute生成までexit 0を確認した。Workerが挙げたFinalizer queue Test 2件は追跡済みの同Headに存在せず、3件をこのCommitの失敗として扱わない。`git status --short`はclean、Base `6385249`からの`git diff --check`も成功。DB Gate自体の成功は各所有Ticketの専用DB Evidenceに依拠する。
