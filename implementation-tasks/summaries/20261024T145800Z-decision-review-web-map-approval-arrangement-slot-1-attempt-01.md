# decision-review-web-map-approval-arrangement 実行Summary

- Task: decision-review-web-map-approval-arrangement
- Worker: slot-1
- Attempt: f63c3833-ffed-4818-b0c2-01a3e17eb18d
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-10-24T14:58:00.446Z

## 実行結果

Read-only review completed. The revised compatible B05 contract follows C9: preserve the public optional-field Submission and adapter validation; carry an action-specific prepared payload through successful validation; derive panel availability once while preserving OPEN form visibility, editable textareas, captured drafts and stale refusal. The five original candidates require selective FIX/KEEP treatment. No files changed, implementation executed, compilation claimed, or implementation acceptance given.

## 変更Path

- なし

## 検証

- shasum -a 256 src/app/project-dashboard/project-dashboard-logic.ts src/app/project-dashboard/project-dashboard.tsx tests/project-dashboard/logic.test.ts tests/project-dashboard/render.integration.test.tsx: Read-only hashes checked twice; all four match the task contract.
- Read scoped source/test excerpts, C9, the revised compatible task contract, requirements and applicable guidance using cat, nl, sed and rg.: Completed static inspection. No additional AGENTS.md, AGENTS.override.md or CLAUDE.md found in the checked applicable subdirectory ancestry. Applied Web UI and the six specified central quality skills.
- Tests, typecheck, lint, build, Git, browser and external services: Not executed, as required by the Specialist contract. Existing test assertions are source evidence, not passing-test evidence.

## Findings

- 報告（未検証）: OBSERVED — Version identity. src/app/project-dashboard/project-dashboard-logic.ts = 09fd463e0d909df9a511e69e8eb47a53233f000ad9b9a0e752ed22ab13280f5e; src/app/project-dashboard/project-dashboard.tsx = b6973c081813e2b37381261cc1d619068327dec2218c8a623e62d0496f57075e; tests/project-dashboard/logic.test.ts = c6b1d03969c06cc76afa1c7fc4837a6d66e799404dac1927e7248c239d79ea5d; tests/project-dashboard/render.integration.test.tsx = 42ec5056cbfc4dbdcf161cba5c87d8c57c5c4f169f98ad7fe0d04fe018a192ea. Original component candidate IDs belong to inventory version 736ebcc9, not the current component. Their provenance is supplied by the contract; no historical Git object was accessed.
- 報告（未検証）: OBSERVED / KEEP — Canonical compatibility. spec:implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-35-C9-dashboard-approval-draft.md:33–40,48 explicitly preserves the exported optional-field API, one converter, validator policy, adapter runtime validation and action-to-choice mapping. The revised decision-fix-web-map-approval-submission.compatible.task.json agrees; the superseded unsuffixed contract was not used. Keep project-dashboard-logic.ts:533–542 MapChangeApprovalSubmission and project-dashboard.tsx:1166–1168 MapChangeApprovalSubmit unchanged. requirements/07-conflict-and-gates.md:303 discusses selective RETURN information, but C9:29 explicitly excludes RETURN relaxation; retain the current all-four-fields rule. Requirements 09:50 and 02:113–117 leave final authorization and Project scope enforcement with the server.
- 報告（未検証）: OBSERVED / SELECTIVE FIX — All five original decisions and current owners: (1) logic703 remains project-dashboard-logic.ts:703–715, validateMapChangeApprovalSubmission: FIX arrangement/narrowing, KEEP optional-input presence and content validation. (2) component1184 maps to project-dashboard.tsx:1270–1274, MapChangeApprovalPanel canEdit: FIX scattered operation derivation, KEEP its precise lifecycle/approver/Gate conditions. (3) component1213 maps to :1299, submitApproval entry guard: FIX to a READY decision check, KEEP silent refusal before reads and all subsequent ordering. (4) component1347 maps to :1433, submit button: FIX to consume that same decision, including form :1401 and fieldset :1403. (5) component1981 maps to the undefined-field chain :2067–2070 within defaultMapChangeApprovalSubmit :2064: KEEP. That guard protects the public raw optional-field boundary and narrows RETURN transport fields; it is not redundant internal validation.
- 報告（未検証）: PROPOSED — Prepared result and the existing converter, without another converter or placeholders. Keep MapChangeApprovalDraft :544–551 unchanged. A minimal converter parameter extension accepts validated non-RETURN common data while explicitly retaining every existing full-draft input:
  ```ts
  type PreparedMapChangeApprovalSubmission =
    | Readonly<Pick<MapChangeApprovalSubmission,
        "humanGateId" | "expectedVersion" | "comment"> & {
        action: Exclude<MapChangeApprovalAction, "RETURN">;
      }>
    | Readonly<Required<MapChangeApprovalSubmission> & {
        action: "RETURN";
      }>;

  export function mapChangeApprovalSubmission(
    draft: MapChangeApprovalDraft | Readonly<{
      action: Exclude<MapChangeApprovalAction, "RETURN">;
      comment: string;
    }>,
    humanGateId: string,
    expectedVersion: number,
  ): PreparedMapChangeApprovalSubmission {
    const common = {
      humanGateId, expectedVersion, comment: draft.comment.trim(),
    };
    if (draft.action !== "RETURN") {
      return { ...common, action: draft.action };
    }
    return {
      ...common, action: "RETURN",
      missingInformation: draft.missingInformation.trim(),
      requiredWork: draft.requiredWork.trim(),
      requiredEvidence: draft.requiredEvidence,
      resubmissionCondition: draft.resubmissionCondition.trim(),
    };
  }
  ```
  The RETURN branch excludes the minimal non-RETURN input member, so its fields are required without casts. The output is assignable to the unchanged public Submission. Prepared means action-specific shape, not an independently validated or branded string type.
