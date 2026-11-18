# decision-review-cp-support-tests 実行Summary

- Task: decision-review-cp-support-tests
- Worker: slot-3
- Attempt: 2d874079-c4ba-4e3d-8821-6597808de081
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-24T01:46:29.683Z

## 実行結果

Classified all 517 inventory candidates: 50 FIX and 467 KEEP. Identified 16 cohesive fix groups plus one supplemental implicit-state finding. All 655 source hashes match the inventory. No files changed or tests/services executed.

## 変更Path

- なし

## 検証

- Read-only Python reconciliation of inventory IDs, candidate hashes, and current source SHA-256 values: 517 unique candidate IDs; no missing classifications or duplicate assignments; candidate hashes agree with the manifest; all 655 current file hashes match, including the final reconciliation.
- Read-only classification reconciliation by AST kind: Logical chains: 44 FIX + 385 KEEP = 429. Nested ternaries: 6 FIX + 72 KEEP = 78. If chains: 0 FIX + 10 KEEP = 10. Total: 50 FIX + 467 KEEP = 517.
- Read-only guidance, requirements, callers, tests, fixtures, and native-file inspection: Reviewed applicable central decision/state, maintainability, testing, and TypeScript guidance; project and diagnostics AGENTS.md; relevant requirements and formal Tickets. Inspected all three native files, totaling 249 lines. Executable validation was prohibited by the task contract.

## Findings

