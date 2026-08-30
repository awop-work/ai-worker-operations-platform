# AWOP-02-07-D1: Browser Session Project Scope入口

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.5
- 対応AC：20.1共通安全確認
- 親チケット：AWOP-02-07
- 依存：AWOP-02-07-D0、AWOP-02-01、AWOP-02-02、AWOP-02-03-D1

## 目的

認証済みApplication SessionからUserを確定し、active Membership、Role／Permission、対象Record ProjectをD0の判定へ接続する。

## Write Scope

- `src/control-server/authorization/project-scope-browser.ts`
- `tests/unit/project-scope-browser.test.ts`
- `tsconfig.repository-remaining.json`のD1 Unit Test登録部分だけ

`project-authorization.ts`、Session発行／Cookie／CSRF、Membership／Role Mutation、API Routeは変更しない。

## 受け入れ条件

- [x] SessionのUser、期限、Restore Generation、active Membership、Role／PermissionをServer側で再確認する
- [x] 同一UserのProjectごとのMembershipと権限を混ぜず、Project IDを選択条件だけに使う
- [x] 未参加、LEFT／REVOKED、期限切れ、Generation不一致、未知Operation、Record越境を情報非開示で拒否する
- [x] D0と同じ判定結果と外部拒否形を使う

## 検証

- [x] Project A／Bの参加差、Role差、既知ID列挙、Session失効、Generation、Record越境のUnit Test
- [x] `npm run lint`、`npm run typecheck`、`git diff --check`

## 実装停止条件

AWOP-02-03-D1のAuthorization Read契約が受入済みになるまで開始しない。
