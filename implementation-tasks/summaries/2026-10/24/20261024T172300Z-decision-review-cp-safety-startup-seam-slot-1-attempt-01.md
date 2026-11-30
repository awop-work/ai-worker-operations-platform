# decision-review-cp-safety-startup-seam 実行Summary

- Task: decision-review-cp-safety-startup-seam
- Worker: slot-1
- Attempt: 87d45182-22cf-4581-b10e-3c4ee066dd30
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-24T17:23:00.952Z

## 実行結果

An implementable arrangement exists entirely within the existing fixture: start a real AuthServerRuntimeOwner with Runner transport unavailable and no safetyQueueProcess, then publish a separate real createRemoteCancelProductionComposition configured with safetyQueueRuntime through the existing public owner port. Its production factory supplies actual authentication and queued Task transport without starting Safety workers. This avoids initial-tick races, preserves the authenticated HTTP route, and does not depend on NODE_ENV, sleeps, SDK interception, or production changes. Review completed through static inspection only; implementation, compilation and DB behavior remain unverified.

## 変更Path

- なし

## 検証

- Read-only source inspection using sed and rg across the declared scope and the two explicitly cited review/draft resources.: Inspected guidance, relevant central maintainability/TypeScript/test skills, canonical B-09, formal R4 acceptance criteria, fixture lifecycle, public composition factories, route lookup, queue dispatch and evidence consumers. No implementation, tests, DB access, services, credential/environment-value inspection, Git operations or delegation.
- node_modules/.bin/tsc -p scripts/load/tsconfig.json --noEmit: Prospective implementation check; not run. Must accept the public owner facade without casts, SDK extensions or suppressions and eliminate the obsolete safetyQueueProcess type error.
- node_modules/.bin/eslint tests/load/database-safety-product-paths-measurement.test.ts scripts/load/staging-database-measurement-contract.ts scripts/load/staging-database-measurement-process.ts tests/load/staging-database-measurement.test.ts: Prospective targeted lint; not run. Implementation owner should also run git diff --check.
- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/load/staging-database-measurement.test.ts: Prospective offline regression; not run. Require updated evidence acceptance/projection/sanitization and rejection of obsolete 503 evidence, duplicate work, and broken safety invariants. This does not establish real authenticated DB admission.
- RUN_DATABASE_LOAD=1 JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/load/database-safety-product-paths-measurement.test.ts: Prospective coordinator check against an approved dedicated loopback awop_test DB; not run. Require an executed, non-skipped test; four 204 responses; four distinct acknowledged operations; pending backlog and replay assertions; HELD-before-dispatch safe stop; expiry invariants; fixed budgets; closed listener, stopped owner and verified owned-schema cleanup.
- RUN_DATABASE_INTEGRATION=1 JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test --test-concurrency=1 tests/integration/awop-06-09-r4-safety-product-paths.test.ts tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts: Prospective relevant dedicated-DB gates; not run. Reuse applicable evidence from the same accepted snapshot where available. Missing-proof, stale-identity and failed-handoff coverage must remain; skips do not satisfy acceptance.

## Findings