- 報告（未検証）: VERSION AND EXPANSION KEY: The authoritative input is cp-support-tests-inventory.json, SHA-256 b519b99dfad336222284af161984d235abd948329bf0c6853cccd8f547318540. H(path) denotes the exact full SHA-256 value in that input's hashes[path], not an abbreviated hash. The canonical hashes object, serialized with sorted keys and JSON separators ',' and ':', has SHA-256 50965724cf209d53928f130655a0c521c7719be04cf9fca812544d0be7311d31. Every ledger row is bound to H(expanded path); all 655 values were independently reread and matched. P/ expands to src/control-server/, T/ to tests/, and Q/ to scripts/. A token such as 484L:F01 expands to candidate ID control-plane:<expanded path>:484:logical-chain, classified FIX under F01. L=logical-chain, T=nested-ternary, I=if-chain. K codes mean KEEP with the rationale below. Each inventory candidate appears exactly once in the ledger.
- 報告（未検証）: REVIEW BASIS: spec/implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-35-ci-optimization.md requires behavior-preserving reduction of cognitive load. Relevant semantic constraints were checked against requirements/02-project-access.md §§4.2–4.6; requirements/07-conflict-and-gates.md §§10.2–10.7 and 12.4; requirements/08-maps.md §13.7; requirements/09-interface-and-artifacts.md §§16.3–16.4; requirements/10-deployment-and-quality.md §§17.1 and 18; and requirements/13-decisions.md A-21/B-04. Formal supporting Tickets include AWOP-02-06-D1, AWOP-07-03-C1, AWOP-07-06-C0, AWOP-09-21-C5, and AWOP-10-03-C0. Current B-04 Revision 2 takes precedence over historical cadence/retention text in the older backup Ticket. No cadence or retention change is proposed.
- 報告（未検証）: KEEP RATIONALES: K1 — one scalar, enum, path, URL-target, deadline, or bounded numeric safety rule; retaining its complete checks is clearer than arbitrary flags. K2 — boundary record/port parsing and canonical shape validation, including coherent active-record variants and optional method contracts; this narrows input rather than selecting among business outcomes. K3 — one explicitly owned identity, immutable snapshot, integrity, or operation-result postcondition; tuple comparison is the invariant itself. Independent integrity validation at prepared, decrypted, persisted, and restore boundaries remains necessary. K4 — handwritten Fake WHERE/CAS interpretation matching the requested database predicate; state/version clauses belong to that atomic query and should remain independently observable from production policy. K5 — exact finite mapping, ordering comparator, error-text selection, or explicit fixture-scenario construction; no independent lifecycle decision is hidden. K6 — boundary normalization of primitive representations, null/missing/default values, or mutually exclusive aliases; canonical values leave the boundary. K7 — a locally owned eligibility/transition rule or finite rejection class; its terms describe one requirement, not unrelated responsibilities. K8 — exact fixture/evidence contract, prerequisite assertion, or measurement consistency check; the conjunction asserts one expected observation. K9 — explicit dispatch, CLI option contract, or necessary process/error workflow whose effect order and failure precedence are already visible. K10 — diagnostic projection of presence, cardinality, safe metadata, or independent observations; these values do not drive product transitions. K11 — lexicographic sorting using numeric comparator fallback, not Boolean policy.
- 報告（未検証）: FIX SOURCE HASHES: P/authorization/project-scope-runner.ts=c650b23688aa13cd45935208ae46fcb64b45b503539094e9bed8d092b52b8006; P/authorization/role-permission-mutation.ts=95945d4c2338957c95c8bb0eef1954cbd21c99b13727a0304b6fb953fe7fb541; P/invite/invite-lifecycle-mapping.ts=4a950790adc8e847ecf6274a99b8213ee7ac66c273809182c65b1f3643618479; P/artifact/artifact-share-ingress.ts=d641e8b19a330b709b6bc3b2032f382fe8c54640eb114be934aba357578dd216; P/audit/audit-event-contract.ts=d404d5c8ad8c84707961a955c17b117b3948fb3473f9ddd8bdb443e7ebc9b985.
- 報告（未検証）: FIX SOURCE HASHES: P/backup/backup-generation-persistence.ts=8e12ffa181e3726bd16529ab00508c2a02083236bda98bc1b6eeabf47615ec42; P/conflict/conflict-decision-application.ts=d0d95a90f3b9dd4cac0a4155fcfd604493ddd232a1c1cfefe9591482f341da11; P/conflict/conflict-semantic-impact.ts=5bb18525cd5e2026f03392504b20d43832cecce46393373be496d9492f5e0a08; P/conflict/conflict-review-trigger.ts=e0762b19df780d17fca83e7a4877b7a8880615c7725d79896195484a2e803a2d; P/conflict/specification-conflict-decision.ts=39ceae243b71c9d31789e2896eb0fd909efa6e167dba13c982a49c14ef36aa64.
- 報告（未検証）: FIX SOURCE HASHES: P/conflict/conflict-review-runner-recovery.ts=45dfb88b2279270dd9b0f4dd5b548ecaf1a9c63cc25575e80a2351274558ff7a; P/gate/specification-conflict-gate-repository.ts=f21df5a8a7ce465d141c47c0f3e85d65f08eb86a4533aff60ddfd75c0d990011; P/invite/invite-acceptance-mapping.ts=baf66c760983a878ae8110e0f91532065f05ed9a89b4cb94c6df51b6c3c93e1d; P/project-access/project-access-mutation-adapters.ts=6f4cc700d4dbf72d9a3e5312c573b6f499ed6c5e56576f9945e2bca8aae39b52.
- 報告（未検証）: FIX SOURCE HASHES: P/runner/initial-analysis-production-transport.ts=d85b1d67d3d05f5861979f00a611c48cc16557bd3afc8c6eb16d240675555af9; P/runner/initial-analysis-progress.ts=2873c0014b31eef38a9613263481b20e50ee1486fc4702205487df55b7c6e775; P/runner/initial-analysis-runner-draft-ingress.ts=9225fa38081fd8dbb869b2ad775aceb0dad731ee70a92750a2691fcbbba5e4cd; P/runner/initial-analysis-runner-transport.ts=1aaf450bdf6bbc33f09424fe8a17da79d063d7ae79418d80a7148236c3338dce; T/integration/awop-05-11-c6-live-transport.test.ts=20718aab0515e2d525a3f511e49d52067d6b5b3ae006ccecafb0c47792ef3b66.
- 報告（未検証）: F01 — Owner: Runner project authorization. P/authorization/project-scope-runner.ts, readBinding, matchesPrincipal, authorize; candidate lines 484, 530, 648. Observed: readBinding mixes primitive presence, four identity matches, repository permission, repository lifecycle, Runner lifecycle, and project binding state; matchesPrincipal combines identity, connection state, closure, and current generation. Minimum arrangement: parse the scoped records once, then evaluate named binding identity, binding availability, connected-session identity, and current-generation invariants in their existing order. Keep authoritative rereads and fail-closed behavior. Existing tests include 'rejects stale, revoked, cross-owner, and cross-project reads while ignoring legacy custom values' and capability-revocation cases. Extend that public-entry test only for uncovered closedAt/session-link combinations. Exact proposed write files: [P/authorization/project-scope-runner.ts, T/unit/project-scope-runner.test.ts].
- 報告（未検証）: F02 — Owner: consumers of Project authorization results. P/authorization/role-permission-mutation.ts, isValidAuthorizationDecision/isValidMemberAuthorizationDecision, lines 506/528; P/invite/invite-lifecycle-mapping.ts, validAuthorization, line 186. Observed: duplicated result matching mixes subject/scope identity, required operation, Admin policy, and permission-version representation. Minimum arrangement: within each existing owner, validate and match the authorization projection once; apply the Admin requirement separately. Preserve the member path's different role requirement, catch behavior, and property evaluation order. Do not introduce a cross-domain authorization framework. Relevant tests are 'a non-Admin authorization result and a cross-Project result are denied without a write' and Invite issue/revocation authorization tests. Exact proposed write files: [P/authorization/role-permission-mutation.ts, P/invite/invite-lifecycle-mapping.ts, T/unit/role-permission-mutation.test.ts, T/unit/invite-lifecycle.test.ts].
- 報告（未検証）: F03 — Owner: Artifact share ingress postcondition. P/artifact/artifact-share-ingress.ts, assertStoredArtifact, line 800. Observed: one long rejection expression combines byte representation/digest, share identity, publication/scan/body state, creator/generation provenance, and timestamps. Minimum arrangement: retain the outer shape guard and catch boundary; check stored body integrity, share metadata identity, and publication/provenance postconditions as semantic groups, retaining short-circuit order and the same invariant error. Relevant existing tests cover transaction binding, compensation, quota-before-Audit, and rejected unscanned input. Add a corrupt repository-result case that observes no Audit and retained compensation behavior. Exact proposed write files: [P/artifact/artifact-share-ingress.ts, T/unit/awop-09-08-artifact-share-ingress.test.ts].
- 報告（未検証）: F04 — Owner: provider-permission Audit classification. P/audit/audit-event-contract.ts, validateProviderPermissionAuditAppendInput, lines 1040/1048. Observed: STATE_CHANGE/action classification and EXECUTION subject presence/identity are interleaved; the same execution-subject invariant is rebuilt in two branches. Minimum arrangement: make the action-to-event/subject classification explicit, then apply the execution-subject invariant where required. Retain mutation versus snapshot behavior and the existing subjectKind error field/priority. Caller evidence includes the execution-policy snapshot repository; tests include 'snapshot capture and STOP_WAITING audit are project-scoped and token-free'. Add only missing conflicting action/event/subject combinations. Exact proposed write files: [P/audit/audit-event-contract.ts, T/unit/awop-09-06-project-scoped-owner-audit.test.ts].
- 報告（未検証）: F05 — Owner: persisted Backup snapshot reconstruction. P/backup/backup-generation-persistence.ts, toPreparedCoreFromRow, lines 500–534. Observed: dbSnapshotPresent, four required nullable fields, an optional consistency-point field, construction, and the inverse absence check encode one snapshot state across a nested ternary and a later guard. Minimum arrangement: one local stored-snapshot parser owns ABSENT versus PRESENT, rejects the same partial combinations, and returns the existing ParsedDbSnapshot|null representation. Do not change the DB schema or integrity gates. Existing 'repository round-trips checksums and deletion records without widening project scope' and incomplete-generation tests are the safety net; add partial stored-row cases there. Exact proposed write files: [P/backup/backup-generation-persistence.ts, T/unit/awop-10-03-c0-backup-generation.test.ts].
- 報告（未検証）: F06 — Owner: WAITING receipt provenance. P/conflict/conflict-decision-application.ts, readWaitingReceiptApplicationChange and inspectWaitingReceiptProvenance, candidate lines 480–959. Observed: snapshot topology/revision deltas and persisted Task/Queue/Claim/Reservation/Execution/Lease/Command/Result/Answer provenance are reconstructed through long mixed presence, identity, state, generation, cardinality, and timestamp expressions. The pending second Execution/Lease is an additional implicit receipt phase. Minimum arrangement: retain the same transaction/read sequence; normalize the receipt delta and observed record sets, distinguish original WAITING receipt from receipt with pending resume, and evaluate the existing mismatch families through focused semantic checks. Keep every mismatch code, accumulated diagnostics, short-circuit receipt-proof evaluation, lock/CAS boundaries, and restore fence. Existing tests cover phase gates, stale revisions, released Reservation, and 'Web receipt WAITING provenance requires the original actor, safe stop and explicit answer'. Extend that fixture with pending-resume and missing/wrong identity cases per affected family; reuse the real-DB decision-apply gate. Exact proposed write files: [P/conflict/conflict-decision-application.ts, T/unit/awop-07-03-conflict-decision-application.test.ts].
- 報告（未検証）: F07 — Owner: semantic conflict observation and result selection. P/conflict/conflict-semantic-impact.ts, readSemantics/evaluateSemanticImpact, lines 340/552. Observed: ADD/DELETE/MODIFY before/after requirements are independently interpreted by uncertainByOperation and unknownWriteState; final outcome is selected through a business nested ternary using conflicts, physical outcome, uncertainty, and compatible-write review. Minimum arrangement: one operation-owned transition observation supplies required before/after facts; an explicit semantic outcome decision owns final precedence. Preserve the earlier incomplete-input return and existing conflict/review precedence, evidence ordering, and unknown projection. Existing tests cover operation transitions, missing state, compatible writes, and physical conflict. Exact proposed write files: [P/conflict/conflict-semantic-impact.ts, T/unit/awop-07-02-semantic-impact.test.ts, T/unit/awop-07-02-semantic-impact-review.test.ts].
- 報告（未検証）: F08 — Owner: Conflict Review triggering. P/conflict/conflict-review-trigger.ts, evaluateConflictReviewTrigger, line 127. Observed: nested reason searches encode precedence among clarification, technical scope, specification priority, and no-review while the surrounding function separately decides residual Task relation eligibility. Minimum arrangement: a named earlier-route decision owns the ordered blocking-reason selection; keep mechanical-result rejection and residual relation checks in their current sequence. Preserve REQUESTER_CLARIFICATION > TECHNICAL_SCOPE > SPECIFICATION_PRIORITY > NOT_REQUIRED for this branch. Existing tests include mechanical-result suppression and residual Task relation after Clarifying/Explore; add one mixed-reason precedence case. Exact proposed write files: [P/conflict/conflict-review-trigger.ts, T/unit/awop-07-06-c0-conflict-review-contract-trigger.test.ts].
- 報告（未検証）: F09 — Owner: independently valid specification conflict. P/conflict/specification-conflict-decision.ts, isIndependentConflict, line 476. Observed: approved-contract state, different requester, opposed target intent, asserted comparison facts, Map version provenance, and actual Map node state are folded into one expression. Minimum arrangement: separate approved opposing-target evidence from Map corroboration/current-baseline evidence, retaining all comparison assertions and concrete-record checks. Do not infer conflict from intent alone or remove apparently redundant corroboration. The caller's question/change/escalation ordering remains unchanged. Existing C5 tests distinguish change, unknown intent, true conflict, unavailable evidence, and version races. Exact proposed write files: [P/conflict/specification-conflict-decision.ts, T/unit/awop-09-21-c5-conflict-gate-control.test.ts].
- 報告（未検証）: F10 — Owner: Conflict Review result applicability. P/conflict/conflict-review-runner-recovery.ts, evaluateConflictReviewResultApplicability, line 600. Observed: input identity, current Contract/Map provenance, and the execution binding are combined into the stale-result expression, although binding identity already has its own sameBinding owner. Minimum arrangement: give current review-input provenance the same explicit ownership, then compose it with the existing binding invariant. Keep stale rejection before duplicate-result classification and retain the current catch-to-invalid behavior. Existing 'rejects stale and duplicate results before Decision application' covers changed Contract, Map, Session, and replay. Exact proposed write files: [P/conflict/conflict-review-runner-recovery.ts].
- 報告（未検証）: F11 — Owner: specification-conflict Gate persistence. P/gate/specification-conflict-gate-repository.ts, createOrUpdate/escalateToProjectAdmin update branches, lines 473/614. Observed: both paths rebuild the same project/task/kind/open/closedAt invariant and append different reason requirements. Minimum arrangement: one private open specification-Gate matcher owns the shared identity/lifecycle rule; retain exact review-ID matching for requester updates and the broader specification-reason requirement for Admin escalation. Keep updateMany version CAS, lookup fallbacks, transaction, and errors. Existing DB tests cover requester Gate reuse, Admin Gate reuse, and cross-project rejection. Add a focused wrong-kind/closed-record fixture case if not covered by the existing unit fixture. Exact proposed write files: [P/gate/specification-conflict-gate-repository.ts, T/unit/awop-09-21-c5-conflict-gate-control.test.ts].
- 報告（未検証）: F12 — Owner: Invite acceptance boundary mapping. P/invite/invite-acceptance-mapping.ts, validateInviteRecord, line 166. Observed: canonical round-trip validation, request/project identity, and constant-time token authentication share one rejection expression after parsing. Minimum arrangement: keep parsing/canonical-record validation separate from matching the requested Invite and authenticating its token; leave PENDING/expiry eligibility in its existing subsequent stage. Preserve parser failures as invariant errors versus nonmatching records returning null, and keep constant-time comparison at its original short-circuit point. Existing acceptance tests recheck state, expiry, token digest, issuer Admin, identity, rollback, and concurrency. Exact proposed write files: [P/invite/invite-acceptance-mapping.ts, T/unit/invite-acceptance.test.ts].
- 報告（未検証）: F13 — Owner: participant-removal Task stop adapter. P/project-access/project-access-mutation-adapters.ts, prismaProjectMemberRemovalTaskWaitingEventPort.publish, lines 435/464. Observed: scoped row identity, scalar validity, IN_PROGRESS eligibility, and optional current Execution eligibility are validated together before the transition repository is called. Minimum arrangement: normalize the scoped Task/Execution projection, then assert the operation's active-state preconditions. Keep absent Execution legal, the same invariant error, and Task/Execution transition plus membership revocation in the same caller transaction. Existing tests include 'participant removal moves an active Task and its current Execution to WAITING' and refusal before writes when no longer in progress. Add only missing malformed identity/version cases to that adapter fixture. Exact proposed write files: [P/project-access/project-access-mutation-adapters.ts, T/unit/awop-09-23-member-removal/task-waiting-adapter.test.ts].
- 報告（未検証）: F14 — Owner: Initial Analysis delivery/progress eligibility. P/runner/initial-analysis-production-transport.ts delegate, line 105; P/runner/initial-analysis-progress.ts createInitialAnalysisProgressReporter, lines 75–99. Observed: delivery combines persisted identity, binding/delegation state, expiry, and awaited connection lookup. Progress mixes credential liveness, analyst/Runner/Repository binding identity, lifecycle, and current baseline facts before replay/terminal handling. Minimum arrangement: normalize authoritative observations inside the existing transaction and separate credential liveness, analysis binding eligibility, baseline currency, and repository permission decisions. In delegate, preserve lazy connected() invocation after prior checks. In progress, preserve authorization before replay, valid replay before the terminal refusal, Serializable retry/CAS, and every error boundary. Existing PostgreSQL progress tests exercise identity, replay, ordering, concurrency, terminal fencing, revocation, and legacy projection; reuse them plus the existing transport tests. Exact proposed write files: [P/runner/initial-analysis-production-transport.ts, P/runner/initial-analysis-progress.ts].
- 報告（未検証）: F15 — Owner: Initial Analysis command/Draft proof. P/runner/initial-analysis-runner-draft-ingress.ts assertBindingMatches/persist, lines 151/162/328; P/runner/initial-analysis-runner-transport.ts assertScopeRecord/result matcher, lines 444/563. Observed: analysis grant identity, permitted binding lifecycle, fixed baseline versions/digests, and supervisor trace/result provenance are repeatedly reconstructed from different projections. Minimum arrangement: within the existing owners, distinguish analysis grant identity from captured baseline identity; validate the supervisor trace's actor/session binding separately from baseline and digest-derived result proof. Preserve boundary-specific independent validation, omitted/null Map-version rules, ACTIVE-or-CLAIMED acceptance, duplicate behavior, and all scope-denied errors. Existing transport tests cover taskless command creation, Draft replay, stale Session, and SAFE_STOPPED completion. Extend the existing transport fixture only for uncovered trace/baseline mismatches. Exact proposed write files: [P/runner/initial-analysis-runner-draft-ingress.ts, P/runner/initial-analysis-runner-transport.ts, T/baseline-analysis-api/initial-analysis-runner-transport.test.ts].
- 報告（未検証）: F16 — Owner: live-transport test diagnostics. T/integration/awop-05-11-c6-live-transport.test.ts, registrationRuntimeOwnerEvidence/serviceWaitFailureMessage, lines 296/1893/1896. Observed: route lookup outcome is selected by nested counter-delta precedence; process presence/exit state is independently reconstructed for exitCode and signal. These handwritten helpers determine failure evidence and are not exempt because they are tests. Minimum arrangement: a pure route-lookup observation decision retains negative-delta, resolution, failure, and no-call priority; a single process diagnostic observation supplies exitCode/signal consistently for unobserved, running, unavailable, and exited cases. Keep emitted labels unchanged and do not alter process control, signing, or fixture APIs. Add a small synthetic diagnostic table in the existing file; no App/service execution is needed to validate that table. Exact proposed write files: [T/integration/awop-05-11-c6-live-transport.test.ts].
- 報告（未検証）: F17 — SUPPLEMENTAL FIX, outside the 517 AST candidates: control-plane:src/control-server/gate/human-gate-domain.ts:57:implicit-state. Owner: Human Gate decision/resubmission lifecycle. HumanGate, applyHumanGateDecision at line 257, and P/gate/human-gate-resubmission.ts resubmitHumanGate at line 228 encode OPEN-ready versus OPEN-returned through returnRequirements presence. APPROVE/REJECT refusal and resubmission eligibility reconstruct that state separately. Minimum arrangement: one domain-owned internal review-state view distinguishes CLOSED, OPEN_READY, and OPEN_RETURNED while retaining the existing public/persisted status and fields. Preserve RETURN/ESCALATE behavior, unassigned-approver authorization as a separate axis, status-first error precedence, and resubmission evidence checks. Existing tests explicitly cover RETURN remaining OPEN, refusal before resubmission, same-approver resubmission, and approval afterward. Exact proposed write files: [P/gate/human-gate-domain.ts, P/gate/human-gate-resubmission.ts, T/unit/awop-07-07-c0-human-gate-domain.test.ts, T/unit/awop-07-07-c1-approver-resubmission.test.ts]. Source hashes: domain=514508597ebbf15e0ba43edf6ff93c61eb872c3d9e4f97aaa35b54eec71e052e; resubmission=f39178c2106841950955d35d51c5e7f2f442446e2ea3e14493489e2e158c0338.
- 報告（未検証）: PROPOSED VALIDATION: For each batch, use its named existing public-entry tests and only the specified missing semantic cases, affected repository/test TypeScript targets, changed-file ESLint, and git diff --check. Preserve the existing mandatory dedicated-DB gates for receipt application, progress authorization/concurrency, Gate persistence, and participant removal. Coordinator final-snapshot regression remains npm run check plus applicable CI gates. No command was executed here, and skipped integration tests are not counted as success.
- 報告（未検証）: NATIVE LEDGER: deployment/staging/diagnostics/capture.sh — KEEP: one operator capture workflow with root/window validation, bounded capture selection, and EXIT cleanup; no mixed product state decision. SHA-256 af988d3fa15ef5de21592c323e0271efaddf09314f12040dd9f39a8b672d4769, 134 lines. deployment/staging/diagnostics/setup-diagnostics.sh — KEEP: explicit provisioning sequence with version/prerequisite/account-shape guards; no implicit business lifecycle. SHA-256 e70b90f08a55217498508d0c675227edd1f06b611dd0d9990bcfbfd392a79357, 87 lines. deployment/staging/prepare-host.sh — KEEP: root guard and idempotent service-user/directory provisioning; splitting it would add indirection. SHA-256 59115230ba588efc3057312a170e22d8fb721471c732e056d7df05dd0e30826c, 28 lines. All were inspected as source only.
- 報告（未検証）: LEDGER 1/7:
  next.config.ts 201T:K6
  Q/database/reset-test-database.ts 65L:K3
  Q/demo/create-demo-project.ts 25L:K1
  Q/load/authenticated-command-claim-measurement.ts 50L:K1
  Q/load/authenticated-command-result-measurement.ts 77L:K1
  Q/load/authenticated-remote-cancel-measurement.ts 110L:K1 222L:K9
  Q/load/authenticated-runner-heartbeat-measurement.ts 47L:K1 78L:K8
  Q/load/database-artifact-measurement.ts 49L:K1 63T:K6 90L:K8
  Q/load/health-api-measurement.ts 55L:K1 70L:K1 84L:K1
  Q/load/run-synthetic-load.ts 64I:K9 92L:K9 191L:K9
  Q/load/staging-database-measurement-contract.ts 252L:K1 304L:K8 322L:K8 356L:K8 369L:K8
  Q/load/staging-database-measurement-process.ts 53L:K8 76L:K8 158L:K8 194L:K8 231L:K8 260L:K8 392I:K9
  Q/load/synthetic-load.ts 167L:K7 442L:K7
  Q/quality/check-architecture-boundaries.ts 101L:K2 119L:K2 313L:K2 337I:K9 373I:K9
  Q/quality/database-gate-test-paths.ts 23L:K1
  Q/quality/rewrite-import-aliases.ts 43L:K1 95L:K2
  P/api/internal-api-auth.ts 240L:K1 382L:K2 413L:K3
  P/artifact/artifact-share-ingress.ts 413L:K1 443L:K1 510T:K6 601L:K1 613L:K1 790L:K2 800L:F03 1033L:K1
  P/audit/audit-event-contract.ts 229T:K5 598L:K1 751L:K1 911L:K1 979L:K2 1040L:F04 1048L:F04
  P/audit/audit-event-ingress.ts 89L:K2
  P/audit/audit-event-query.ts 61T:K5 307L:K1 362L:K1 972L:K2
  P/authorization/project-authorization.ts 172L:K1 256L:K2 413L:K3
  P/authorization/project-scope-browser.ts 123L:K1 164L:K2 252L:K2 317L:K3
  P/authorization/project-scope-runner.ts 238L:K1 408L:K2 442L:K2 484L:F01 530L:F01 629L:K2 648L:F01
  P/authorization/project-scope.ts 202L:K1
  P/authorization/role-permission-mutation.ts 145T:K5 373L:K1 506L:F02 528L:F02 759L:K3
  P/backup/backup-capture.ts 281L:K1 385T:K6 559T:K6 725L:K3 741L:K3 845L:K2
  P/backup/backup-generation-contract.ts 144T:K5
  P/backup/backup-generation-input.ts 117L:K1 146T:K6 455L:K2
  P/backup/backup-generation-persistence.ts 442L:K3 466L:K2 500T:F05 501L:F05 523L:F05
