# AWOP-02-02-D1: Membership lifecycleとAudit Append Port

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.2〜4.3、`requirements/09-interface-and-artifacts.md` 16.4
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-02
- 依存：AWOP-02-02-D0、AWOP-01-17

## 目的

Membershipの変更と監査通知を同一Transactionへ結び、Project/Membership側がAudit Eventの保存責務を持たない狭いPortを固定する。

## 対象

- [x] Membership作成、Role変更、退出をProject Scope付きで実装する
- [x] 不変で検証済みのAudit入力を受ける`MembershipAuditAppendPort`相当の注入境界を定義する
- [x] Membership変更とAudit Appendを同じTransactionへ束ね、Append失敗時に変更をRollbackする
- [x] Actor、Project、対象Membership、Event種別、Outcome、Digest／安全Metadataを検証する
- [x] Token、Credential、Raw Payload、絶対Pathを監査入力へ渡さない

## Write Scope

- `src/control-server/persistence/membership-repository.ts`
- `tests/unit/membership-repository.test.ts`
- `tests/integration/awop-02-02-membership-lifecycle.test.ts`

AWOP-09-10のAudit Writer、Sequence採番、検索、閲覧認可、Audit Schema／Migrationは変更しない。通常のMembership参照を監査Eventへ追加するかはADR 0006のDecision Gateへ残す。

## 対象外

- Project作成とAdmin Membershipの初回Transaction（D2）
- Project一覧Read Model（D3）
- Invite、Role／Capability定義、退出時の実行停止、画面

## 受け入れ条件

- [x] Membership lifecycleの正常系とProject越境・失効・Version不一致の否定系がある
- [x] Audit Portへ渡す入力が不変で、秘密情報とRaw Payloadを含まない
- [x] Audit Portの失敗でMembership変更がCommitされない
- [x] Membership RepositoryがAudit Tableや検索実装へ直接依存しない

## 検証

- [x] Unit Test
- [x] DB Integration Test
- [x] `npm run typecheck`
- [x] `npm run lint`
- [x] `git diff --check`

## Coordinator Review（2026-08-27）

Worker-1のReport、Summary、`codex/w4-awop-02-02`の実差分を照合し、`w4-awop-02-02-d1-membership-lifecycle-20260827`を受け入れた。

変更はMembership Repository、専用Unit／DB Integration Test、Summaryの4ファイルに限定されている。D0の未追跡Test／Summaryは変更・削除・Stageされていない。

発行済みProject Context、Generation Fence、Version Guardを使い、Membershipの作成、Role変更、退出をProject単位で処理することを確認した。Audit入力は`STATE_CHANGE`／`MEMBERSHIP`と安全なMetadataへ限定され、AuditEvent直接Insert、Sequence、検索、閲覧認可は追加されていない。注入されたAppend Portの失敗時にMembership変更をRollbackする。

`npm run typecheck`、`npm run lint`、`npm test`（143成功、17 Skip、失敗0）、strict compile後の対象Unit Test 6件、専用`awop_test`でのDB Integration Test 4件とFixture Cleanup、`git diff --check`が成功した。
