# AWOP-10-18-C3-F2-R1: Next.js Route分割後の相対Module解決

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 親チケット：AWOP-10-18
- 関連Ticket：AWOP-10-18-C3-F2
- 対応要件：なし（Repository統合互換性）
- 依存：AWOP-10-18-C3-F2

## 目的

C3-F2のRoute責務分割後に、Next.js Turbopackの`build:web`で追加内部Moduleを解決できない問題を修正する。Routeの入力検証、認証・認可、Project Scope、Domain呼出し、Response契約、Transaction境界は変更しない。

## Write Scope

- `src/app/api/projects/[projectId]/invites/route.ts`
- `src/app/api/projects/[projectId]/invites/route-input.ts`
- `src/app/api/projects/[projectId]/invites/route-serialization.ts`
- `src/app/api/projects/[projectId]/requests/route.ts`
- `src/app/api/projects/[projectId]/requests/route-input.ts`
- `src/app/api/projects/[projectId]/requests/route-serialization.ts`
- `src/app/api/projects/[projectId]/roles/route.ts`
- `src/app/api/projects/[projectId]/roles/route-input.ts`
- `src/app/api/projects/[projectId]/roles/route-serialization.ts`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F2-R1/`

## 対象

- [x] Next.js/Turbopackが9つのRoute関連Module間の相対Importを解決できるようにする
- [x] TypeScriptのWeb向けModule解決と既存のRepository compiled検証を維持する
- [x] 既存のRoute入力、認証・認可、CSRF、Project Scope、Response serializationの実行経路を維持する
- [x] F2で追加した内部Moduleの責務境界を変えず、不要な再Export、互換Layer、依存Packageを追加しない

## 対象外

- API／Session／Role／Capability／Project Scope／Persistence契約、Schema、Migrationの変更
- Route Handlerの挙動、認証・認可方針、外部Service、Product Testの仕様変更
- Write Scope外のSource、requirements、Ticket、Summaryの書換え
- `npm run check`全体回帰の子Ticket内での反復実行

## 受け入れ条件

- [x] `npm run build:web`がRoute内部Module解決エラーなく成功する
- [x] `npm run typecheck:web`と対象Routeの既存Unit／Integration Testが成功する
- [x] 既存のRoute公開Export、入力検証、認証・認可、CSRF、Project Scope、Response契約に変更がない
- [x] Write Scope外の差分、不要な依存Package、重複経路がない
- [x] Summaryに原因、変更Module、契約維持、Validation結果を記録する

## 検証

- [x] `npm run typecheck:web`
- [x] `npm run build:web`
- [x] Invite／Request／Role Routeの対応Testを局所実行する
- [x] `git diff --check`

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 起点Ticket：`AWOP-10-18-C3-F2`
- 起点Evidence：統合Snapshotの`npm run check`で、`src/app/api/projects/[projectId]/invites/route.ts`、`requests/route.ts`、`roles/route.ts`から`route-input.js`／`route-serialization.js`を解決できず、`build:web`が失敗した。

## Coordinator受入確認

- Report `implementation-tasks/runtime/worker-host/worker-1/AWOP-10-18-C3-F2-R1/attempt-01/coordination-report.json` とSummary `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F2-R1/20260904T051514Z-worker-1.md`を確認した。
- 実差分はWrite Scope内の8つのRoute ModuleとSummaryに限定され、9つ目の`requests/route-input.ts`は相対Import変更が不要なため未変更である。
- 拡張子付き相対Importを既存`@/src/...` aliasへ統一し、Next.js/TurbopackのRoute Module解決を修正した。Web側はaliasを解決し、compiled側は既存rewriteで`.js`相対Importになることを確認した。
- Route公開Export、入力検証、認証・認可、CSRF、Project Scope、Response／Transaction契約、F2の責務境界に変更がないことを実差分から確認した。
- Worker Validation：`npm run typecheck:web`、`npm run build:web`、`npm run build:repository-remaining:compiled`、Invite／Request／Role compiled Test 9 pass・22 skip・0 fail、対象ESLint、`git diff --check`が成功。Dedicated DBのSkipは既存opt-in条件による。