- 報告（未検証）: LEDGER 2/7:
  P/backup/backup-generation-transfer.ts 61L:K2 132L:K2 244L:K3 327L:K2 445L:K2
  P/backup/backup-generation.ts 602L:K2 703L:K3 719L:K3 741L:K3
  P/backup/backup-restore.ts 73T:K5 219L:K2 236L:K2 270L:K3 328L:K2 342L:K2 505L:K3 532L:K3
  P/backup/backup-retention.ts 59T:K5 227T:K6 479L:K2 514L:K2 759L:K7
  P/confirmation-code/confirmation-code-contract.ts 268L:K1 322L:K1 334L:K1 346L:K1 434L:K7 446L:K7
  P/confirmation-code/confirmation-code-lifecycle.ts 401L:K3 416L:K3 479L:K2 492L:K2 577L:K3 664L:K3
  P/confirmation-code/confirmation-code-verification-port.ts 360L:K1 579L:K3
  P/conflict/conflict-decision-application.ts 221L:K1 261L:K1 335L:K2 369L:K3 480L:F06 509L:F06 531L:F06 577L:F06 699L:F06 716L:F06 728L:F06 743L:F06 813L:F06 844L:F06 873L:F06 886L:F06 902L:F06 938L:F06 959L:F06 1139L:K3
  P/conflict/conflict-decision.ts 177L:K1 190L:K1 298L:K2 334L:K2 341L:K2 454L:K3
  P/conflict/conflict-gate-control.ts 161L:K1 216T:K5 266I:K9
  P/conflict/conflict-input.ts 302L:K1
  P/conflict/conflict-physical-overlap.ts 126T:K6
  P/conflict/conflict-review-contract.ts 260L:K1 272L:K1 446L:K3 556L:K3 563L:K3
  P/conflict/conflict-review-runner-recovery.ts 224L:K1 337L:K3 507L:K3 600L:F10
  P/conflict/conflict-review-trigger.ts 80L:K1 127T:F08
  P/conflict/conflict-semantic-impact.ts 340L:F07 491L:K7 552T:F07
  P/conflict/specification-conflict-decision.ts 209L:K1 235L:K1 286T:K6 401L:K2 476L:F09
  P/conflict/specification-conflict-production-adapters.ts 131L:K3 209L:K3 237L:K3 285L:K3
  P/conflict/uncertainty-routing-contract.ts 192L:K1 215L:K1 255L:K1
  P/gate/human-gate-approver.ts 125L:K1
  P/gate/human-gate-authorization.ts 202L:K1 253L:K2 289L:K2 314T:K6 322L:K2
  P/gate/human-gate-domain.ts 199L:K1 224L:K1
  P/gate/human-gate-resubmission.ts 50T:K5 142L:K1
  P/gate/specification-conflict-gate-repository.ts 140L:K1 473L:F11 614L:F11
  P/invite/invite-acceptance-input.ts 138L:K1
  P/invite/invite-acceptance-mapping.ts 166L:F12 244L:K2 268L:K3 299L:K3
  P/invite/invite-acceptance.ts 299L:K3 593L:K3
  P/invite/invite-contract.ts 162L:K1 210L:K1 238L:K1 258L:K1 323L:K7
  P/invite/invite-lifecycle-input.ts 141L:K1 352L:K1
  P/invite/invite-lifecycle-mapping.ts 103L:K2 186L:F02
