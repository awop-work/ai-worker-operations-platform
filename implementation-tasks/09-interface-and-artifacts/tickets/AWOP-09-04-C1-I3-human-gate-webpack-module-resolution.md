# AWOP-09-04-C1-I3: Human Gate Webpack Module Resolution

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 種別：C1 Integration Follow-up
- 対応要件：`requirements/09-interface-and-artifacts.md` 14.1
- 対応AC：AC-11、AC-22
- 親チケット：AWOP-09-04-C1
- 関連親チケット：AWOP-09-04
- 依存：AWOP-09-04-C1-I1、AWOP-09-04-C1-I2、AWOP-09-04-C1 attempt-04
- 所有Repository：`awop-web`

## 目的

NodeNext Testが要求する明示的`.js` relative importと、Next webpackがTypeScript sourceをbundleする解決規則を両立させ、Human Gate UIを既存Web buildへ接続する。

## Write Scope

- `next.config.ts`（既存rewritesを維持したまま、webpackの`.js` requestを`.ts`／`.tsx`／`.js`へ解決する最小設定だけ）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-04-C1-I3/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

上記以外のPath、C1 UI／adapter／logic／Test、C2設定画面、Package／Lockfile、Control Plane、Protocol、Ticket statusは変更しない。Turbopack／webpackの一般的な再設計、新Package、Alias体系の追加は行わない。

## 対象

- [ ] 既存`next.config.ts`のdevelopment API rewriteを保持する
- [ ] C1の明示的`.js` relative importをwebpack buildでTypeScript sourceへ解決する
- [ ] NodeNext test出力とNext webpack buildの双方を同じsource snapshotで成立させる

## 受け入れ条件

- [ ] C1の`npm run test`が成功する明示的`.js` importを変更せず、`npx next build --webpack`が成功する
- [ ] Project settings、Request／Approval、既存Routeのbuildを壊さない
- [ ] Package／Lockfile、Runtime API、Domain／認可、Browser DTOを変更しない

## 検証

- [ ] `npm run test`
- [ ] `npm run typecheck`
- [ ] 対象Lint
- [ ] `npx next build --webpack`
- [ ] `git diff --check`
