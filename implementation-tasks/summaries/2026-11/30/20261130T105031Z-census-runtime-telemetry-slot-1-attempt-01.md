# census-runtime-telemetry 実行Summary

- Task: census-runtime-telemetry
- Worker: slot-1
- Attempt: d2ea2d43-81c0-4ba2-8219-9e798211d126
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:50:31.439Z

## 実行結果

At 81a55d6, the scoped source shows no Rust per-request logging middleware and shows that the old request.create structured-log object is a projection, not an emitted log at that call site. The old production emitting sink and its route coverage could not be established within the declared read scope, so an operator-visible regression cannot be confirmed.

## 変更Path

- なし

## 検証

- Static inspection with git show and git grep at 81a55d6, limited to the declared read scope: Completed for the scoped TypeScript correlation and logging references and Rust router, middleware, and logging calls. No runtime or service access was performed.

## Findings

- 報告（未検証）: Observed: src/app/api/projects/[projectId]/requests/route-implementation.ts:678 constructs an info-level request.create StructuredLog. At lines 765–785, POST /api/projects/{projectId}/requests generates a web-prefixed correlation ID and passes only the projection's correlation field to requestApi.create; the shown route does not serialize or emit the log object. src/shared/structured-logging.ts:305 and :324 define creation and serialization helpers, respectively, but their presence alone does not establish an operator-visible log.
- 報告（未検証）: Observed: the corresponding Rust request operations are registered in crates/awop-control-plane/src/browser_requests.rs:49. Its RequestFailure conversion at lines 91–118 maps database errors and other failures to HTTP responses without logging at that point. This is a concrete handler comparison, not evidence that an old emitted request.create event disappeared.
- 報告（未検証）: Observed: crates/awop-control-plane/src/http.rs:145 assembles the browser, runner, OAuth and health routers without a logging or correlation layer; crates/awop-control-plane/src/main.rs:267 adds an intake extension. A scoped search found no tracing, log, or request middleware calls in the Rust source; the eprintln calls found are startup or background-worker diagnostics. Thus this application source does not provide a common per-request structured diagnostic across its registered routes. External infrastructure and dependency behavior were not inspected.
- 報告（未検証）: Unresolved: src/auth/server-runtime-owner.ts:1–46 references production modules under src/control-server, outside the declared read scope. The scoped search did not identify an actual old production HTTP log sink or establish all routes that feed one. No complete list of affected route pairs or claim of lost operator-visible diagnostics is justified on this evidence.

## Follow-up

- Provide a read scope covering the old production HTTP server entry point and src/control-server logging and composition modules, including any actual sink and callers, so emitted fields and all affected routes can be compared with the Rust handlers.