- 報告（未検証）: Observed ownership: src/auth/server-runtime-owner.ts:509 constructs createRemoteCancelProductionComposition. Only a supplied safetyQueueProcess causes it to pass safetyQueueRuntime, derived from maximum lane batch size and pollIntervalMs (:516–525). Separately, :689–729 creates and starts Liveness, Cancel and Result workers. src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:169 forwards the runtime into createPrismaTaskTransport; its start method (:180) performs integrated-revert recovery and creates no Safety worker or polling timer.
- 報告（未検証）: Observed failure of the unapplied draft: src/control-server/runner-transport/task-transport.ts:2662 returns without enqueueing when runtime is absent; :2842 releases a WAITING safe-stop Lease inline in that case. Omitting safetyQueueProcess from the original owner alone therefore breaks queued ingress and the HELD-before-dispatch assertion. There is a second constraint: :3454 rejects construction without runtime under NODE_ENV=production. scripts/load/staging-database-measurement-contract.ts:285 copies the parent environment into the child, so the smaller default-ENABLED-owner/task-only-overlay variant would introduce an unproven environment precondition.
- 報告（未検証）: Proposed fixture-only wiring, inside tests/load/database-safety-product-paths-measurement.test.ts:startSafetyRoute. Import AuthServerRuntimeOwnerWithOAuth from the existing owner module and createRemoteCancelProductionComposition from @/src/control-server/workflow/finalizer/remote-cancel-production-composition.js. Retain existing credential issuance and schema validation. Replace the owner setup with this shape:
  const baseOwner = createAuthServerRuntimeOwner({
    createPrismaClient: () => new PrismaClient({
      datasources: { db: { url: schemaUrl } },
    }),
    hmacEnvironment: loadHmacEnvironment,
    keyResolver,
    appBaseUrl: loadControlServerOrigin,
    secure: true,
    remoteCancelClaimTtlMs: 30_000,
    runnerTransportMode: "UNAVAILABLE",
  });
  routeOwner = baseOwner;
  await baseOwner.start();
  const queued = createRemoteCancelProductionComposition({
    client: database(),
    appBaseUrl: loadControlServerOrigin,
    hmacEnvironment: loadHmacEnvironment,
    keyResolver,
    claimTtlMs: 30_000,
    runnerTransportMode: "ENABLED",
    safetyQueueRuntime,
  });
  await queued.start();
  const publishedOwner: AuthServerRuntimeOwnerWithOAuth = Object.freeze({
    ...baseOwner,
    getRunnerTransportRouteDependencies() {
      baseOwner.getRunnerTransportRouteDependencies();
      return queued.runnerTransport;
    },
  });
  routeOwner = publishedOwner;
  configureAuthServerRuntimeOwner(publishedOwner);
  routeServer = await startTestOnlyRunnerApiServer();
  No safetyQueueProcess is passed. Register only publishedOwner: src/instrumentation.ts:212 makes registration immutable. The base getter invocation preserves its lifecycle guard.
