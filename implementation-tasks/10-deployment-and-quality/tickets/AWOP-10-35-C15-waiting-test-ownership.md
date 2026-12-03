# AWOP-10-35-C15: WAITING occupancy and stop-proof DB ownership

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：AWOP-10-35 phase1-C and current requirements/06-task-assignment.md,07-conflict-and-gates.md,10-deployment-and-quality.md
- 対応AC：該当なし（利用者依頼）
- 依存：Current installedNode/deps/fixedSchema/localPG16; sharedCPconfig/compiler edits serialized by Coordinator, no C0formalacceptance dependency

## 目的

WAITING occupancy and stop-proof DB ownership. Preserve actual production safety conditions and meaningful executed checks. Split by authoritative safety owner rather than mechanically by file.

## Write Scope

- `control-plane:tests/integration/awop-06-06-waiting-lease-release.test.ts`
- `control-plane:tests/integration/awop-06-09-r4-safety-product-paths.test.ts`
- `control-plane:tsconfig.control-plane-tests.json`
- `control-plane:.github/workflows/ci.yml`
- `control-plane:.github/actions/run-workflow-database-gates/action.yml`

## 対象

- [ ] Implement the precise current authoritative coverage and execution ownership below.
- [ ] Validate replacements before retiring legacy cases; preserve all selected safety assertions.

## 対象外

Runtime/schema/Protocol/auth/safety policy changes, unrelated testowners, dependencies/collector/npm redesign, changedfile selector, shared/existingDB reset.

## 受け入れ条件

- [x] Narrow previously unregistered WAITING suite to its3unique authoritative DB projection fences: incompleteWAITING cannot stopotherProjectqueue; resumableWAITING fencesonlysameAssignee; sameAssigneeacrossProject rejectsClaim with unchangedTask/Queue/zero5receiptrows. Preserve meaningful outcomes and remove obsolete unused fixture/import paths only.
- [x] Consolidate lease-only release/retainedTask Claim Reservation assertions into existing selected productionSafetyQueueR4 success case. Add production-boundary missing/invalid WAITING stop-proof refusal withoutResult/queue/leasewrites and validcurrentexpiredWAITINGstop acceptedbutonlyworker releases. Preserve Session/Generation/Execution/renewedLease fences and allpreviousR4assertions. Retire oldunregistered nonproductionfallback/obsolete missing-proofaccept/blanketexpiredreject cases only after replacements pass, no runtime/policy change.
- [x] Register narrowed WAITING explicit compiler root, Critical source path and scheduledworkflow compiled owner via existing serializedsharedDBgate. Preserve alloldgates/names/conditions/C0build/cache/credentials/isolation/nonempty/no-skip/exit guards and failclosedcollector. No changedfile selector/product/schema/npm/dependency edits; unconditional broadCritical default retained.
- [x] Pass relevant strict emit/cleanroot-discovery-exclusion, lint/diff and dedicated migratedPG16 WAITING/R4 tests0fail/skip through sharedgate; exact percase replacement/obsoletepolicy mapping and independentreview required. KeepforeignNode/C7/C8/C11/C12/C13/C14CI edits. Root finalfullcheck/Critical/scheduled separate.

## Current source basis

Actual typedProgram proof oldWAITING rootfalse/reachablefalse/noregistrations; R4roottrue/Critical. Direct980/1008/1036 confirms3uniquequeue/ClaimcrossProjectAssigneefences. R4 747alreadyauthenticatedSAFE_STOP->LeaseHELD->Safetyworker->RELEASED,797renewalfence,582retainsClaimReservationonexpiry. Onlyunexecutedlegacycasesnarrowed;selectedR4assertionsstayandgainchecks. Safe-stopproductionruntime mustremain required; expiredstopacknarrowpolicy differsfromordinaryresultexpiry.

Use [completed investigation](../../summaries/2026-10/23/20261023T025102Z-control-plane-db-coverage-ownership-20261023-slot-1-attempt-01.md) as sourced evidence and verify current full files/callers. Existing selected safety tests receive extra meaningful assertions; no currently executed assertion is removed.

## 検証と分担

Use current strict compiler configuration, targeted public integration tests and changedpath lint/diff. DB files serialized, internal raceclients remain concurrent. Use newly owned labelled loopback PostgreSQL16 localimage --pull=never/currentmigrations/awop_test, whitelistenv/no.env. Reset/remove only ownedDB afterlabelcheck, neverawop-local-postgres orotherexistingDB. NoPrismagen/install/download/network required; installedclient borrowedread-only forunchangedschema. Typedtemporarytools typechecked. If Docker socket sandboxpermission fails, request tool require_escalated if available rather than bypassing; otherwise report exactpendingDBtoCoordinator. Root owns finalDBexecution whereWorker cannot, independentreview and finalfullcheck/completeCritical/affectedscheduled. Report actuallocalcompletion withpendingRootchecks explicit; neverclaimDBsuccessorretirelegacy beforeproof. No repeatedgreenchecks atsameSnapshot.

