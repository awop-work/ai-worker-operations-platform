# AWOP-02-05-D3: Invite API／DB Integration

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/02-project-access.md` 4.2、4.3、`requirements/09-interface-and-artifacts.md` 15.5、16.4
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-05
- 依存：AWOP-02-05-D2、AWOP-02-06検証Port、API契約、Invite Audit契約、W5共有Build登録

## 目的

D0〜D2を専用`awop_test`、承認済みの最小API、Compiled Test入口、Fixture Cleanupへ接続し、親ACの正常系・否定系・同時受諾・RollbackのEvidenceを作る。

## Write Scope

API契約承認後に次の候補PathをCoordinatorが正式予約する。

- `src/app/api/projects/[projectId]/invites/route.ts`
- `src/app/api/projects/[projectId]/invites/[inviteId]/route.ts`
- `src/app/api/invites/[token]/route.ts`
- `src/app/api/invites/[token]/accept/route.ts`
- `src/app/api/invites/[token]/decline/route.ts`
- `tests/integration/awop-02-05-invite-lifecycle.test.ts`
- `tsconfig.awop-02-05.json`
- `implementation-tasks/summaries/AWOP-02-05-D3/`
- `package.json`のAWOP-02-05専用Build／Test登録部分だけ

共有Composition、共有Package登録、09-01の汎用API、09-07のMail、09-10のAudit Writerが必要になった場合は、実装を広げずCoordinatorへ返す。

## 受け入れ条件

- [ ] Browser Session、Project Membership／Role、Invite serviceの順にServer側で認可し、Client指定Project IDやRole文字列だけで認可しない
- [ ] 参加前のToken Read／拒否／受諾応答は最小情報と安全なErrorだけを返し、Project名・存在・Project内Dataを推測可能にしない
- [ ] 専用DBでMigration、発行、再発行、取消し、拒否、期限境界、Issuer失効、Token再利用、同時受諾、Membership一件、Rollback、Cleanupを確認する
- [ ] Compiled Test discovery、Build、Lint、Typecheck、明示的DB opt-inを確認し、Skip／未実行／ErrorをPASSへ変換しない
- [ ] Token／Code／Project内DataをTest Log、Evidence、Mail payloadへ記録しない

## 検証

- [ ] `npm run db:validate`
- [ ] 専用`awop_test`のMigration／reset／Integration Test／Fixture Cleanup
- [ ] `npm run lint`、`npm run typecheck`、`npm run check:decisions`、`git diff --check`
- [ ] API／DBのCompiled Test入口が一度だけ登録され、他Groupの設定を上書きしないこと

## 対象外

09-01の汎用API契約、09-07のMail送信／Retry、画面、OAuth、確認Code生成／照合、Runner、Map、Human Gate、横断E2E、Audit Writer、外部Service。

## 実装停止条件

09-01またはCoordinator承認済みの最小API契約、09-10のInvite Audit分類、AWOP-02-06の確認Code検証Port、W5のSchema／Migration／Package登録が揃うまで、Route候補を正式Scopeへ変換しない。