- 報告（未検証）: LEDGER 3/7:
  P/invite/invite-lifecycle.ts 398L:K2 429L:K2 929L:K3 985L:K3
  P/invite/invite-mail-boundary.ts 130L:K1 147L:K1
  P/invite/mailpit-invite-mail-adapter.ts 9L:K1 31L:K2
  P/invite/resend-invite-mail-adapter.ts 50L:K2
  P/observability/operational-alerts.ts 166L:K1
  P/pairing-exchange.ts 120L:K1 169L:K2 209L:K2 256L:K3 299L:K2
  P/project-access/project-access-mutation-adapters.ts 87L:K2 435L:F13 464L:F13 558L:K2
  P/project-access/project-access-mutation-contract.ts 255T:K5
  P/project-access/project-access-mutation-input.ts 84L:K1 230L:K2 243L:K2
  P/project-access/project-access-mutation.ts 138L:K2 361L:K7
  P/project-access/project-deletion.ts 80L:K2
  P/project-access/project-member-removal.ts 276L:K2
  P/provider-permission.ts 364L:K1 839L:K3
  P/runner-distribution/runner-release-metadata.ts 62L:K1 70L:K1 90L:K2
  P/runner/initial-analysis-production-transport.ts 105L:F14
  P/runner/initial-analysis-progress.ts 46L:K3 75L:F14 78L:F14 92L:F14 99L:F14 117L:K7
  P/runner/initial-analysis-runner-draft-ingress.ts 53T:K5 95L:K1 136L:K3 151L:F15 162L:F15 224L:K2 281L:K2 299L:K2 328L:F15
  P/runner/initial-analysis-runner-transport.ts 76T:K5 209L:K1 251L:K2 402L:K1 444L:F15 489L:K2 563L:F15 594L:K2 840L:K3
  P/task-comments/task-comment-web-operation.ts 87L:K2
  P/task-contract/scope-inclusion.ts 258L:K1 292L:K1 432L:K1 451L:K1 600T:K6 755L:K11
  src/instrumentation.ts 105L:K2 127L:K2 160L:K2 196L:K2 216L:K2 380L:K2 447L:K2
  src/shared/correlation-context.ts 119L:K1
  src/shared/structured-logging.ts 54T:K5 151L:K1 263L:K1
  T/api/request-impact-analysis.test.ts 30L:K4
  T/baseline-analysis-api/route.test.ts 189L:K4
  T/fixtures/awop-12-02-control-plane/index.ts 318L:K1
  T/fixtures/request-intake-runner-process.ts 72I:K9
  T/fixtures/task-workflow-provider.ts 48T:K5
  T/fixtures/task-workflow-runner-process.ts 80I:K9 367L:K1
  T/integration/awop-02-05-invite-lifecycle/fixtures.ts 451L:K2
