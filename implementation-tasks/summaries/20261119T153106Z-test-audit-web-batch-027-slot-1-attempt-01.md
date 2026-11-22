# test-audit-web-batch-027 実行Summary

- Task: test-audit-web-batch-027
- Worker: slot-1
- Attempt: 6eb20eca-6a69-4e5b-ae46-60a8e2007875
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T15:31:06.349Z

## 実行結果

Static, independent classification: 31 test declarations expand to 36 runtime cases: A=31, U=5; B=C=D=E=F=0. A denotes important behavior observed at this UI boundary, not proof that no other test anywhere can detect the same fault. U means available evidence does not establish enough value or an exact alternative to select another category. No tests were run. Execution status and behavioral value are separate and can overlap: a valuable A case could still be unexecuted, and a D case could otherwise describe valuable behavior.

## 変更Path

- なし

## 検証

- Static inspection: package.json, .github/workflows/ci.yml, tsconfig.test.json, tsconfig.test-render.json, target test, loader, wrapper, and related test declarations: Completed; no tests executed, as required.

## Findings

- 報告（未検証）: CI execution: package.json:16-17 compiles tests and runs top-level dist-test/tests/*.test.js; tests/request-contract-approval-scope.test.ts:1-6 registers the loader and imports the target. .github/workflows/ci.yml:59-71 subsequently collects nested compiled tests and runs them with the loader, so the target is selected a second time if earlier checks succeed. This is static selection evidence, not proof of successful execution on a runner. Duplicate execution of the same test is not an independent B alternative. The component uses a React hook shim and injected API (tests/project-dashboard/render-loader.ts:107-115; target:70-85,98-119), not a real browser or server boundary.
- 報告（未検証）: Baseline: supplied starting snapshot identifies commit 5583733; the full supplied baseline was not independently verified, and no later-change evidence was observed. No test execution, network access, or repository edits.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:171 A — refresh changes conversation and approval status, exposes the review dialog and contract, retains a draft, and stops polling on unmount; also checks user-visible copy and controls.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:228 A — in-flight read prevents overlapping refresh; subsequent 403 removes private content, displays access guidance and stops polling.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:265 A, deniedRead=request — request refresh 403 clears private data while conversation refresh is pending; late conversation cannot restore it and polling stops.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:265 A, deniedRead=conversation — conversation refresh 403 clears private data while request refresh is pending; late request cannot restore it and polling stops. The loop parameters are exactly request and conversation.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:310 A — unavailable request retries despite a pending conversation read; a late conversation 403 clears data, rejects late retry data and stops polling.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:365 A — selected-question state change with revoked access does not restart polling; explicit reload restores content when access returns.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:406 A — access denied during pre-send conversation read clears private content and draft, prevents sending and stops polling.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:437 A — after 404 and explicit reload, a late old conversation cannot replace the current message.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:483 A — post-send 404 hides private content, shows unavailable task and records one POST rather than another send.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:511 A — 403 after retrying an unsent saved message clears private state; one retry, no new message POST.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:541 A — approved request initially has no plan; polling displays the later plan.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:573 A — answering attaches the displayed saved-question ID; a subsequent message omits it and shows success. tests/request-contract-approval.test.ts:190 and :618 cover related selection and API behavior, but were not established as matching this complete sequential UI boundary and fault.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:598 A — requester's own initial input is not presented as a supervisor question; subsequent submission has no question ID and succeeds.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:625 A — switching requests removes previous private conversation, unsent draft and success state, then renders the new request.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:651 U — checks loading status, heading, navigation, label, disabled control, visual regions and absent copy. Those assertions detect UI changes, but evidence is insufficient to distinguish essential flow coverage from low-value presentation detail or establish an exact alternative.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:678 U — approved request with ready plan displays task link, plan-review entry and heading, suppresses obsolete runner-waiting and internal labels. The review API is stubbed but not invoked; whether this combined presentation is essential or redundant is unresolved.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:745 A — an uncreated C16 plan with omitted control state retains runner-offline waiting instead of generic waiting.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:780 A — C16 plan 404 displays missing-plan guidance rather than falsely claiming runner-offline waiting.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:814 A — current plan permission false overrides an older optimistic true prop and hides review action; this is UI behavior, not server authorization.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:838 A — request polling with omitted plan permission preserves review action during a pending dedicated plan read; explicit null plan clears task display and later false permission removes action.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:884 U — approval-wait request with an existing plan shows reapproval, suppressing initial approval notice and dialog; importance and any exact overlapping coverage require further evaluation.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:921 A — non-requester sees access guidance without private request content, including after refresh fails; client visibility is not a substitute for authorization.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:954 A — late answer completion for an old request cannot replace the new request's question, draft or success state.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:987 A — reply pending indicator changes on refresh, stop, failure and recovery, while retaining conversation on failure and clearing indicator on request switch.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:1018 A — unsent saved message offers retry, retries its existing ID without appending, and transitions to pending.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:1039 A — lost retry acknowledgement followed by polling recovers confirmed pending state without uncertainty message.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:1056 A — accepted message followed by failed conversation read retains usable page, reports error, clears draft and does not repost.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:1081 A, status=IDLE, legacyPending=true — explicit state suppresses pending, uncertain and retry indicators.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:1081 A, status=COMPLETED, legacyPending=true — explicit completed state suppresses pending, uncertain and retry indicators.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:1081 A, status=PENDING, legacyPending=false — explicit pending state displays pending, not uncertain or retry.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:1081 A, status=UNSENT, legacyPending=true — explicit unsent state displays retry, not pending or uncertain.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:1081 A, status=UNCONFIRMED, legacyPending=true — explicit unconfirmed state displays uncertainty, not pending or retry. Loop parameters are the five status/legacyPending pairs listed above; each checks all three UI outcomes.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:1103 A — dedicated plan read omitting controlState preserves existing runner-offline state, whereas explicit null clears it and displays generic plan preparation.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:1134 A — AI message is rendered as Markdown while requester input remains literal text.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:1151 U — asserts conversation messages precede saved questions and answer form; all four positions must exist. Importance of exact presentation order versus another stable boundary remains unestablished.
- 報告（未検証）: tests/request-contract-approval/scope.integration.test.ts:1172 U — asserts chronology across question and later answers/replies; the first marker's absence could still satisfy its first index comparison because indexOf returns -1. Other comparisons provide meaningful detection, so D is not supported; exact uniqueness and importance remain uncertain.

## Follow-up

- なし