- 報告（未検証）: Rationale and authentication: the unavailable base composition avoids constructing an unconfigured Task transport and starts no Safety lanes. The published Runner bundle comes wholly from the ENABLED production factory: real registration, createRunnerAuthentication, Remote Cancel transport and createPrismaTaskTransport with the explicit runtime. src/app/api/runner/v1/messages/route.ts:48–62 still parses the protocol message, verifies its bearer credential against Runner/session/generation and invokes actual Task transport. The production ingress still reauthorizes inside its Serializable mutation transaction (:2808–2864). Use the same existing origin, HMAC environment, resolver and schema as credential issuance; do not fabricate principals or successful responses. The optional owner-level projectScope port is not consumed by this message route; Task transport retains its own authoritative scope checks.
- 報告（未検証）: Lifetime and side effects: queued uses database(), whose declared return is an ordinary PrismaClient, so no SDK-type or extended-client assignability assumption is needed. This reuses the fixture's existing pool; the base owner retains its existing separate schema-scoped pool. The facade forwards the real start/stop/state and other owner ports. Close HTTP first, then stop routeOwner, then disconnect the fixture client and perform the existing owned-schema cleanup (:439–488). Assign baseOwner before awaiting startup so later factory/listener failure still has cleanup ownership. The additional composition has no independent stop method because its awaited start is recovery, not a background process. Base authentication/browser ports remain real; this fixture measures the separately published Runner bundle.
- 報告（未検証）: Other background work is distinct: server-runtime-owner.ts:539 gates automatic initial analysis on productionInitialAnalysis===true and ENABLED mode, so this arrangement does not start it. The workflow continuation at :741 still starts and defaults to 1000 ms without safetyQueueProcess. It does not claim Safety operations. resumePendingTaskWorkflows requires WORKFLOW_RESULT_EVIDENCE (src/control-server/workflow/task-workflow-production-continuation.ts:587); finalizer recovery requires WORKFLOW_FINALIZER_PENDING and a REVIEW Task (task-workflow-production-persistence.ts:233). Fixture commands use plain awop-load-noop parameters without workflow receipt provenance, and Result payloads contain no workflow output. Thus these polls have no applicable fixture continuation, though their query overhead remains part of the real owner lifetime.
- 報告（未検証）: Preserve the bounded workload: use the existing safetyQueueRuntime={safetyCapacity:1,retryAfterMs:30000} for both queued ingress and createQueueRepository. Four HTTP requests remain blocker Result, second Result accepted while blocker stays PENDING, exact second-message replay, and authenticated safe-stop Result; require [204,204,204,204]. Assert one SUCCEEDED Result and one corresponding safety marker after admission and again after replay. Drain exactly two distinct EXECUTION_RESULT operations, one SAFE_STOP and one LEASE_EXPIRY. Preserve the final EMPTY probe as a completeness check; it is not a fifth dispatched operation.
- 報告（未検証）: Dispatch identity must replace positional assumptions in fixture:562–580. For the first two dispatches, require DISPATCHED, lane SAFETY, kind EXECUTION_RESULT and payload.type===SAFETY; narrow operation.payload.payload with the existing isRecord helper. Match its resultId plus project/task/execution against the two expected messages/claims, reject unknown or already-consumed identities, and record each returned operationId once. Read and time the ACKNOWLEDGED row for the matched claim. Apply the same identity checks to safe stop and expiry, and finish with four unique operationIds. Do not duplicate the private runnerResultSafetyOperationId hashing algorithm or assume fair scheduling visits a particular Project first.
- 報告（未検証）: Time bounds: startSafetyRoute needs only the seeded FairFixture and schema, so move its startup before seedSafetyClaims at fixture:501–508. This keeps recovery/listener setup outside the default 60000 ms Lease lifetime. After claims are created, require each ClaimReservationResult.expiresAt to exceed the current time plus the existing 45000 ms pass allowance; the field is public in claim-reservation-transaction-contract.ts:148–160. Fail on insufficient remaining time rather than extending production leases. Retain the 90000 ms test limit, four-request cap, concurrency 1, 5000 ms request timeout and byte limits. Keep HELD before safe-stop dispatch, RELEASED afterward with Task WAITING/nonterminal; explicitly expire only the selected remaining Lease, require WAITING/HELD after dispatch, duplicate expiry zero and EMPTY queue. No polling exclusion window or arbitrary delay is needed.
- 報告（未検証）: Alternative assessment: configured three-lane workers plus a long poll interval still race because createSafetyQueueWorker.start (:283) launches void tick(), while owner.start only awaits those immediately resolving start calls. Liveness performs discovery before claiming (:260), and claim/process transactions can follow; observing one read or an empty table is not a completion barrier. A valid barrier would need all three completed initial ticks, completed discovery/claim/processing transactions, failure propagation and a deadline before the first periodic tick. No public owner API exposes those joins. SDK interception adds transaction/type coupling; sentinel jobs alter workload counts. Stopping the owner drains ticks but also disconnects Prisma and invalidates getters, so retaining stopped dependencies is unsuitable. The public factory/port arrangement avoids that synchronization burden and preserves queued admission.
- 報告（未検証）: Prospective paths remain exactly the existing four: tests/load/database-safety-product-paths-measurement.test.ts; scripts/load/staging-database-measurement-contract.ts; scripts/load/staging-database-measurement-process.ts; tests/load/staging-database-measurement.test.ts. No helper file or production edit is needed. Remove the obsolete fixture safetyQueueProcess constant and rejection-code import. Replace obsolete capacityRejectCode/capacityRejectedResults/rejectedResultRowsPersisted evidence consistently in both types, parser, summary projection and offline cases. Use observed backlog and before/after replay counts; do not accept the old 503 contract. Keep parser decisions separated by route outcomes, admission/replay, work completeness, safety state, expiry and bounds. The small setup composition belongs in the existing startSafetyRoute rather than a new wrapper framework.
- 報告（未検証）: Requirements and limits: spec requirements/13-decisions.md:143–159 fixes durable authenticated admission and three production worker lanes; this proposal changes only a manual-dispatch test composition and does not claim to measure production worker concurrency or throughput. Formal AWOP-06-09-R4 acceptance criteria (:26–31) still require proof-gated Lease release, stale protection and atomic updates. Existing R4 tests at :749, :835, :897 and :1246 provide relevant explicit-runtime, invalid-proof, renewed-Lease and congested-admission coverage. The accepted source review and current Root draft were treated as evidence; their process-omission proposal is not implemented or endorsed. No remaining source-level obstacle was found for the proposed composition; typecheck and dedicated-DB confirmation are still required.

## Follow-up

- Replace the unapplied draft's process-omission instruction with the explicit real-composition/public-owner-port arrangement, including its startup order and Lease-budget guard. Keep implementation within the four existing fixture/evidence paths.
- After implementation, obtain the targeted offline checks and approved dedicated-DB evidence. Verify that the published Runner dependencies are the queued production composition, all four dispatch identities are unique, no background Safety consumer exists, and cleanup succeeds on both normal completion and startup failure.
