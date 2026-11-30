# test-audit-control-plane-batch-158 実行Summary

- Task: test-audit-control-plane-batch-158
- Worker: slot-2
- Attempt: a348acf6-3783-4e12-a3b3-efeb7a20f1ed
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:15:59.455Z

## 実行結果

Static, read-only audit: 8 test declarations register 8 runtime cases; no loops, parameterized registrations, skips, or conditional registrations. Primary categories: A=7, B=0, C=0, D=0, E=0, F=0, U=1. Execution status and test value are independent and can overlap; inclusion in CI is not proof of a successful run. Baseline 926772ffe2e8b13644de942190671860012db6c7 was supplied by the coordinator; the available git-status snapshot reports matching short HEAD 926772f, but the full current HEAD was not independently checked.

## 変更Path

- なし

## 検証

- Static inspection of target file, tsconfig.control-plane-tests.json, package.json, CI workflow, compiled-test discovery and exclusion code, Caddyfile, requirements and formal ticket: Completed; 8 direct declarations and 8 expected runtime cases, no dynamic parameters. No tests executed.

## Findings

- 報告（未検証）: tests/unit/awop-10-10-staging-https-config.test.ts:15 — A — “staging Caddy template has an explicit HTTP to HTTPS redirect”: checks explicit redirect disabling, same-host HTTPS 308 with URI preservation, and absence of proxying to port 80. This protects the staging public-entry contract in requirements/10-deployment-and-quality.md:67 and implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-10-staging-https-entry.md:27-33. Static patterns do not establish real HTTP behavior.
- 報告（未検証）: tests/unit/awop-10-10-staging-https-config.test.ts:24 — A — “staging Caddy template routes same-origin API and Web traffic to separate local processes”: checks HTTPS site, no internal TLS, API matcher, local 3001/3000 proxy targets, no handle_path, and absence of several sensitive service terms/ports. These collectively protect public routing and path preservation described in implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-10-staging-https-entry.md:75-77. tests/unit/awop-10-11-staging-services-config.test.ts:139-149 overlaps with some literal port and service exclusions, but does not match the entire boundary or fault set; not B.
- 報告（未検証）: tests/unit/awop-10-10-staging-https-config.test.ts:40 — A — “Control Plane scripts bind to a port distinct from the Web process”: checks dev and start scripts both specify port 3001; this detects a process-port collision/mismatch against the staging routing contract, with current scripts at package.json:12,24 and Caddy targets at deployment/staging/Caddyfile:36-42. It does not inspect the Web process itself.
- 報告（未検証）: tests/unit/awop-10-10-staging-https-config.test.ts:45 — U — “template cannot accidentally target the production domain or carry credentials”: checks for a staging-domain placeholder and rejects a literal domain and a short list of credential-related words. It detects those literal mistakes but does not reliably detect arbitrary credential values or all ways to target production. Whether this heuristic offers sufficiently unique security coverage relative to repository-wide secret checks has not been established; do not infer B or D.
- 報告（未検証）: tests/unit/awop-10-10-staging-https-config.test.ts:54 — A — “staging HTTPS requires IP allowlisting and Basic Auth for browser access”: detects disappearance of the allowed-IP matcher, credential placeholders in a basic_auth block, or the Forbidden 403 literal. These are security contract elements in implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-10-staging-https-entry.md:31-33,49-52. Its independent global regex assertions do not prove Basic Auth is nested on every browser route or that forbidden requests actually receive 403.
- 報告（未検証）: tests/unit/awop-10-10-staging-https-config.test.ts:60 — A — “runner API keeps bearer authentication behind the same IP allowlist”: checks runner path matcher and a textual sequence for allowed handler, runner proxy, and subsequent basic_auth handler. This detects removal or reordering of key elements of the runner-versus-browser authorization boundary required by the ticket:31-33. Regex spanning braces is not a parser and does not prove correct nesting, bearer validation, or effective IP restrictions.
- 報告（未検証）: tests/unit/awop-10-10-staging-https-config.test.ts:68 — A — “staging deploy health-check auth bypass is limited to its loopback paths”: checks the exact loopback IP/path matcher and textual loopback handler proxy targets. It protects the loopback-only deploy health-check exception identified in the ticket:33; regex matching does not prove other bypasses cannot exist or that the effective behavior is safe.
- 報告（未検証）: tests/unit/awop-10-10-staging-https-config.test.ts:79 — A — “staging access-control values remain runtime-only”: checks three runtime placeholders and rejects two universal CIDR literals. The first three assertions overlap partially with :54, but :83 detects a distinct permissive-allowlist regression; the complete case therefore is not B. It cannot establish that arbitrary hard-coded credentials or other broad IP ranges are absent.
- 報告（未検証）: CI execution entry: .github/workflows/ci.yml:3-5,17-39 runs npm run check for pull_request and workflow_dispatch. package.json:51-53 builds tests and invokes test:run:regular; tsconfig.control-plane-tests.json:69 includes this filename. scripts/quality/run-compiled-tests.ts:44-55,71-85,98-125 discovers and invokes compiled .test.js files. scripts/quality/database-gate-test-paths.ts:11-13,126-153 limits exclusion matching to integration paths, so this unit file is not excluded as a database gate. No observed file-level or case-level skip condition. CI reachability is static inference contingent on earlier build/check success, not evidence of actual execution.
- 報告（未検証）: No test or external connection was run. No later changes were observed in the supplied status snapshot, but no independent full-HEAD or current working-tree verification was possible with the available read-only tools.

## Follow-up

- なし
