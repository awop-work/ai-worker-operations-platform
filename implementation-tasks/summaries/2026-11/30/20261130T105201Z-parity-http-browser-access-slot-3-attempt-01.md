# parity-http-browser-access 実行Summary

- Task: parity-http-browser-access
- Worker: slot-3
- Attempt: bf2ebed5-7ba0-4160-91e3-85d8ec08321b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:52:01.282Z

## 実行結果

81a55d6 の静的コードを確認した。10 操作の入口と Rust 側の主な効果を整理したが、TS owner から永続化までの比較が一部未完了のため、差分なしとは判定できない。作業ツリーの HEAD は対象 commit と異なるため、対象 commit の内容を git show で読んだ。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git ls-tree / git show / git grep 81a55d6: 静的読取のみ。実行テスト、プローブ、外部接続は行っていない。

## Findings

- 報告（未検証）: listProjectMembers: TS は membership-repository の list 結果を members として返し、Rust は memberships・users・projects を結合して同じ主要項目を返す。保存値の検証差は未比較。根拠: src/app/api/projects/[projectId]/members/route-implementation.ts、src/control-server/persistence/membership-repository.ts、crates/awop-control-plane/src/browser_members.rs:119。
- 報告（未検証）: removeProjectParticipant: TS は project-member-removal service に委譲し、Rust は membership を LEFT にし、進行中 task・execution を WAITING に移し、runner bindings を失効して audit を記録する。TS owner の全副作用との一致は未確認。根拠: src/control-server/project-access/project-member-removal.ts、crates/awop-control-plane/src/browser_member_removal.rs:100。
- 報告（未検証）: listProjectParticipantRemovalSnapshots: TS と Rust は project version と membership を読み、ACTIVE member ごとに participant 名・version を含む確認 snapshot を返す。競合時の読み取り一貫性は未比較。根拠: src/app/api/projects/[projectId]/members/route-implementation.ts、crates/awop-control-plane/src/browser_members.rs:107。
- 報告（未検証）: readProjectRepositoryRunnerBinding: TS は repository-runner-binding repository の read を呼び、Rust は repository・runner・project binding と対象 binding を結合して binding projection を返す。対象なしの分岐を含む完全な比較は未確認。根拠: src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts、src/control-server/persistence/repository-runner-binding.ts、crates/awop-control-plane/src/browser_runner_bindings.rs:171。
- 報告（未検証）: mutateProjectRepositoryRunnerBinding: TS は AUTHORIZE／REVOKE を repository に委譲し、Rust は binding を作成または version 付き更新して projection を返す。Rust では存在しない binding の REVOKE と古い version は conflict になるが、TS の全分岐との一致は未確認。根拠: src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:511、crates/awop-control-plane/src/browser_runner_bindings.rs:320。
- 報告（未検証）: readProjectRolePermission: TS は requested operation の authorization decision を返し、Rust は session と membership に基づき許可された operation に enabled=true と project version を返す。permission 判定の全分岐は未比較。根拠: src/app/api/projects/[projectId]/roles/route-implementation.ts:174、crates/awop-control-plane/src/browser_roles.rs:160。
- 報告（未検証）: changeProjectRoleMembership: TS は role・additionalRole・leave を各 owner に委譲し、Rust は membership／additional roles と audit を更新する。Rust は実行権限を失う変更または leave の対象に IN_PROGRESS task がある場合、更新せず unavailable を返す。TS 側の同条件での結果は未確認。根拠: src/app/api/projects/[projectId]/roles/route-implementation.ts:241、src/control-server/authorization/role-permission-mutation.ts、crates/awop-control-plane/src/browser_role_mutations.rs:102、crates/awop-control-plane/src/browser_member_removal.rs:406。
- 報告（未検証）: listProjectAdditionalRoleAssignments: TS は role-permission-repository の list を読み assignments を返し、Rust は membership_additional_roles を読み userId と roles を返す。Rust が受け付ける保存済み追加 role は REQUEST_CREATOR のみで、他の保存値は unavailable になる。TS 側の同条件は未比較。根拠: src/app/api/projects/[projectId]/roles/assignments/route-implementation.ts、src/control-server/persistence/role-permission-repository.ts、crates/awop-control-plane/src/browser_roles.rs:246。
- 報告（未検証）: listProjectAuditEvents: TS は audit-event-query の search と visibility resolver を通した events を返し、Rust は audit_events を条件検索し private subject を LIMIT 前に絞って events を返す。可視性と検索順序の全分岐の一致は未確認。根拠: src/app/api/projects/[projectId]/audit/route-implementation.ts、src/control-server/audit/audit-event-query.ts、crates/awop-control-plane/src/browser_audit.rs:130。
- 報告（未検証）: readProjectAuditEvent: TS は event を読み visibility 判定後に返し、Rust は同じく可視 event を audit_events から読み、見つからない場合は 404 を返す。metadata 投影と visibility の全分岐は未比較。根拠: src/app/api/projects/[projectId]/audit/[auditEventId]/route-implementation.ts、src/control-server/audit/audit-event-query.ts、crates/awop-control-plane/src/browser_audit.rs:350。

## Follow-up

- 未比較の TS owner と persistence adapter の分岐を追跡し、上記の各制限が実際の差分かを確定する。
