# runner-ci-cache-investigation-20261023 実行Summary

- Task: runner-ci-cache-investigation-20261023
- Worker: slot-1
- Attempt: becb0b2e-060a-4b05-a1bb-197c434d7134
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-10-23T01:26:44.693Z

## 実行結果

Completed repository tracing, npm documentation review, source fingerprint verification, and the exact two-workflow patch recommendation. Actual npm fixture evidence remains blocked because this environment prohibits all filesystem writes, including temporary files. Also found that installed Protocol metadata references a different commit from the project lockfile, limiting dependency provenance and Release-path conclusions. No files changed, external connections initiated, or production suites run.

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short; git diff --check: HEAD is 7ca261cbe1279c317f675046edb637a188f043cc. Existing user changes remain present. Whitespace check passed.
- node --version; npm --version: Node v24.22.1 and npm 11.19.1. Direct invocation of the installed binaries confirmed these versions after nodenv emitted temporary-file permission errors.
- Read-only SHA-256 inventory of git ls-files -z: 408 existing tracked files, sorted and hashed as relative path+NUL+contents+NUL, excluding .env/.env.* basenames. Digest 3e8eb9a650d4028383784752977a91925a6e982c2be8da10e579bee2251c7886 matches the coordinator's recorded source snapshot.
- Read-only comparison of current workflows with HEAD and proposed replacements: Current CI equals HEAD minus exactly the standalone Typecheck step. Both proposed replacements occur exactly once per workflow. Proposed workflow hashes were calculated in memory; no patch was applied.
- Read installed npm documentation and npm ci/pacote implementation: Confirmed documented clean installation, lock mismatch rejection, cache integrity verification and recovery, lifecycle execution, and Git dependency integrity limitations. These are static findings, not fixture execution results.
- Read node_modules/.package-lock.json and inspect Protocol declaration existence: Installed metadata resolves Protocol commit 862ba4e43fc13982b5973ab59c9d8d52c88f25bf, while package.json/package-lock.json pin 4d3c33f1676cbf0bb2d41d49f6e22bc3c9585c7f. Installed common/index.d.ts and runner-api/index.d.ts exist; the two top-level declaration paths checked by Release do not.
- Temporary TypeScript npm fixture: cold, warm offline, corruption, lock mismatch, stale output, lifecycle scripts: NOT RUN: read-only filesystem policy also covers temporary storage. No fixture source was written or typechecked, no npm installation occurred, and no loopback server was started. None of the six requested behavioral cases has actual execution evidence from this attempt.

## Findings

- 報告（未検証）: OBSERVED — Ownership and scope: spec:implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-35-C1-runner-ci.md assigns cache changes only to Runner's two workflow install sections. The parent AWOP-10-35-ci-optimization.md keeps hosted comparison and final acceptance separate. Requirements beyond the declared read scope were not accessed.
- 報告（未検証）: OBSERVED — Regular preparation: runner:.github/workflows/ci.yml:25-71 selects .nvmrc, writes a read-only deploy key and pinned GitHub known-host entry with mode 600, uses runner.temp/npm-cache, removes cache and node_modules, verifies ignore-scripts=false, and runs npm ci --ignore-scripts=false --foreground-scripts. It checks Protocol dist/common/index.d.ts and dist/runner-api/index.d.ts. StrictHostKeyChecking=yes and IdentitiesOnly=yes remain configured; the next step removes both credential files with if: always(). This is workflow cleanup evidence, not a guarantee against abrupt host termination.
- 報告（未検証）: OBSERVED — Release preparation and gates: runner:.github/workflows/runner-release.yml:31-84 has the same dependency preparation but checks dist/contracts.d.ts and dist/operation-identity.d.ts. Subsequent ownership remains with the existing Release workflow: manual version input, runner-release environment, ARM64/macOS 26 check, package-version match, explicit typecheck and build, Node24.22.1 archive SHA-256 verification, unsigned bundle verification, signing/notarization, signed distribution/DMG verification, and existing seven-day handoff artifact upload. The cache proposal changes none of these gates.
- 報告（未検証）: PROPOSAL — Exact minimal patch against the inspected working tree; do not apply against HEAD by replacing whole files, because that could discard existing changes:
  --- a/.github/workflows/ci.yml
  +++ b/.github/workflows/ci.yml
  @@ -52 +52 @@
  -          npm_config_cache: ${{ runner.temp }}/npm-cache
  +          npm_config_cache: ${{ runner.tool_cache }}/awop-runner-npm
  @@ -61 +61 @@
  -          rm -rf "$npm_config_cache" node_modules
  +          rm -rf node_modules
  --- a/.github/workflows/runner-release.yml
  +++ b/.github/workflows/runner-release.yml
  @@ -65 +65 @@
  -          npm_config_cache: ${{ runner.temp }}/npm-cache
  +          npm_config_cache: ${{ runner.tool_cache }}/awop-runner-npm
  @@ -74 +74 @@
  -          rm -rf "$npm_config_cache" node_modules
  +          rm -rf node_modules

  Keep npm ci arguments, script settings, declaration checks, SSH handling, and step order byte-for-byte. Do not add offline mode or change audit/fund behavior in production workflows. Preserve the prior regular-CI Typecheck deletion and all Node/product changes.