- 報告（未検証）: PROPOSED — Successful validation carries the converter output. At project-dashboard-logic.ts:583 replace only the success member with Readonly<{ allowed: true; submission: PreparedMapChangeApprovalSubmission }>; retain the existing failure member. Keep validator inputs :662–670 optional. After the existing common guards through COMMENT_REQUIRED, replace :703–716 with:
  ```ts
  let draft: Parameters<typeof mapChangeApprovalSubmission>[0];
  if (input.action === "RETURN") {
    const {
      missingInformation, requiredWork,
      requiredEvidence, resubmissionCondition,
    } = input;
    if (
      missingInformation === undefined ||
      missingInformation.trim().length === 0 ||
      requiredWork === undefined ||
      requiredWork.trim().length === 0 ||
      requiredEvidence === undefined ||
      requiredEvidence.length === 0 ||
      requiredEvidence.every((entry) => entry.trim().length === 0) ||
      resubmissionCondition === undefined ||
      resubmissionCondition.trim().length === 0
    ) {
      return { allowed: false, reason: "RETURN_REQUIREMENTS_REQUIRED" };
    }
    draft = {
      action: input.action, comment: input.comment,
      missingInformation, requiredWork,
      requiredEvidence, resubmissionCondition,
    };
  } else {
    draft = { action: input.action, comment: input.comment };
  }
  return {
    allowed: true,
    submission: mapChangeApprovalSubmission(
      draft, input.latest.humanGateId, input.latest.gateVersion,
    ),
  };
  ```
  Local bindings retain TypeScript narrowing after rejection. Existing earlier guards establish latest and Gate metadata. There is one converter call after policy success, no empty RETURN fields invented for APPROVE/REJECT, and no new validation layer.
- 報告（未検証）: KEEP — Validation and normalization semantics. project-dashboard-logic.ts:638–716 currently prioritizes missing approval; change-set identity/base Map; five matching fields; Gate/version/status/awaiting-current-user changes; mismatch/OPEN/requiresApproval; Evidence; Gate ID; Gate version; current approver; available action; comment; RETURN fields. Preserve that order and current reasons, including the existing unused CHANGE_SET_REQUIRED union member. Do not add Gate nonempty/positive-version rules or Evidence identity equality. Raw requiredEvidence accepts an array containing blanks if at least one entry is nonblank; preserve its entries and reference in conversion. The panel parser, project-dashboard.tsx:1214–1218, separately splits comma/newline input, trims and removes empty entries while retaining order and duplicates. APPROVE/REJECT ignore RETURN fields. All comment and RETURN-text trimming remains exactly as in the existing converter.
- 報告（未検証）: PROPOSED — One render-derived panel operation, local to MapChangeApprovalPanel. Keep hooks and the null/all-MATCHED early return :1251–1268. Keep the immutable render draft :1275–1282 and evaluate local validation with expected=latest=approval. Replace canEdit/localSubmitAllowed consumer logic with:
  ```ts
  type MapApprovalOperation =
    | Readonly<{ kind: "CLOSED" | "READ_ONLY" | "EDITING" | "SENDING" }>
    | Readonly<{ kind: "READY"; submit: MapChangeApprovalSubmit }>;

  const localValidation = validateMapChangeApprovalSubmission({
    expected: approval, latest: approval, ...draft,
  });
  const operation: MapApprovalOperation = (() => {
    if (approval.status !== "OPEN") return { kind: "CLOSED" };
    if (isSending) return { kind: "SENDING" };
    if (
      !approval.requiresApproval ||
      !approval.awaitingCurrentUser ||
      approval.humanGateId === null ||
      approval.gateVersion === null ||
      onSubmit === undefined
    ) return { kind: "READ_ONLY" };
    if (!localValidation.allowed) return { kind: "EDITING" };
    return { kind: "READY", submit: onSubmit };
  })();
  ```
  Use kind!==CLOSED for form visibility; READ_ONLY or SENDING for fieldset.disabled; kind!==READY for submit.disabled; kind===SENDING for the existing busy label. Keep the existing warnings and normal selected-action label. This is derived data, not new React state/effect or a new module/framework. Separate fieldset eligibility is necessary: validator error priority can report missing Evidence before missing Gate metadata.
