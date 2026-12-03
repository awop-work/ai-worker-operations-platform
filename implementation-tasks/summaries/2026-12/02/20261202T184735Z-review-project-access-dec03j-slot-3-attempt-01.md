# review-project-access-dec03j 実行Summary

- Task: review-project-access-dec03j
- Worker: slot-3
- Attempt: 9a08eb2b-bd87-45ff-829d-8c864b2cbb9d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T18:47:35.722Z

## 実行結果

固定旧版 26d9455 と Rust 81a55d6 の退会・ロール変更の製品呼出を追跡した。既存台帳で公開 PATCH の入力と保存状態の比較結果、および一部の差を確認した。参加者解除の実タスク・Runner を伴う処理は旧結合試験のアサーションと Rust 実装を特定したが、同一条件の両版実測までは確認できていない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455; git rev-parse --verify 81a55d6: 両固定 commit を確認。既存ソース、試験アサーション、比較台帳を読み取り専用で調査した。試験の再実行や環境作成は行っていない。

## Findings

- 報告（未検証）: 【入力・準備】旧 project-access-mutation-input.ts:173,193 は内部の prepareMembershipLeave／prepareRoleChange。直接の製品呼出は project-access-mutation.ts:322–327,378–383 で、不正入力は REJECT_NO_SIDE_EFFECT。membership-repository.ts:796–809 は実際の旧ロール、次ロール、期待版などを、同:944–956 は退会対象、旧ロール、管理者数、期待版などを渡す。role-permission-mutation.ts:599–612 はロール変更時に固定 DEFAULT_PROJECT_PERMISSION_MATRIX を付加する。旧の対応関数は単なる HTTP JSON パーサーではない。
- 報告（未検証）: 【Rust 対応】browser_role_mutations.rs:120–156 は role に userId・roleKey・expectedVersion、leave に本人と expectedVersion を受け、mutate_role_membership に渡す。同関数 browser_member_removal.rs:361–426 は対象の ACTIVE 所属と版、管理者安全条件を確認し、ロール変更時は保存された権限27行と TASK_EXECUTE を読む。旧の固定 matrix と Rust の保存行の読み方は異なるため、任意の権限行状態について同一とは確定できない。
- 報告（未検証）: 【公開入力の実測】project-membership-parity.tsv:112–117 では PROJECT_ADMIN から MEMBER、期待版0が両版200、保存は MEMBER／ACTIVE／版1、監査2件。同じ期待版の再送は両版409。project-role-input-boundaries.tsv:171–194 は作成者以外の本人退会24条件で応答・比較保存状態が一致する。一方、同:195,285 の BOM は基本ロール変更で旧200・Rust400、本人退会で旧409・Rust400。同:234–235,312–313 の32bit最大超過と安全整数上限の期待版は旧503・Rust409。これらは公開入口の結果であり、内部 prepare 関数の全入力域の一致を意味しない。
- 報告（未検証）: 【アダプター】旧 project-access-mutation-adapters.ts:374–381 の通常役割変更・本人退会用 waiting port は発行時に例外を投げ、transaction を失敗させる。通常製品構成は server-bootstrap.ts:1594–1618。参加者解除は別構成で、project-member-removal.ts:319–325 が同 adapters.ts:399 の専用 waiting port を渡す。Rust の対応は browser_member_removal.rs:404–426 のロール変更・本人退会の IN_PROGRESS 判定と、同:100–150,191–205 の参加者解除時 pause_tasks／Removal.apply。旧 adapters.ts:495–543 は所属が LEFT または REVOKED であることを同一 transaction で確認する。
- 報告（未検証）: 【参加者解除】旧 members/route-implementation.ts:602,679–685 から createProjectMemberRemovalService の remove（project-member-removal.ts:204–241）へ対象ID、対象版、プロジェクト版、表示名等を渡す。本人指定は leave 呼出前に拒否する。server-runtime-owner.ts:260 と project-member-removal.ts:305–336 が製品用 service、membership repository、専用 port を接続する。Rust browser_member_removal.rs:268–325,328–341 は対象、認可、両版、表示名、管理者数を確認し、Removal.apply を実行して commit する。
- 報告（未検証）: 【旧試験の直接アサーション】tests/integration/awop-09-23-member-removal/member-removal.test.ts:604–645,655–749 は REMOVE_PARTICIPANT、期待版0、対象表示名を使用。競合履歴がある場合503で所属と Runner binding が ACTIVE／版0に戻り、その後の成功は200、所属 LEFT／版1、Task WAITING／版1、Execution WAITING、対象プロジェクトの Runner binding と repository binding が REVOKED／版1、別プロジェクト側は維持と検証する。Rust の pause_tasks と Removal.apply は対応する保存処理を持つが、これだけで同じ試験結果とは判定しない。
- 報告（未検証）: 【比較範囲】project-read-access.md:31–42 は所属・ロール変更219組について応答と指定された所属・監査等の保存状態の一致を記録する一方、実行中 Task・Runner と監査日時・メタデータを比較対象外と明記する。同:44–54 は追加入力条件と差を記録する。これらの PATCH 比較を、参加者解除 DELETE の専用 waiting port の直接カバレッジとして扱うことはできない。

## Follow-up

- 参加者解除 DELETE の固定旧版と Rust の同一条件比較について、実行中 Task、Execution、両 Runner binding、履歴、監査内容、失敗時 rollback を直接示す既存結果の所在が必要。
- 固定 matrix と保存済み権限が異なる条件、内部入力の特殊なオブジェクト・不正 matrix、イベント再送、および監査日時・メタデータの両版対応は個別に未確認。既存の直接比較または対象試験結果が必要。