- 報告（未検証）: LEDGER 4/7:
  T/integration/awop-03-01-request-api/fixtures.ts 291T:K5 326T:K6
  T/integration/awop-03-06-task-plan-task-scope.test.ts 30L:K1
  T/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts 40L:K1 225L:K4 260L:K4 267L:K4 298L:K4 331L:K4 338L:K4
  T/integration/awop-04-03-d1-supervisor-routing-validation.test.ts 33L:K1
  T/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts 37L:K1 516L:K8
  T/integration/awop-04-03-r4-durable-proposal-reservation.test.ts 29L:K1
  T/integration/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts 31L:K1 396L:K2
  T/integration/awop-04-03-r6-task-handoff-integrity.test.ts 24L:K1
  T/integration/awop-04-03-r7-reserved-reconciliation.test.ts 19L:K1
  T/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts 26L:K1
  T/integration/awop-04-04-d1/explore-accept-next-action.test.ts 50L:K1
  T/integration/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts 34L:K1
  T/integration/awop-04-08-d3-snapshot-invalidation-finalizer-guard.test.ts 33L:K1
  T/integration/awop-04-10-d1-finalizer-idempotent-reconcile.test.ts 183L:K3 214L:K3
  T/integration/awop-04-13-assigned-self-receipt.test.ts 66T:K5 113L:K7
  T/integration/awop-04-13-continuity-validation.test.ts 746T:K5
  T/integration/awop-04-13-initial-plan-admission.test.ts 26T:K5 91L:K1 524T:K5
  T/integration/awop-05-10-r7-signed-onboarding.test.ts 416L:K2 561L:K8
  T/integration/awop-05-11-c6-live-transport-fixture.ts 590L:K2 990L:K2 1006L:K3 1079T:K8 1234L:K2 1256L:K3 1329T:K10 1392L:K1 1404L:K2 1432L:K2 1756L:K2 1765I:K8
  T/integration/awop-05-11-c6-live-transport.test.ts 191L:K1 296T:F16 490T:K5 508T:K10 513T:K10 525T:K10 702T:K5 830L:K2 1385T:K10 1390T:K10 1474T:K10 1652L:K8 1810T:K10 1893T:F16 1896T:F16 3416L:K8 3956L:K3 4091T:K10
  T/integration/awop-06-04-child-task-receipt-transaction.test.ts 1240L:K7
  T/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts 31L:K1
  T/integration/awop-06-09-r4-safety-product-paths.test.ts 737L:K2
  T/integration/awop-07-10-production/child-task-replan.test.ts 44L:K1
  T/integration/awop-07-11-c0-cancel-state-machine.test.ts 411L:K8
  T/integration/awop-08-01-map-integrity/assertions.ts 404L:K3
  T/integration/awop-08-04-baseline-draft-persistence.test.ts 122L:K1 650L:K3 665L:K3 713L:K3 1313L:K1 1962L:K3 1995L:K3 2595L:K7 3242L:K3
  T/integration/awop-08-09-c1-map-domain-e2e.test.ts 1200L:K7
  T/integration/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts 85T:K5
  T/integration/awop-09-04-c1-i2-human-gate-browser-composition.test.ts 29L:K1