- 報告（未検証）: PROPOSED / OLD→NEW MATRIX — project-dashboard.tsx:1268–1287,1400–1437: null/all-MATCHED stays hidden. For visible approvals, non-OPEN → CLOSED: no form. OPEN, idle, missing requiresApproval/current approver/Gate ID/Gate version/callback → READ_ONLY: form remains, action fieldset and submit disabled, textareas editable. OPEN, idle, those prerequisites present but missing Evidence/action/comment/RETURN requirements → EDITING: form and action fieldset enabled, submit disabled, textareas editable. All checks valid → READY: fieldset and submit enabled. OPEN and sending → SENDING: fieldset and submit disabled, textareas editable and busy label shown even if callback, approver, Gate or draft props subsequently change. CLOSED precedes SENDING because existing non-OPEN renders have no form. Missing Evidence together with missing Gate remains READ_ONLY despite EVIDENCE_REQUIRED winning validator priority. RETURN-specific textareas remain conditional on selectedAction, outside the disabled fieldset.
- 報告（未検証）: PROPOSED — submitApproval :1297–1329 consumes READY and successful latest validation:
  ```ts
  event.preventDefault();
  if (operation.kind !== "READY") return;
  const submit = operation.submit;
  const expected = approval;
  const capturedDraft = draft;
  setIsSending(true);
  setFeedback(null);
  try {
    const latestTask = await api.getTask(projectId, task.taskId);
    const validation = validateMapChangeApprovalSubmission({
      expected, latest: latestTask.mapChangeApproval, ...capturedDraft,
    });
    if (!validation.allowed) {
      setFeedback({ kind: "error",
        message: mapChangeApprovalValidationErrorMessage(validation.reason) });
      onRefresh();
      return;
    }
    await submit(validation.submission);
    setFeedback({ kind: "success",
      message: "構成変更の承認を送信しました。構成の更新判断はサーバーの条件に従います。" });
    (onSubmitSuccess ?? onRefresh)();
  } catch (error: unknown) {
    setFeedback({ kind: "error",
      message: mapChangeApprovalSubmitErrorMessage(error) });
  } finally {
    setIsSending(false);
  }
  ```
  The const callback supplies narrowing across await. Capture the render draft and expected approval before await; never substitute latest for expected, rebuild from subsequent state, or submit the render-local validation payload. Remove :1317–1321 only after success carries its proven payload: its fallback is unreachable under the current validator. Preserve read→validate→at-most-one-write→success callback, refusal refresh, exception handling and finally order.
