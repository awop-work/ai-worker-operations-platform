# parity-http-browser-invites 実行Summary

- Task: parity-http-browser-invites
- Worker: slot-1
- Attempt: fd1cf82f-1930-4184-b592-41cd6b663e60
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:55:16.343Z

## 実行結果

Compared the eight operations statically at commit 81a55d6. One concrete request compatibility difference was found in confirmation-code issuance; other lines state the scope of the comparison.

## 変更Path

- なし

## 検証

- git show and git grep against 81a55d6: Read-only static inspection; no probes, tests, or service connections.

## Findings

- 報告（未検証）: listProjectInvites — TS route → production repository lists PENDING invites ordered by issuedAt and inviteId; Rust reads the same state and returns admin views including version. No difference established for this bounded comparison. Evidence: src/app/api/projects/[projectId]/invites/route-implementation.ts:281, src/auth/server-bootstrap.ts:1095, src/control-server/persistence/invite-repository.ts:635, crates/awop-control-plane/src/browser_invites.rs:258.
- 報告（未検証）: issueProjectInvite — TS lifecycle and Rust create a PENDING invite and audit, deliver mail, and return a 201 invite view; both support reissue that invalidates a previous pending invite. No difference established for the inspected successful branches. Evidence: src/app/api/projects/[projectId]/invites/route-implementation.ts:230, src/control-server/invite/invite-lifecycle.ts:384, crates/awop-control-plane/src/browser_invites.rs:190, crates/awop-control-plane/src/invite_issue.rs:34.
- 報告（未検証）: readProjectInvite — TS production repository and Rust read a project-scoped invite and return its admin view including version; missing records map to access denied. No difference established for this bounded comparison. Evidence: src/app/api/projects/[projectId]/invites/[inviteId]/route-implementation.ts:125, src/auth/invite-production-composition.ts:152, crates/awop-control-plane/src/browser_invites.rs:280.
- 報告（未検証）: revokeProjectInvite — TS lifecycle and Rust transition a matching, unexpired PENDING invite to REVOKED, increment its version, append an audit, and return the invite view without version. No difference established for the inspected successful branch. Evidence: src/app/api/projects/[projectId]/invites/[inviteId]/route-implementation.ts:153, src/control-server/invite/invite-lifecycle.ts:549, crates/awop-control-plane/src/browser_invites.rs:309.
- 報告（未検証）: readInviteToken — TS lifecycle and Rust look up the token hash and return only PENDING status and expiry for a usable invite; otherwise they return unavailable/not available according to the failure. No difference established for the inspected ordinary outcomes. Evidence: src/app/api/invites/[token]/route-implementation.ts:96, src/control-server/invite/invite-lifecycle.ts:675, crates/awop-control-plane/src/browser_invites.rs:441.
- 報告（未検証）: declineInvite — TS lifecycle and Rust transition the token's unexpired PENDING invite to DECLINED, increment its version, append an audit, and return DECLINED. No difference established for the inspected successful branch. Evidence: src/app/api/invites/[token]/decline/route-implementation.ts:72, src/control-server/invite/invite-lifecycle.ts:588, crates/awop-control-plane/src/browser_invites.rs:383.
- 報告（未検証）: acceptInvite — TS acceptance transaction and Rust consume a confirmation code, create an active membership, transition the invite to ACCEPTED and audit, returning ACCEPTED; rejected code handling and existing-membership outcomes were inspected only to the extent shown in these paths, not exhaustively compared. Evidence: src/app/api/invites/[token]/accept/route-implementation.ts:89, src/control-server/invite/invite-acceptance.ts:260, crates/awop-control-plane/src/invite_accept.rs:108, crates/awop-control-plane/src/invite_accept.rs:250.
- 報告（未検証）: sendInviteConfirmationCode — Both issue or reissue a confirmation code, persist and audit it, send mail, and return SENT. TS accepts an empty request body and the {"resend": true} alias; Rust requires JSON and accepts only the reissue field, so those TS requests receive INVITE_REQUEST_INVALID in Rust. Evidence: src/app/api/invites/[token]/confirmation-code/route-implementation.ts:91, src/auth/invite-production-composition.ts:101, crates/awop-control-plane/src/browser_invites.rs:225, crates/awop-control-plane/src/invite_issue.rs:126.

## Follow-up

- なし
