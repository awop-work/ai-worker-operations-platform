# test-audit-web-batch-021 実行Summary

- Task: test-audit-web-batch-021
- Worker: slot-3
- Attempt: 97b32c09-d941-49fe-90f4-2898eb1f6b73
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-19T15:20:25.872Z

## 実行結果

Static, read-only audit: 30 test declarations register 30 runtime test cases; no tests are dynamically registered. Preliminary primary categories: A=27, U=3, B=C=D=E=F=0. The U cases are parser-validation matrices whose uniqueness and essentiality could not be established from the inspected evidence. Result is partial because an exhaustive alternate-test comparison and verification of the coordinator's baseline were not possible in this inspection. A means the case contains an essential public-contract, access, safety, or user-flow assertion; it does not imply every assertion in the case is essential. No tests were executed.

## 変更Path

- なし

## 検証

- Static inspection of target file, package.json, tsconfig.test.json, tsconfig.test-render.json, .github/workflows/ci.yml and selected requirements: 30 declarations and 30 runtime registrations identified; loops occur within test bodies. No tests executed, as required.

## Findings

- 報告（未検証）: Execution: package.json:16 compiles tests/**/*.ts (tsconfig.test.json:13) and executes only root-level emitted tests; .github/workflows/ci.yml:59-71 subsequently finds and runs nested emitted *.test.js after npm run check. Thus this nested file is statically included in the CI integration-test invocation if all prior steps succeed; this is not proof of a successful CI run. Execution status and test value overlap: D would not negate a separate A–C/E–F value assessment; no D is established here.
- 報告（未検証）: No loop registers tests. Loops below expand assertions inside one test each, not runtime test cases. Requirements evidence includes spec requirements/09-interface-and-artifacts.md:5,44,71,87 and requirements/02-project-access.md:127; browser UI rules are in web AGENTS.md and .agents/skills/awop-web-ui/SKILL.md:10-15. UI access checks are not server authorization tests.
- 報告（未検証）: tests/project-settings/api.test.ts:16 — A: message/cause accessor cases; classification must not invoke untrusted getters, and a safe known failure is recognized. Loop parameters: message, cause.
- 報告（未検証）: tests/project-settings/api.test.ts:26 — A: rejects forged ordinary error tags and copies a recognized error without carrying privateDetail or original object identity.
- 報告（未検証）: tests/project-settings/api.test.ts:51 — U: true/false analysis-result values preserved and string 'true' rejected twice; importance and unique coverage of this DTO field remain unproven. Loop is inside one case.
- 報告（未検証）: tests/project-settings/api.test.ts:84 — U: valid unavailable automation plus 13 malformed automation/repository/distribution variants rejected; also checks proxy length is not read for invalid status, an implementation-order assertion that may have lower value. The 13 variants are array elements at lines 92–104, not generated tests.
- 報告（未検証）: tests/project-settings/api.test.ts:121 — U: 12 runner connection triples from status AVAILABLE/PAUSED/OFFLINE × reconnecting false/true × reconnectStatus null/RECONNECT_REQUIRED; only AVAILABLE:false:null, PAUSED:false:null, OFFLINE:true:RECONNECT_REQUIRED accepted, parsed output hides runners and is frozen. Exact DTO requirements and alternative coverage remain unverified.
- 報告（未検証）: tests/project-settings/api.test.ts:191 — A: enabled Project Admin can open settings; disabled Member and HTTP 403 cannot. This only tests presentation access logic, not enforcement.
- 報告（未検証）: tests/project-settings/api.test.ts:222 — A: repository setup uses only scoped settings endpoint and returns unavailable/empty state; full-settings call additionally checks permissions and membership endpoints. Initial ordering and call counts are mixed-in implementation-sensitive assertions.
- 報告（未検証）: tests/project-settings/api.test.ts:275 — A: /settings and PROJECT_VIEW HTTP 403 each reject settings read as ACCESS_DENIED; PROJECT_VIEW iteration also checks four calls. Two parameter values within one case.
- 報告（未検証）: tests/project-settings/api.test.ts:297 — A: HTTP 403 for each of PROJECT_SETTINGS_MANAGE and MEMBERSHIP_MANAGE disables only that permission and preserves others; two iterations.
- 報告（未検証）: tests/project-settings/api.test.ts:316 — A: each management operation × REQUEST_FAILED/503, INVALID_RESPONSE/403, thrown network error rejects as SETTINGS_UNAVAILABLE rather than permission denial; six iterations.
- 報告（未検証）: tests/project-settings/api.test.ts:337 — A: default client maps HTTP denial and later success/unavailability, with same-origin credentials, no-store and GET; fetch replacement and exact call counts also check implementation detail.
- 報告（未検証）: tests/project-settings/api.test.ts:367 — A: provider-free settings and membership success, denied, empty and unavailable states; assertions on additionalRoles are limited to unavailable and do not establish its denied handling.
- 報告（未検証）: tests/project-settings/api.test.ts:415 — A: membership DTO preserves boolean isProjectCreator and rejects string or absent marker, important participant identity contract.
- 報告（未検証）: tests/project-settings/api.test.ts:441 — A: automation PATCH encoded project path, CSRF and setting/enabled/expectedVersion body, plus returned version and setting state.
- 報告（未検証）: tests/project-settings/api.test.ts:476 — A: registration POST scoped encoded path, URL-only body and CSRF; checks returned project and repository display name.
- 報告（未検証）: tests/project-settings/api.test.ts:517 — A: registration HTTP 409 maps REPOSITORY_CONFLICT. Despite the name, the assertion does not independently check the absence of another Project's details.
- 報告（未検証）: tests/project-settings/api.test.ts:538 — A: automation HTTP 409 maps VERSION_CONFLICT for expectedVersion update; this does not test server-side stale rejection.
- 報告（未検証）: tests/project-settings/api.test.ts:558 — A: four membership/role/invite mutations check method, scoped path, body, versions, CSRF, and returned role/invite states; absence of updatePermission is a separate assertion.
- 報告（未検証）: tests/project-settings/api.test.ts:684 — A: member-removal snapshot and DELETE body carry project and participant versions, identity and CSRF; success uses a mocked server response.
- 報告（未検証）: tests/project-settings/api.test.ts:752 — A: server LAST_PROJECT_ADMIN rejection maps SAFETY_REJECTED instead of success; does not verify actual server authorization or safety enforcement.
- 報告（未検証）: tests/project-settings/api.test.ts:787 — A: deletion sends the previously read confirmation name/version and CSRF without an extra snapshot read; checks GET and DELETE request sequence.
- 報告（未検証）: tests/project-settings/api.test.ts:844 — A: deletion REJECTED/PROJECT_BUSY and FAILED/REMOVAL_INCOMPLETE map to distinct errors, not success.
- 報告（未検証）: tests/project-settings/api.test.ts:883 — A: after current version changes 14→15, delete retains confirmation version 14 and maps mocked STALE_VERSION to VERSION_CONFLICT; no real server stale rejection is exercised.
- 報告（未検証）: tests/project-settings/api.test.ts:930 — A: browser-client HTTP 403 body AUTH_CSRF_REJECTED maps CSRF_TOKEN_MISSING while INVITE_ACCESS_DENIED maps ACCESS_DENIED; two parameter pairs.
- 報告（未検証）: tests/project-settings/api.test.ts:945 — A: unlink sends scoped DELETE payload with CSRF and rejects wrong status, repository identity and project identity, distinguishing PROJECT_SCOPE_MISMATCH.
- 報告（未検証）: tests/project-settings/api.test.ts:965 — A: unlink maps (409, SAFETY_REJECTED), (403, ACCESS_DENIED), (503, UPDATE_UNAVAILABLE); three parameter pairs in one case.
- 報告（未検証）: tests/project-settings/api.test.ts:972 — A: mocked HTTP response bodies preserve REPOSITORY_BASE_BRANCH_NOT_FOUND/422, REPOSITORY_REMOTE_NOT_ACCESSIBLE/422, REPOSITORY_BRANCH_CHECK_UNAVAILABLE/503 through browser API client; this is not a live HTTP boundary.
- 報告（未検証）: tests/project-settings/api.test.ts:985 — A: settings HTTP denial settles ACCESS_DENIED despite never-settling unrelated requests; timeout detects blocked completion.
- 報告（未検証）: tests/project-settings/api.test.ts:1003 — A: management permission outage settles SETTINGS_UNAVAILABLE even while another permission never settles; timeout detects blocked completion.
- 報告（未検証）: tests/project-settings/api.test.ts:1027 — A: fallback invite DELETE checks CSRF, cookies, cache, body and mapping of conflict, CSRF rejection, invalid-JSON 403/200 and invalid local CSRF; no network call is made because fetch is mocked.
- 報告（未検証）: No B or E is asserted: no specific independently verified alternate test was found with the same input boundary, observed outcome and fault. No F is asserted: compatibility and dynamic references were not sufficiently examined. A classifications are provisional with respect to uniqueness against the entire suite.

## Follow-up

- Compare the 27 A cases with other tests at matching input boundary, observed outcome and fault before using the counts to approve deletions; resolve the three U cases against the DTO contract and competing coverage.
- Verify the inspected working tree against baseline 5583733c9cd364f7ea29028c2b09e6de6e3f7992 before treating these classifications as baseline-specific.
