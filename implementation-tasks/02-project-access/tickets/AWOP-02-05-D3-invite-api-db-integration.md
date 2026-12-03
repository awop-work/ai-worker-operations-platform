# AWOP-02-05-D3: Invite API／DB Integration

- 状態：DONE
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
- `src/auth/server-bootstrap.ts`のInvite route composition接続部分だけ
- `src/auth/server-runtime-owner.ts`のInvite dependency forwarding部分だけ
- `tests/integration/awop-02-05-invite-lifecycle.test.ts`
- `tests/unit/auth-server-runtime-owner.test.ts`のInvite dependency forwarding確認部分だけ
- `tsconfig.awop-02-05.json`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-05-D3/`
- `package.json`のAWOP-02-05専用Build／Test登録部分だけ

共有Package登録、09-01の汎用API、09-07のMail、09-10のAudit Writerが必要になった場合は、実装を広げずCoordinatorへ返す。Auth Server compositionのInvite route接続は本レビュー対応の正式Scopeとする。

## 受け入れ条件

- [x] Browser Session、Project Membership／Role、Invite serviceの順にServer側で認可し、Client指定Project IDやRole文字列だけで認可しない
- [x] 参加前のToken Read／拒否／受諾応答は最小情報と安全なErrorだけを返し、Project名・存在・Project内Dataを推測可能にしない
- [x] 専用DBでMigration、発行、再発行、取消し、拒否、期限境界、Issuer失効、Token再利用、同時受諾、Membership一件、Rollback、Cleanupを確認する
- [x] Compiled Test discovery、Build、Lint、Typecheck、明示的DB opt-inを確認し、Skip／未実行／ErrorをPASSへ変換しない
- [x] Token／Code／Project内DataをTest Log、Evidence、Mail payloadへ記録しない
- [x] Production composition rootが型付きInvite route依存を返し、exported Route handlerがcomposition経由で正常系を通ることを確認する

## 検証

- [x] `npm run db:validate`
- [x] 専用`awop_test`のMigration／reset／Integration Test／Fixture Cleanup
- [x] `npm run lint`、`npm run typecheck`、`npm run check:decisions`、`git diff --check`
- [x] API／DBのCompiled Test入口が一度だけ登録され、他Groupの設定を上書きしないこと
- [x] Production composition経由のInvite Route smoke／Integration確認

## 対象外

09-01の汎用API契約、09-07のMail送信／Retry、画面、OAuth、確認Code生成／照合、Runner、Map、Human Gate、横断E2E、Audit Writer、外部Service。

## 実装停止条件

09-01またはCoordinator承認済みの最小API契約、09-10のInvite Audit分類、AWOP-02-06の確認Code検証Port、W5のSchema／Migration／Package登録が揃うまで、Route候補を正式Scopeへ変換しない。

## Coordinator受入Evidence

- Attempt-05でPR Buildの`.js`付きalias解決失敗を4つのD3 Route内で修正し、Web Build、Web Typecheck、対象Lint、Route smoke、Schema validation、`git diff --check`を確認した。
- 最終Snapshot `390c501`で専用`awop_test`をMigration/resetし、Compiled D3 Integration Test 10件を明示opt-in実行して10件PASS、失敗0、Skip0、Fixture Cleanup完了を確認した。
- PR #56の最終Head `390c501`でBuild、Lint、Typecheck、Unit Testがすべて成功した。Attempt-06で変更PathがD3 Write Scope内であることを再確認した。
- PR #56レビュー指摘に対応し、`AuthServerRouteDependencies`へ型付きInvite bridgeを追加し、`createAuthServerRuntimeOwner`からforwardした。最終Snapshotのprocess-owned exported Token Read smokeがPASSした。
- 最終Snapshotの専用`awop_test`をMigration/reset後に明示opt-in実行し、process-owned smoke 1件とDB統合10件の合計11件PASS、失敗0、Skip0、Fixture Cleanup完了を確認した。Web Build、D3／Runtime owner Typecheck、対象Lint、`git diff --check`も成功した。