- 報告（未検証）: LEDGER 5/7:
  T/integration/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts 29L:K1
  T/integration/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts 24L:K1
  T/integration/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts 251L:K1
  T/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts 159L:K1 315L:K7 328L:K7
  T/integration/awop-09-10-audit-ingress-search.test.ts 91L:K4 233T:K5 279L:K3
  T/integration/awop-09-14-C1/task-comment-fixture.ts 96L:K1
  T/integration/awop-09-14-I2/task-comment-browser-harness.ts 96L:K1 128L:K8 146L:K8
  T/integration/awop-09-15-C0/current-user-api.test.ts 28L:K1
  T/integration/awop-09-19-c11-finalizer-settings-execution.test.ts 124L:K1 375T:K5
  T/integration/awop-09-19-c13-requester-private-request-list.test.ts 273L:K3
  T/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts 80L:K1 491T:K5
  T/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts 45L:K1
  T/integration/awop-09-19-c33-d3/migration.test.ts 36L:K1
  T/integration/awop-09-19-c5-automation-settings-api.test.ts 38L:K1
  T/integration/awop-09-21-c10/control-provider-policy.test.ts 39L:K1
  T/integration/awop-09-21-c13-d1/specification-intent-review.test.ts 26L:K1
  T/integration/awop-09-21-c14/conversation-delivery.test.ts 55L:K1
  T/integration/awop-09-21-c16/plan-route.test.ts 36L:K1
  T/integration/awop-09-21-c2/request-plan-control.test.ts 38L:K1
  T/integration/awop-09-21-c5/specification-conflict-gate.test.ts 29L:K1
  T/integration/awop-09-21-c8-control-manual-integration.test.ts 46L:K1
  T/integration/awop-09-22-c5-d1/task-decision-answer.test.ts 997L:K3 1002L:K3 1008L:K3
  T/integration/awop-11-02-c1/demo-initial-analysis-flow.ts 56L:K1
  T/integration/baseline-analysis-api/production-flow.integration.test.ts 64L:K1
  T/integration/baseline-analysis-api/taskless-baseline-confirm.integration.test.ts 40L:K1
  T/integration/baseline-analysis-api/taskless-correlation.integration.test.ts 27L:K1
  T/integration/migration-recovery.test.ts 22T:K5
  T/integration/request-intake-conversation.test.ts 237T:K5 316I:K9 830L:K1
  T/load/database-fair-dispatch-cancel-diagnostics.ts 43T:K10 54T:K10 72T:K10 81L:K1 114L:K3 239L:K7
  T/load/database-fair-dispatch-measurement.test.ts 427L:K1 964L:K1 1293L:K1
