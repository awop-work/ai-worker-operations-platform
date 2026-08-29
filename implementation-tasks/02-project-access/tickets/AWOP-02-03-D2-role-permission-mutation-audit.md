# AWOP-02-03-D2: Role／Permission MutationとAudit境界

- 状態：READY
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.3
- 対応AC：AC-06、20.1共通安全確認
- 親チケット：AWOP-02-03
- 依存：AWOP-02-03-D1

## 目的

Project Adminだけが標準RoleとProject単位Permissionを変更でき、複数Adminと最後のAdmin安全床、Version競合、監査入力を一つのTransaction境界で扱う。

## Write Scope

- `src/control-server/persistence/membership-repository.ts`
- `src/control-server/persistence/project-repository.ts`
- `src/control-server/authorization/role-permission-mutation.ts`
- `tests/unit/role-permission-mutation.test.ts`

Audit Table、Audit Writer、API Route、Capability、Runner／Task停止は変更しない。既存ファイルは担当範囲のMutation接続だけを変更する。

## 対象

- [ ] D1の認可結果をRole変更／Permission変更へ接続する
- [ ] Project作成時の標準Role／Permission seedと複数Adminを既存Transactionへ接続する
- [ ] 最後のAdmin降格／管理Permission喪失を`REJECT_NO_SIDE_EFFECT`で拒否する
- [ ] Role変更は`MembershipAuditAppendPort`、Permission変更は別の狭いProject Permission Audit Portへ渡す

## 対象外

- AWOP-09-10のAudit保存、Sequence、検索、閲覧認可、直接`AuditEvent` Insert
- Capability、Project退出によるRunner／Task停止、UI、横断E2E

## 受け入れ条件

- [ ] Member／Viewer／非参加者／別Project Adminは変更できない
- [ ] 複数Adminを許可し、最後のAdminを管理不能にする変更は副作用なしで拒否する
- [ ] Version競合とAudit Port失敗時にRole／Permission変更をCommitしない
- [ ] Token、Credential、Raw payload、絶対PathをAudit入力へ渡さない

## 検証

- [ ] Unit Test：Admin／非Admin、複数Admin、最後のAdmin、Version競合、越境、Audit失敗Rollback

## 実装メモ

RoleとPermissionのAudit所有境界はADR 0006／0007に従う。Permission Auditの永続Writerが未実装でも、承認済みPort入力の契約を越えて直接保存しない。
