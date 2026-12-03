# AWOP-10-35-C17: Register verified Cancel DB regressions

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日
- 対応要件：AWOP-10-35 originalplan1-C/3-B/5, requirements/07-conflict-and-gates.md 12.5 and10-deployment-and-quality.md18.2
- 対応AC：該当なし（利用者依頼）
- 依存：Current fixed runtime/schema/client and C11 cleanup. Shared compiler/CI edits execute after C14/C15, no C0formalacceptance dependency

## 目的

Give already verified Cancel concurrency/Audit-rollback DB cases an explicit PR and scheduled execution owner. Current C2 integration file is absent from compiler roots and checked-in invocations; fixing it without registration would leave future CI unable to detect regressions. No new test or product policy is added.

## Write Scope

- `control-plane:tsconfig.control-plane-tests.json`
- `control-plane:.github/workflows/ci.yml`
- `control-plane:.github/actions/run-product-database-gates/action.yml`

## 対象

- [ ] Connect the existing C2 integration suite to current compilation/Critical/product ownership.
- [ ] Preserve existing guards and ordinary exclusion behavior.

## 対象外

Test bodies, product/schema/Protocol/dependencies, collector/npm redesign, newselector, newjobs, broadconfiguration changes.

## 受け入れ条件

- [x] Add the existing Cancel C2 integration file as an explicit compiler root and PR Critical source path. Add its compiled path to the existing scheduled/manual product Cancel C0/C1 shared-gate group. Preserve all previous roots, options, paths, job conditions, names, C0 build repair, concurrency/reset settings and nonempty/no-skip/exit guards. No new job or compiler program.
- [x] Keep the verified C2 test body, C11 scoped cleanup, C7 production code and all other runtime/schema/Protocol/dependency/collector sources unchanged. Existing scheduled registration must automatically exclude the newly emitted DB test from ordinary execution through the unchanged fail-closed collector; prove clean emit/discovery/exclusion and no duplicate registration.
- [x] Pass relevant strict emit, static registration/guard preservation checks and diff check. Root verifies current input correspondence, includes C2 in the final complete Critical and affected product regression with zero mandatory skips, and obtains independent review. Existing six successful C0/C2 realDB cases support the unchanged test/runtime but do not replace the final integrated gate.

## 検証と分担

Worker reads full current configuration and relevant test/collector/action sources. Only add exact source/compiled registrations; use owned temporary output to establish strict emit and collector mapping. No newtests or repeated fullsuites/DB needed locally. Root already observed C0/C2 six passes with no failures/skips on current byte-identical C7 runtime and C11 cleanup. Root owns final complete Critical/product/check after all CP edits and independent review. Worker reports completed local implementation with Root checks pending, not formal acceptance. No install/network/commit/push or existing DB access.

## 2026-11-18の受け入れ

現行差分、受け入れ条件、検証結果と独立レビューを照合し、Coordinator が受け入れた。[Coordinatorの現行受け入れ記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)