- 報告（未検証）: KEEP / CONSUMERS — Within the declared sources, converter :554 is currently called by panel :1322; move that call into successful validation. canSubmitMapChangeApproval :719–720 remains an exported boolean convenience for existing logic tests; adding success data does not change .allowed. Panel uses validateMapChangeApprovalSubmission directly for the operation and latest check, so remove its unused canSubmitMapChangeApproval and converter imports :64,73. Keep MapChangeApprovalDraft import and public Submission callback annotation. Error mapper :1170 uses Exclude<ReturnType<validator>, {allowed:true}> and continues selecting the unchanged failure union. TaskDetailContent :1914 onward, TaskDetailProps :2047 and default adapter :2064 continue accepting the broad callback. Preserve default RETURN presence guard, its exact error, action-to-choice mapping and bodies :2064–2098. The task supplies the broader caller census; this review independently searched only the declared source/test files.
- 報告（未検証）: KEEP — Feedback, modal, focus, keys and lifetime. Preserve project-dashboard.tsx:1264–1266 error-feedback focus, :1430–1432 Gate/approver warnings and alert/status markup; retain all error mappings :1170–1211. Keep TaskDecisionModal initial focus, Escape/Tab handling and trigger restoration :136–193; closeDecisionAndRefresh :1952–1955; modal composition and panel key taskId:changeSetId:gateVersion:status :2025–2040. Do not introduce cancellation, callback refs, changed loader identity, action resetting or post-await component-state reads. These would change C9-excluded lifetime behavior. Prior B04 read-state/summary work remains outside the proposed edits.
- 報告（未検証）: OBSERVED — Existing public regression evidence in tests/project-dashboard/render.integration.test.tsx:1387–1436 expands three choices through TaskDetail and the actual default HumanGates adapter. It asserts no write before the deferred read, order [read,write,success], expectedVersion 4 and trimmed comment. APPROVE/REJECT bodies omit RETURN fields. RETURN sends trimmed texts and Evidence [evidence-a,evidence-b,evidence-c,evidence-a]. At :1413–1418 the comment is edited during the pending read, yet the original captured comment is sent. :1439–1474 expands eight zero-write stale cases: missing approval, change set, base Map, matching, Gate, version, approver and status. :1477–1511 preserves all five RETURN inputs and selection across unavailable latest read and failed write, then asserts retry order [read,read,write,read,write], identical retry bodies and modal closure. Retain these assertions intact.
- 報告（未検証）: PROPOSED — Exactly four prospective writes: src/app/project-dashboard/project-dashboard-logic.ts: prepared result type, existing converter branch/parameter typing and validator success/tail only; src/app/project-dashboard/project-dashboard.tsx: local operation, handler consumption, form/fieldset/button projections and obsolete imports only; tests/project-dashboard/logic.test.ts: extend the existing Map block :402–461 with prepared payload, raw optional-input, whitespace/mixed Evidence and meaningful rejection-priority assertions; tests/project-dashboard/render.integration.test.tsx: add public panel operation-matrix coverage and pending-props/busy-label assertions using existing session helpers, retaining the 3-choice/8-stale/RETURN-retention tests. Missing callback and OPEN read-only conditions need direct MapChangeApprovalPanel rendering because TaskDetail supplies a default callback. Test invalid handler invocation produces zero reads/writes; test textarea editing during READ_ONLY/SENDING. No new source file, fixture module, dependency or harness rewrite is needed. The operation remains beside its only UI owner; conversion/policy stay in existing logic, avoiding thin wrappers and extra navigation.
- 報告（未検証）: UNRESOLVED EVIDENCE — No scoped product-policy question prevents this design. Strict compilation, actual execution, counts/skips and equivalence are still unverified. tsconfig.json checks production TS/TSX and excludes tests; tsconfig.test.json includes tests/**/*.ts, not render.integration.test.tsx. package.json test runs only dist-test/tests/*.test.js, so it alone cannot establish nested/render coverage. The exact integrated render compiler/loader invocation and owned manifests are outside the inspected files and must come from Root. render-react-shim.ts:15–19,32–40 uses positional hook slots; render.integration.test.tsx:1265–1269 manually expands components. These support handler/body assertions but do not prove actual browser focus, hydration or React key-driven remount behavior. No such proof or new lifetime acceptance is claimed.

## Follow-up

- Root: implement only the four prospective edits above, preserving the unchanged public Submission/callback and adapter guard. Independently review the final diff against C9, the five candidate dispositions, state matrix, validation priority and captured-draft sequence. Do not treat this static design review as implementation acceptance.
- Root: run installed strict production checking, canonical test compilation and explicit changed-TSX/render checking with the existing resolver/loader. Relevant commands include npm run typecheck -- --incremental false and installed tsc -p tsconfig.test.json using an owned output location. Run the nested logic, public render-session, unchanged project-dashboard API and decision-modal interaction tests through their established entrypoints; do not substitute the package root test glob for nested coverage.
- Root: run the same expanded test files against immutable original source and the final source, retaining exact source/build manifests, resolver targets, commands, counts and skips. New validation-success payload assertions cannot succeed against the original {allowed:true}-only result; record that expected interface difference explicitly while requiring unchanged public behavior assertions to agree. Do not weaken assertions or call a run 'original' if its loader resolves edited source.
- Root: perform touched-file ESLint and git diff --check under the implementation authorization. Keep owned temporary compilation evidence and its ledger. Coordinator retains the final whole-Web check/nested/build obligation; reuse valid B04 evidence rather than re-auditing unrelated Dashboard behavior. Record Node-harness limits separately from runtime and browser evidence.