- 報告（未検証）: OBSERVED/PROPOSAL — CP convention: control-plane:.github/actions/setup-node-dependencies/action.yml already uses runner.tool_cache/awop-control-plane-npm, retains cache, explicitly removes node_modules, keeps scripts enabled, and always removes SSH credentials. The Runner proposal follows that storage convention using its own namespace. CP additionally disables audit/fund and checks three declarations; copying those differences is unnecessary for the minimal Runner patch. No Actions Cache or new artifact storage is introduced. The same expression means the same location on a given host, not guaranteed sharing across different runners. Persistence, write permissions, disk maintenance, and trusted access remain host responsibilities.
- 報告（未検証）: DOCUMENTED — Primary sources are the existing npm 11.19.1 installation: npm:docs/content/commands/npm-ci.md:19-31, npm-cache.md:53-74, using-npm/scripts.md:49 and :112-123, and using-npm/config.md:1323. npm ci requires a synchronized lockfile, does not update manifests/locks, and removes existing node_modules before installation; the explicit workflow removal remains. Cache data is integrity-checked on insertion/extraction; corruption can cause rejection or refetch, so an online installation need not fail on corruption. npm --offline prevents fetching and is appropriate only for the isolated warm/negative fixture. Cache retention does not retain a reusable installed dependency tree.
- 報告（未検証）: DOCUMENTED/UNRESOLVED — Scripts and private Protocol: npm:lib/commands/ci.js:112-132 runs root lifecycle events when ignore-scripts is false. Installed Protocol package.json declares prepare='npm run build'; Git preparation belongs to npm/pacote and Protocol's own scripts, not a new Runner build step. npm:node_modules/pacote/lib/git.js:40-43 explicitly discards supplied Git integrity, and the project lockfile has no Protocol SRI. Therefore registry/tarball corruption evidence cannot establish identical lock-SRI protection for private Git dependencies or prove Protocol prepare execution on every warm install. npm 11.19.1 also has allowScripts policy; keeping ignore-scripts=false preserves existing configuration but alone does not prove every dependency script ran. Do not bypass that policy to obtain a favorable result.
- 報告（未検証）: OBSERVED — Content versions: Runner 0.1.31, .nvmrc 24.22.1, packageManager npm@11.9.0, actual installed npm 11.19.1, lockfileVersion 3, TypeScript 6.0.3, @types/node 24.13.3, undici-types 7.18.2, declared Protocol 4d3c33f1676cbf0bb2d41d49f6e22bc3c9585c7f. Current workflow SHA-256: ci.yml=56a4e14fc67f05193cb3192b02dd5916f03953f61a2e60ae8f53a2922ac0b313; runner-release.yml=047a9235fdb547a80dff8d14fa397f57757b3d0b664f65dcfc12e97d7be4a40e. After only the recommended substitutions: ci.yml=4b20a9d3968e6a2cce6cfd45c9651d96a1402ab6a6c4b5ad8d846ceea5df08de; runner-release.yml=192c8c61f237cb494d8ec099d09e4af8e71ae03a053063c48b24eb9be858a8f2.
- 報告（未検証）: OBSERVED/UNRESOLVED — Source provenance matches, dependency provenance does not yet: the 408-file digest matches spec:implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-35-C1/20261022T160000Z-coordinator-node24-final-validation.md and its subsequent read-only verification. However, installed node_modules metadata references Protocol 862ba4e43fc13982b5973ab59c9d8d52c88f25bf rather than the declared pin. The source digest excludes node_modules. Reusing recorded Unit/C2/Integration/Native/unsigned-DMG results requires Host evidence linking that run to its actual dependency tree, Protocol commit, Node/npm versions, lockfile and build inputs. Source equality alone does not establish that dependency identity. Existing regression results cannot establish the new cache boundary.
- 報告（未検証）: OBSERVED/UNRESOLVED — Release declaration checks warrant separate verification: runner:.github/workflows/runner-release.yml:77-78 checks two top-level files absent from the currently installed Protocol; its package exports point to dist/common/contracts.d.ts and dist/common/operation-identity.d.ts, which exist. Because installed dependency metadata differs from the declared pin, this is insufficient to conclude that the pinned clean Release installation fails. Preserve these checks in the minimal cache patch and investigate against verified pinned package evidence before claiming Release readiness.
- 報告（未検証）: BLOCKED — All requested behavioral evidence remains missing: cold-cache population, warm offline reinstall with server stopped, corrupted-cache rejection, lock mismatch rejection, stale node_modules replacement, and enabled lifecycle execution. Temporary writes are prohibited by the execution environment; launchers independently emitted temporary-file permission failures. No workaround, user-cache modification, global configuration change, registry/private-Protocol installation, or server launch was attempted. Hosted workflow execution, private Git preparation/cache behavior, signed Release, and performance improvements remain unverified. No compiler timings or production suites were run.

## Follow-up

- Host: run the authorized fixture in an environment permitting owned temporary files. Use existing Node24.22.1/npm, typecheck the TypeScript fixture tool, isolate npm cache/config/logs, generate the tarball locally, bind only loopback, and stop the server in finally cleanup. Keep raw logs in temporary/runtime storage.
- Fixture acceptance: cold npm ci must populate an initially empty owned cache; stop the loopback server, seed stale node_modules, then require warm npm ci --offline --no-audit --no-fund to succeed, replace stale contents, and execute lifecycle markers. Independently corrupt owned cache bytes and introduce a lock mismatch; require nonzero refusal and no accepted corrupted package. Record manifest/lock hashes before and after. Do not convert fixture timings into project speedup claims.
- Host: reconcile installed Protocol metadata with the declared pin and establish dependency provenance for reused regression results. Verify Release declaration paths using verified pinned evidence; do not silently change them in the cache-only patch.
- After fixture evidence exists, implement and independently review only the four recommended line replacements, confirm the workflow fingerprints and diff check, and retain hosted/private-Protocol/signed-Release limitations. This report does not accept C1 implementation.
