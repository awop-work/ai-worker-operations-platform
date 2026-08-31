# AWOP-02-06-D2: Verification Port／DB Integration

- 状態：READY
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.2、`requirements/09-interface-and-artifacts.md` 16.4
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-06
- 依存：AWOP-02-06-D1、AWOP-02-01、AWOP-02-05-D0、AWOP-09-10契約

## 目的

D1を認証済みIdentityとInvite Contextへ接続し、AWOP-02-05-D2の受諾Transactionが利用できる最小Verification PortとDB Evidenceを提供する。

## Write Scope

- `src/control-server/confirmation-code/confirmation-code-verification-port.ts`
- `tests/unit/confirmation-code-verification-port.test.ts`
- `tests/integration/awop-02-06-confirmation-code.test.ts`
- `tsconfig.awop-02-06.json`と`package.json`の専用登録部分は、Coordinatorが共有登録Scopeを明示した場合だけ予約する

Invite状態、Membership、OAuth／Session実装、Mail、HTTP API、Audit Writerは変更しない。

## 受け入れ条件

- [ ] Invite／Project Context、Code、認証済みIdentityを同じ境界で検査し、Identity不一致、未認証、越境、旧世代、期限切れ、上限超過を拒否する
- [ ] 返却値を検証済みIdentity、Code世代、対象Contextの最小情報に限定し、Code成功だけでMembershipを作らない
- [ ] DBの条件付き消費で同時照合を一件だけ成功させ、敗者を再試行で成功へ変換しない
- [ ] Audit Append失敗時はCode消費を成功として残さず、平文をDB／Log／Error／Evidenceへ記録しない

## 検証

- [ ] 専用`awop_test`のMigration／reset／同時照合／Rollback／Fixture Cleanup
- [ ] 期限、旧世代、試行、再発行、Identity mismatch、Project越境、Audit失敗のUnit／DB Integration Test
- [ ] `npm run lint`、`npm run typecheck`、`npm run check:decisions`、`git diff --check`

## 実装停止条件

AWOP-09-10の狭いAudit Append Port、共有Migration連番、Compiled Test登録所有者が確定するまで実装を開始しない。
