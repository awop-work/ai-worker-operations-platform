# AWOP-02-03-D1: Project-scoped Authorization Read

- 状態：READY
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.3、4.5
- 対応AC：AC-06、20.1共通安全確認
- 親チケット：AWOP-02-03
- 依存：AWOP-02-03-D0

## 目的

認証済みApplication Session、active Membership、Project、Role、Permissionを同じ認可境界で解決し、Projectごとの許可／拒否を安全に返す。

## Write Scope

- `src/control-server/authorization/project-authorization.ts`
- `src/control-server/persistence/role-permission-repository.ts`
- `tests/unit/project-authorization.test.ts`

Session、Membership、Project Contextの既存契約を再利用し、別のSessionや汎用Policy Engineは作らない。

## 対象

- [ ] SessionのUser／期限／Restore Generationと対象Projectのactive Membershipを検査する
- [ ] ProjectごとのRole／Permissionを解決し、許可／拒否をfail-closedで返す
- [ ] 同一UserのProjectごとの差、未参加／LEFT／REVOKED、未知Operation、Project越境を検証する

## 対象外

- Role／Permissionの変更、Project作成seed、API、Audit Writer
- Capability、Task受領、Runner、Queue、Artifact、退出後の停止／WAITING、UI

## 受け入れ条件

- [ ] Clientが送ったProject IDだけを認可根拠にせず、Server側ContextとMembershipを解決する
- [ ] Member／ViewerのProjectごとの許可が独立し、他ProjectのRoleが影響しない
- [ ] Session／Membership／Generation不一致、未知値、未参加Projectは情報を増やさず拒否する

## 検証

- [ ] Unit Test：Role別許可、同一UserのProject分離、期限／Generation、失効Membership、越境、未知Operation

## 実装メモ

`PROJECT_VIEW`等の初期MatrixはADR 0007を参照する。Capabilityの判定は後続Consumerで行い、Role判定へ混ぜない。