- 報告（未検証）: LEDGER 6/7:
  T/load/database-persistence-measurement.test.ts 428L:K3
  T/load/database-queue-fixture.test.ts 564L:K1
  T/load/database-remote-cancel-result-measurement.test.ts 708L:K1
  T/load/database-safety-product-paths-measurement.test.ts 511L:K1
  T/load/http-api-measurement.test.ts 27L:K1
  T/load/synthetic-load.test.ts 204L:K8 205L:K8
  T/load/test-only-runner-api-server.ts 114L:K9 145T:K5
  T/unit/application-session.test.ts 126L:K4 143L:K4
  T/unit/auth-server-bootstrap.test.ts 193L:K2 234L:K2
  T/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts 93L:K4 220L:K4
  T/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts 197L:K4
  T/unit/awop-03-05-d0-contract-version-store.test.ts 41L:K4
  T/unit/awop-03-06-scope-inclusion.test.ts 556T:K5
  T/unit/awop-04-01-D0-task-state-process-contract.test.ts 44T:K5
  T/unit/awop-04-01-D1-transition-guard-history.test.ts 51T:K5 203L:K4
  T/unit/awop-04-03-d0-supervisor-proposal-schema.test.ts 122L:K3
  T/unit/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts 47T:K6 77L:K4 85L:K2
  T/unit/awop-04-06-d2-verifier-integration.test.ts 281L:K3
  T/unit/awop-04-09-d1-commit-result-reconcile.test.ts 190L:K4 321L:K4 358L:K4
  T/unit/awop-04-13-finalizer-continuation-jsonb.test.ts 264L:K7 293L:K7 330L:K7
  T/unit/awop-04-13-review-integration-observation.test.ts 46T:K5 52T:K5
  T/unit/awop-05-02-runner-registration.test.ts 115L:K4
  T/unit/awop-06-03-claim-reservation-faults.test.ts 517L:K3
  T/unit/awop-07-02-physical-overlap-review.test.ts 197L:K3
  T/unit/awop-07-03-conflict-decision-application.test.ts 525T:K5
  T/unit/awop-07-04-routing-contract.test.ts 99L:K3
  T/unit/awop-08-01-map-schema-contract.test.ts 35T:K5
  T/unit/awop-08-04-baseline-draft-lifecycle.test.ts 174T:K5 176T:K5
  T/unit/awop-09-02-C0-durable-command-outbox.test.ts 89L:K4
  T/unit/awop-09-02-C1-result-replay-stale-guard.test.ts 226L:K3 279T:K6 303T:K6
