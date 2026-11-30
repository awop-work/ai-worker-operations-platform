# internal-api-results-review-20261103 実行Summary

- Task: internal-api-results-review-20261103
- Worker: slot-2
- Attempt: 50f035c5-301d-43f5-9d8b-bd7ee885bbe3
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-03T07:06:25.912Z

## 実行結果

The read-only review of internal-api-results-protocol-20261103 found two Control Plane integration breaks, a hostile-proxy regression in shared envelope validation, and migration documentation and coverage gaps. The comparison used Protocol HEAD b552ec4 as the pre-change baseline and the current working tree as the review target. Static inspection confirms that the shared envelope APIs use one validation core and that the main field order, UTF-8 sizing and single payload serialization path are retained. No downstream validation was performed.

## 変更Path

- なし

## 検証

- git diff --check -- common/contracts.ts common/internal-api-contract.ts tests/internal-api-contract.test.ts tests/shared-contracts.test.ts: Passed.
- Protocol and Control Plane tests, builds and downstream checks: Not run, as required by the task contract. Findings are based on source and test inspection.

## Findings

- 報告（未検証）: [P1] Migrate the authentication middleware before adopting the result API — [internal-api-contract.ts](../../[local path omitted] serializeInternalApiRequest now returns InternalApiResult<string>, but [internal-api-auth.ts](../../[local path omitted] passes that object directly to deserializeInternalApiRequest and treats its returned result as an envelope. When this Protocol snapshot is linked, the declared Control Plane return type is incompatible; if types are bypassed, deserialization returns SERIALIZATION_FAILED without throwing and the middleware can proceed to session or Runner scope checks with a failure object. createInternalApiError and createInternalApiErrorResponse also now return results, while the denial path expects their unwrapped values. Passing a normal failure to toInternalApiErrorPayload would lose its code and field because that function now always produces INTERNAL_ERROR.
- 報告（未検証）: [P1] Migrate the Request route's validator boundary and both compositions — [internal-api-contract.ts](../../[local path omitted] validateInternalApiRequest now returns InternalApiResult<InternalApiRequest<T>>, while [route-implementation.ts](../../[local path omitted] and [server-bootstrap.ts](../../[local path omitted] still declare a direct envelope. If linked without migration, the declarations are incompatible; if types are bypassed, the route reads payload from the result wrapper and rejects valid envelope requests with the existing 400 response. The default validator is also passed through [server-production-runtime.ts](../../[local path omitted] [request-production-composition.ts](../../[local path omitted] and [server-runtime-owner.ts](../../[local path omitted]
- 報告（未検証）: [P2] Preserve required fields when an input proxy changes Object.defineProperty — [contracts.ts](../../[local path omitted] The new shared core calls the mutable global Object.defineProperty after each input property read. An otherwise valid proxy can pass the exact-record descriptor checks, replace Object.defineProperty with a one-call no-op while its operationId is read, and restore it during that call. The validator then returns success with no operationId; Internal API serialization can emit that malformed envelope. The pre-change object-literal construction did not have this particular dependency. This scenario is derived from the code and was not executed.
- 報告（未検証）: [P2] Document the result API and compatibility decision — [internal-api-contract.ts](../../[local path omitted] The public success and failure shapes changed across the Browser and Runner entrypoints, but [README.md](../../[local path omitted] still directs consumers to removed Internal API and operation error factories and guards. It provides no result-unwrapping or failure-mapping migration instructions, nor a supported-version decision for this change.
- 報告（未検証）: [P2] Restore result-aware consumer coverage for validation failures — [internal-api-contract.test.ts](../../[local path omitted] The pre-change test asserting that an invalid request cannot reach a state-changing callback was removed; the replacement checks result values locally. Existing [Control Plane integration tests](../../[local path omitted] retain some ordering checks, but do not establish exact code and field mapping, response presence, normalized stateful-toJSON payloads, and unexpected-throw behavior for the migrated result path.

## Follow-up

- Proposal: update validateAndNormalizeRequest to unwrap serializeInternalApiRequest<T>(value: unknown, limitProfile: InternalApiLimitProfile): InternalApiResult<string>, then deserializeInternalApiRequest<T = unknown>(value: unknown, limitProfile: InternalApiLimitProfile): InternalApiResult<InternalApiRequest<T>>. Map ordinary failure code and field through createInternalApiError(code: unknown, field?: unknown): InternalApiResult<InternalApiErrorPayload>; reserve toInternalApiErrorPayload(error: unknown): InternalApiErrorPayload for unexpected throws. Unwrap createInternalApiErrorResponse(input: CreateEnvelopeInput<InternalApiErrorPayload>, limitProfile: InternalApiLimitProfile): InternalApiResult<InternalApiErrorResponse> only on success.
- Proposal: change AuthServerInternalApiRequestValidator to <T = unknown>(value: unknown, limitProfile: InternalApiLimitProfile) => InternalApiResult<InternalApiRequest<T>>, and RequestRouteInternalApiBoundary.validateRequest to <T = unknown>(value: unknown) => InternalApiResult<InternalApiRequest<T>>. Update both compositions, the runtime-owner pass-through, route handling and injected test validators. In [production-composition.test.ts](../../[local path omitted] unwrap createInternalApiRequest before JSON serialization.
- Proposal: preserve shared envelope construction without relying on a global method that an input trap can replace; add a proxy case and result-aware Browser and Runner integration coverage when testing is permitted. Keep ordinary Request-route failures and unexpected validator throws mapped to its existing invalid response.
- Proposal: update the Protocol migration documentation with result shapes, safe failure-to-wire mapping, consumer rollout and the separate package, boundary and wire-version decisions.
- Unresolved: supported published versions and consumers outside the declared read scope remain unverified. A pre-existing serializer risk also merits separate investigation: a payload toJSON hook can change Object.prototype.toJSON before final wire serialization, potentially replacing the measured representation. The pre-change serializer has the same exposure; it was not exercised during this review.
