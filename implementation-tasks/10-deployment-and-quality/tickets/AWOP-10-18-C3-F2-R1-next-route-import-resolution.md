# AWOP-10-18-C3-F2-R1: Next.js Route分割後の相対Module解決

- 状態：IN_PROGRESS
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
- `implementation-tasks/summaries/AWOP-10-18-C3-F2-R1/`

## 対象

- [ ] Next.js/Turbopackが9つのRoute関連Module間の相対Importを解決できるようにする
- [ ] TypeScriptのWeb向けModule解決と既存のRepository compiled検証を維持する
- [ ] 既存のRoute入力、認証・認可、CSRF、Project Scope、Response serializationの実行経路を維持する
- [ ] F2で追加した内部Moduleの責務境界を変えず、不要な再Export、互換Layer、依存Packageを追加しない

## 対象外

- API／Session／Role／Capability／Project Scope／Persistence契約、Schema、Migrationの変更
- Route Handlerの挙動、認証・認可方針、外部Service、Product Testの仕様変更
- Write Scope外のSource、requirements、Ticket、Summaryの書換え
- `npm run check`全体回帰の子Ticket内での反復実行

## 受け入れ条件

- [ ] `npm run build:web`がRoute内部Module解決エラーなく成功する
- [ ] `npm run typecheck:web`と対象Routeの既存Unit／Integration Testが成功する
- [ ] 既存のRoute公開Export、入力検証、認証・認可、CSRF、Project Scope、Response契約に変更がない
- [ ] Write Scope外の差分、不要な依存Package、重複経路がない
- [ ] Summaryに原因、変更Module、契約維持、Validation結果を記録する

## 検証

- [ ] `npm run typecheck:web`
- [ ] `npm run build:web`
- [ ] Invite／Request／Role Routeの対応Testを局所実行する
- [ ] `git diff --check`

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 起点Ticket：`AWOP-10-18-C3-F2`
- 起点Evidence：統合Snapshotの`npm run check`で、`src/app/api/projects/[projectId]/invites/route.ts`、`requests/route.ts`、`roles/route.ts`から`route-input.js`／`route-serialization.js`を解決できず、`build:web`が失敗した。