## Coordinator実DB結果とfixture修正

Root isolated validation now executed all15 R4 cases successfully with0fail/skip. The three intended WAITING projection cases completed their public assertions but failed in deleteSecondaryFixture because project_automation_settings still references the fixture Project. Both deleteSecondaryFixture and deleteFixture omit this same trigger-created child before Project deletion. Correct only their fixture.projectId-scoped automation-settings cleanup inside each existing transaction, preserving all safety assertions and other ordering. Root will then run the three retained cases again. Do not repeat unchanged successful15R4 cases or change production policy. Legacy retirement/registration remains pending until corrected replacement success. Mutable Prisma/reset generation are now owned; installed client before/after SHA matches.

### Retained projection expectation

After the two cleanup repairs, the retained WAITING tests now produce2pass/1fail, no skips. The remaining resumable-WAITING case assumes the first global Queue slot is the other Project TASK. Root diagnostic in an owned copy observed WAITING_RESUME at that callback; the callback assertion is masked by QueueRepository as invariant violation. Current production queue-repository-operations:394-475 gives WAITING local priority inside each Project, then uses FairProjectScheduler across Projects; successful dispatch commits its cursor. Requirements9.4 require Project fairness and fence only the same Assignee, not a fixed first Project. Correct the stale test expectation using the same public Queue repository across the two active Project turns: observe the existing WAITING_RESUME and the other Assignee TASK, reject selection of the blocked same-Assignee task, and preserve relevant Task/Queue state assertions. Do not change scheduler/product behavior, bypass the production selection with an injected private seam, or remove the second projection case. Root then validates the corrected three cases; successful15R4 cases remain reusable.

### Validated replacement proposal

Root tested a strict-typechecked owned proposal for the corrected three-case WAITING owner:3tests3pass0fail/skip/cancel/todo, all five receipt tables and Automation Settings empty after cleanup. The proposal reuses one public Queue repository for two sequential fair turns; it observes exactly the base WAITING_RESUME and the other Assignee TASK across the two Projects, while the blocked same-Assignee Task remains READY/version0 and its Queue entry QUEUED/version0. No first-Project order is imposed. Existing fixture/runtime unchanged. Proposal target SHA94597316ab3c12513ef451adfc5435b406482ed4df8d4ae9564447b6864fdf1b; base registered WAITING SHA27b5e1cd5b1641e01db5ac14d1fdddc7e90c9c8aec9479045934ad0325dc4f21. All15 R4 cases already passed with current b8fa2fea source. Implement this equivalent public observation, finish the original legacy narrowing and unused-support/private-counter removal, and add the three original compiler/Critical/workflow registrations. Replacement validation prerequisite is fulfilled by this owned proposal. Root will verify actual final registered source in the integrated gates; do not repeat unchanged R4 tests.

## 最終SourceでのCoordinator確認

最終WAITING SHA `b8d2b6839456ebb2986689562aa91ccdef4c4284226e7886842eea4bf05a47ec` の既存3ケースは、PR Critical全22ファイル104件と定期workflowの3件の両方で成功した。fail／skip／cancel／todoは0。R4の15ケースも同じ最終Criticalで成功した。所有する現行PG16と共有TAP guard、専有Prisma生成先を用い、所有ラベル確認後のDB後片付けも成功した。

最終sourceレビュー（attempt3246d20a）は完了し、新しい指摘はなかった。先行レビューのfinding-1（REQUIRED_FIX）は、同じpublic Queueで2回の公平な選択を観察し、特定Projectのfirst-slotを要求しない実装で解消したと明記した。Rootも現在のSourceと実行結果を照合して修正済みと判断する。これは製品Schedulerの変更ではない。

Worker最終Report6532b278のpartial理由だったRoot検証待ちは解消した。残るReport引継ぎでは、このRoot結果を出典付きで確認し、現在のSourceとの一致と既存のstrict／Lint記録を確認すればよい。新しいSource編集や成功済みテストの再実行は不要。未実行の作業を自分の実行として書かず、Root結果を明確に帰属させる。

## 2026-11-18の受け入れ

現行差分、受け入れ条件、検証結果と独立レビューを照合し、Coordinator が受け入れた。[Coordinatorの現行受け入れ記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)
