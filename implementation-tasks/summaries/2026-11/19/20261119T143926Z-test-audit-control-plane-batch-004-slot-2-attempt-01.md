# test-audit-control-plane-batch-004 実行Summary

- Task: test-audit-control-plane-batch-004
- Worker: slot-2
- Attempt: a7735a4c-65a2-4c56-9720-4a872c662f43
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T14:39:26.561Z

## 実行結果

Static read-only audit: 14 test declarations register 14 cases, with no dynamically registered cases. Primary counts: D=13, U=1; A=B=C=E=F=0. D describes the current declared CI execution path, not lack of test value; several D cases are strong A candidates. Uniqueness and baseline identity were not independently established, so value classifications remain provisional. No tests were executed.

## 変更Path

- なし

## 検証

- Static inspection of four test files, package.json, TypeScript targets, CI workflow, gate action, compiled-test runner, and relevant requirements: Completed without running tests or commands; 14 declarations and 14 statically registered cases identified. CI conclusions describe checked configuration, not observed CI run results.
- Full baseline verification and exhaustive alternate-test equivalence review: Not performed; classifications of test value remain provisional and report is partial.

## Findings

- 報告（未検証）: CI evidence: package.json:43-45,52 builds and discovers compiled tests; scripts/quality/run-compiled-tests.ts:44-60,71-85,119-125 executes discovered compiled .test.js files. tsconfig.repository-remaining.json:62-64 includes the three AWOP-02-02 files; .github/workflows/ci.yml:33-39 sets RUN_DATABASE_INTEGRATION=0. Their 12 DB cases skip; the URL-validation case does not. The PR database gate and dispatch gates list other files, not these three: .github/workflows/ci.yml:41-105,158-199 and .github/actions/run-foundation-database-gates/action.yml:7-60; repository .github search found no registrations for any of the four files. Local explicit execution with a dedicated DB remains possible; D is CI-specific, not an assertion that the cases can never run anywhere.
- 報告（未検証）: Correlation test is absent from the explicit compile targets tsconfig.repository-remaining.json:33-105, tsconfig.control-plane-tests.json:38-160 and tsconfig.repository-maintenance.json:28-37; tsconfig.json:31-38 includes only application sources. A repository search found no reference to its filename. Thus the checked CI entry does not discover it; an indirect import by another compiled source was not exhaustively established.
- 報告（未検証）: tests/integration/awop-01-06-prop-correlation.test.ts:20 — 'hands a server-owned correlation requestId to RequestApi after authorization': D; candidate A, pending alternate-boundary comparison. Checks 201, authenticate/authorize/create order, server-generated domain and correlation IDs, distinctness, and non-disclosure of correlation in response. The mock order assertion is only one part of a broader public-response/propagation test.
- 報告（未検証）: tests/integration/awop-02-02-membership-lifecycle.test.ts:198 — 'membership create, role change, and leave append bounded events atomically': D; candidate A. Real DB create/change/leave versions and statuses; audit action, subject and outcome, transaction-visible row, frozen metadata and no payload. Observing sink is in memory; this alone does not prove audit persistence or rollback.
- 報告（未検証）: tests/integration/awop-02-02-membership-lifecycle.test.ts:275 — 'Project creator role stays Admin without write side effects and creator reads are Project-scoped': D; candidate A. Creator and other admin demotion, including enforceAdminSafety=false, rejected; row/version/event count unchanged; same user change in another project and project-scoped creator flags checked. Loop executes two actors within one case, not two registered cases.
- 報告（未検証）: tests/integration/awop-02-02-membership-lifecycle.test.ts:384 — 'membership writes remain Project-scoped and reject stale or revoked rows': D; candidate A. Missing project membership, stale role and leave versions, revoked leave rejected; other project row and audit-event count preserved.
- 報告（未検証）: tests/integration/awop-02-02-membership-lifecycle.test.ts:488 — 'old restore generations and unsafe or unissued inputs fail before persistence': D; candidate A. Generation fence, forged project context, unsafe audit metadata and safe error message; final DB count zero. Generation input is 1 against fixture state, so exact stale-direction semantics require additional investigation.
- 報告（未検証）: tests/integration/awop-02-02-membership-lifecycle.test.ts:549 — 'audit append failure rolls back create and versioned updates': D; candidate A. Injected failing sink causes real DB create rollback and role-change rollback, checking absent row and unchanged role/status/version. The audit sink itself is simulated.
- 報告（未検証）: tests/integration/awop-02-02-persistence-contract.test.ts:351 — 'the dedicated database has the forward migrations and Project access tables': D; value U. Checks current DB, five migration names, three tables, two primary-key names and two repository index properties; some checks depend on schema object names, and distinct coverage versus migration/behavior tests has not been established.
- 報告（未検証）: tests/integration/awop-02-02-persistence-contract.test.ts:444 — 'one user can hold independent memberships and repositories in two projects': D; value U. Inserts and reads two memberships with distinct roles and two project repositories, then rolls back. Real database positive coexistence is observed; unique detection compared with other tests is not established.
- 報告（未検証）: tests/integration/awop-02-02-persistence-contract.test.ts:515 — 'Membership project FKs and composite identity reject invalid rows': D; candidate A. Duplicate project/user membership and missing project rejected with expected constraint classes, followed by no residual rows; transactions contain both fixtures and violating insert.
- 報告（未検証）: tests/integration/awop-02-02-persistence-contract.test.ts:555 — 'Repository composite references reject a cross-project binding': D; candidate A. Real DB rejects binding a project B row to project A repository and checks no binding survives; exercises database isolation even if application validation fails.
- 報告（未検証）: tests/integration/awop-02-02-persistence-contract.test.ts:616 — 'Repository project-local identifiers reject duplicates': D; candidate A. Real DB rejects two active repository rows with same normalized identifier, and checks both transaction inserts rolled back; active-identity ownership also has broader requirements, so do not infer that this one case tests all ownership behavior.
- 報告（未検証）: tests/integration/awop-02-02-project-list.test.ts:119 — 'lists only active Project memberships for the authenticated Application Session': D; candidate A. Real read model returns two active projects, excludes LEFT/REVOKED and other user's project even with direct project filter, then returns empty for revoked session.
- 報告（未検証）: tests/integration/awop-02-02-project-list.test.ts:205 — 'rejects expired and stale-generation Sessions before Membership lookup': D; candidate A. Idle and absolute expiry at boundary and generation change return empty real-DB list. Assertions establish returned results, not that no membership lookup actually occurred.
- 報告（未検証）: tests/integration/awop-02-02-project-list.test.ts:289 — 'only a dedicated local test database without connection overrides is accepted': U; runs on regular CI if compilation/check succeeds, not D. Tests fixture guard rejecting undefined, empty, malformed, wrong protocol, remote host, other database, host override and options override; accepts local PostgreSQL awop_test. Fixture guard is at tests/integration/awop-02-02-project-database.ts:28-42. Its safety value is clear, but whether a stable same-function alternative exists was not established.
- 報告（未検証）: No test registration is inside a loop or data-driven generator in these four files. In-body iterations include membership creator actors [creatorA, adminA], insert-user lists, required migrations [00000000000000_baseline, 00000000000001_awop_table_definitions, 00000000000002_auth_session_boundaries, 00000000000032_awop_02_09_repository_ownership, 00000000000033_awop_02_09_canonical_identity_backfill], required constraints [memberships_pkey, repositories_pkey], and the eight invalid URL values plus one valid URL; these are assertions within cases, not separate runtime registrations.
- 報告（未検証）: Relevant requirements: requirements/02-project-access.md:36,42,115,123 specifies project isolation, globally unique canonical repository identity and current session/membership authorization; requirements/10-deployment-and-quality.md:134 specifies restore generation update and invalidation. These support value, but do not by themselves establish uniqueness against alternate tests.
- 報告（未検証）: No B or E was assigned: no specific stable alternate with the same input boundary, result and fault was verified. No F was assigned: compatibility and dynamic references were not proven obsolete. No earlier audit classifications were consulted.

## Follow-up

- To complete value classifications, compare each candidate with specific other tests, including real DB boundary and failure mode, and decide whether same-boundary uniqueness is established; investigate the URL guard's alternatives.
- Independently verify the current full Git HEAD against baseline 926772ffe2e8b13644de942190671860012db6c7; supplied initial status shows matching abbreviated 926772f but does not establish the full identity or later workspace changes.
- Confirm whether omission of the correlation case and DB cases from CI is intentional before changing CI or deleting any test.