- 報告（未検証）: LEDGER 7/7:
  T/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts 318L:K4 328L:K2
  T/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts 204T:K5
  T/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts 243L:K4
  T/unit/awop-09-14-C0-task-comment-repository.test.ts 64T:K5 105T:K5
  T/unit/awop-09-19-c11-finalizer-settings-execution.test.ts 412T:K5 1799L:K4 1844L:K4 1856L:K2
  T/unit/awop-09-19-c13-requester-private-request-list.test.ts 130T:K6 278L:K4
  T/unit/awop-09-21-c16-plan-route.test.ts 464L:K2
  T/unit/awop-09-21-c2-request-plan-control.test.ts 605L:K2
  T/unit/awop-09-21-c5-conflict-gate-control.test.ts 101T:K5
  T/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.ts 140L:K3
  T/unit/awop-09-23-member-removal/task-waiting-adapter.test.ts 57L:K4 85L:K4
  T/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts 179L:K3
  T/unit/confirmation-code-lifecycle.test.ts 195L:K4 219L:K4 249L:K4
  T/unit/confirmation-code-repository.test.ts 304L:K4
  T/unit/confirmation-code-verification-port.test.ts 87T:K6
  T/unit/invite-acceptance.test.ts 140L:K4
  T/unit/invite-lifecycle.test.ts 234L:K4
  T/unit/membership-repository.test.ts 104L:K4 121L:K4
  T/unit/project-analysis-setup.test.ts 37L:K4
  T/unit/project-authorization.test.ts 140L:K4
  T/unit/project-list-read-model.test.ts 140L:K4
  T/unit/project-scope-browser.test.ts 199L:K2 207L:K4
  T/unit/request-repository.test.ts 265L:K4 272T:K5
  T/unit/role-permission-mutation.test.ts 231L:K4 262L:K4
  T/unit/runner-self-revocation.test.ts 77I:K9
  T/unit/state-machine-test-harness.test.ts 83L:K7
- 報告（未検証）: COVERAGE AND LIMITS: The ledger covers 517 candidates in 206 candidate-bearing files, with 50 FIX occurrences grouped into F01–F16 and 467 KEEP occurrences. KEEP totals: K1=136, K2=89, K3=70, K4=44, K5=42, K6=17, K7=20, K8=23, K9=13, K10=12, K11=1. The three native files are separately classified above. F17 is one additional implicit-state root cause, not an extra AST candidate. No inventory candidate remains unresolved. Hash reconciliation includes all 655 manifest files; files without inventory candidates do not imply additional candidate classifications. File size alone, intentional class/barrel/signing corrections, and unrequested legacy-policy removal are not findings. Implementation proposals are not claims of runtime equivalence or successful tests.

## Follow-up

- なし
