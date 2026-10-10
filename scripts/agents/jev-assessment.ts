import type { TicketDefinition, TicketStatus } from "./ticket.js";
import type { JevNetworkCode } from "./jev-http-client.js";

export const JEV_ASSESSMENT_KINDS = Object.freeze([
  "dispatch-readiness",
  "repository-ownership",
  "scope-clarity",
  "validation-level",
  "reasoning-effort",
  "ticket-decomposition",
  "acceptance-criteria-coverage",
  "change-risk",
  "worker-report-triage",
  "retry-reason",
  "review-requirement-violation",
  "review-fix-necessity",
] as const);

export type JevAssessmentKind = (typeof JEV_ASSESSMENT_KINDS)[number];

export type JevAssessmentState = Readonly<{
  ticket_id: string;
  title: string;
  status: TicketStatus;
  goal: string;
  acceptance_criteria: readonly string[];
  dependencies: readonly string[];
  dependency_status: Readonly<Record<string, TicketStatus | "MISSING">>;
  validation: readonly string[];
  constraints: readonly string[];
  write_scope: readonly string[];
}>;

export const JEV_EVIDENCE_KINDS = Object.freeze([
  "ticket-decomposition",
  "acceptance-criteria-coverage",
  "change-risk",
  "worker-report-triage",
  "retry-reason",
  "review-requirement-violation",
  "review-fix-necessity",
] as const);

export type JevEvidenceKind = (typeof JEV_EVIDENCE_KINDS)[number];

export type JevEvidenceState = Readonly<{
  ticket_id: string;
  subject_ref: string;
  snapshot: string;
  summary: string;
  candidate_decision: string;
  evidence: readonly Readonly<{
    source: string;
    finding: string;
  }>[];
}>;

// The caller provides only selected findings and provenance, never raw PR
// comments, diffs, logs, source code, environment values, or credentials.
export function isJevEvidenceKind(value: unknown): value is JevEvidenceKind {
  return typeof value === "string" && (JEV_EVIDENCE_KINDS as readonly string[]).includes(value);
}

export function validateJevEvidenceState(value: unknown): JevEvidenceState {
  const record = (x: unknown): x is Record<string, unknown> =>
    x !== null && typeof x === "object" && !Array.isArray(x);
  const short = (x: unknown, max: number): x is string =>
    typeof x === "string" && x.trim().length > 0 && x.length <= max;
  if (!record(value) || Object.keys(value).some((key) =>
    !["ticket_id", "subject_ref", "snapshot", "summary", "candidate_decision", "evidence"].includes(key))) {
    throw new Error("invalid Jev evidence state fields");
  }
  if (!short(value.ticket_id, 100) || !/^[A-Za-z0-9_-]+$/u.test(value.ticket_id) ||
      !short(value.subject_ref, 300) || !short(value.snapshot, 160) ||
      !short(value.summary, 2000) || !short(value.candidate_decision, 100) ||
      !Array.isArray(value.evidence) || value.evidence.length < 1 || value.evidence.length > 16 ||
      !value.evidence.every((item: unknown) =>
        record(item) && Object.keys(item).length === 2 &&
        short(item.source, 300) && short(item.finding, 1000))) {
    throw new Error("invalid Jev evidence state; use concise, sourced findings, not raw code/logs");
  }
  return value as unknown as JevEvidenceState;
}

export type JevAssessmentQuestion = Readonly<{
  type: "choice";
  instructions: string;
  criteria: Readonly<Record<string, string>>;
}>;

export type JevAssessmentHelperEndpoint = Readonly<{
  version: 1;
  pid: number;
  host: "127.0.0.1";
  port: number;
  token: string;
  started_at: string;
}>;

export type JevAssessmentRequest = Readonly<{
  version: 1;
  request_id: string;
  ticket_id: string;
  assessment: JevAssessmentKind;
  state: JevAssessmentState | JevEvidenceState;
}>;

export type JevAssessmentSuccess = Readonly<{
  status: "ok";
  requested_model: string;
  model: string;
  choice: string;
  confidence: number;
  probabilities: Readonly<Record<string, number>>;
  usage: Readonly<{
    input_tokens: number;
    output_tokens: number;
  }>;
  latency_ms: number;
  attempts?: number;
}>;

export type JevAssessmentFailure = Readonly<{
  status: "error";
  reason:
    | "timeout"
    | "connection-error"
    | "http-error"
    | "invalid-response"
    | "missing-api-key";
  latency_ms: number;
  attempts?: number;
  network_code?: JevNetworkCode;
  http_status?: number;
}>;

export type JevAssessmentResult = JevAssessmentSuccess | JevAssessmentFailure;

export type JevAssessmentResponse = Readonly<{
  version: 1;
  request_id: string;
  ticket_id: string;
  assessment: JevAssessmentKind;
  result: JevAssessmentResult;
  artifact: string;
}>;

export function isJevAssessmentKind(value: unknown): value is JevAssessmentKind {
  return (
    typeof value === "string" &&
    (JEV_ASSESSMENT_KINDS as readonly string[]).includes(value)
  );
}

export function buildJevAssessmentState(
  ticket: TicketDefinition,
  dependencyStatus: Readonly<Record<string, TicketStatus | "MISSING">>,
): JevAssessmentState {
  return Object.freeze({
    ticket_id: ticket.id,
    title: ticket.title,
    status: ticket.status,
    goal: ticket.goal,
    acceptance_criteria: Object.freeze([...ticket.acceptance_criteria]),
    dependencies: Object.freeze([...ticket.dependencies]),
    dependency_status: Object.freeze({ ...dependencyStatus }),
    validation: Object.freeze([...ticket.validation]),
    constraints: Object.freeze([...ticket.constraints]),
    write_scope: Object.freeze([...ticket.write_scope]),
  });
}

export function questionForAssessment(kind: JevAssessmentKind): JevAssessmentQuestion {
  switch (kind) {
    case "dispatch-readiness":
      return Object.freeze({
        type: "choice",
        instructions:
          "Judge whether this formal software-development Ticket is semantically ready to dispatch now. Use the declared dependency statuses, goal, acceptance criteria, constraints, validation, and write scope. Do not invent missing facts.",
        criteria: Object.freeze({
          READY:
            "The Ticket is sufficiently defined for implementation and its declared dependencies are satisfied; no semantic blocker is evident.",
          NEEDS_CLARIFICATION:
            "A material requirement, acceptance condition, or expected behavior is unclear enough that implementation should not start yet.",
          MISSING_DEPENDENCY:
            "A declared dependency is missing or not complete, so implementation should wait.",
          SCOPE_AMBIGUOUS:
            "The intended change boundary or write scope is materially ambiguous or incomplete.",
          EXTERNAL_BLOCKER:
            "A prerequisite outside the implementation Ticket is evidently required before work can proceed.",
        }),
      });
    case "repository-ownership":
      return Object.freeze({
        type: "choice",
        instructions:
          "Select the AWOP repository ownership that best matches this Ticket's semantic responsibility. Use the goal, acceptance criteria, constraints, and write scope. Choose MULTIPLE only when implementation genuinely spans more than one owner repository.",
        criteria: Object.freeze({
          SPEC:
            "The change belongs to the specification, development-agent tooling, formal Tickets, or repository-level development process.",
          CONTROL_PLANE:
            "The change belongs to the AWOP control-plane service, orchestration backend, persistence, API, or server-side control logic.",
          WEB:
            "The change belongs to the AWOP web application, browser UI, Next.js, or frontend behavior.",
          RUNNER:
            "The change belongs to the AWOP runner, worker execution runtime, host execution, or runner-side lifecycle.",
          PROTOCOL:
            "The change belongs to shared protocol contracts, schemas, wire formats, or cross-component protocol types.",
          MULTIPLE:
            "The implementation necessarily changes more than one of the owner repositories above.",
          UNCLEAR:
            "The provided Ticket state is insufficient to identify repository ownership reliably.",
        }),
      });
    case "scope-clarity":
      return Object.freeze({
        type: "choice",
        instructions:
          "Judge whether the Ticket's implementation scope is clear enough to execute safely. Consider goal, acceptance criteria, constraints, and write scope together.",
        criteria: Object.freeze({
          CLEAR:
            "The implementation boundary is coherent and sufficiently explicit for a Worker to act without guessing.",
          INCOMPLETE:
            "Required implementation areas or boundaries are missing from the declared scope.",
          AMBIGUOUS:
            "The scope permits materially different interpretations that could lead to unintended changes.",
          CONFLICTING:
            "The declared goal, acceptance criteria, constraints, or write scope conflict with one another.",
        }),
      });
    case "validation-level":
      return Object.freeze({
        type: "choice",
        instructions:
          "Select the minimum additional validation level needed for this Ticket beyond ordinary local checks. Prefer the least expensive level that still gives meaningful confidence.",
        criteria: Object.freeze({
          EXISTING_SUFFICIENT:
            "The Ticket's declared validation and ordinary local checks are sufficient; no additional validation layer is needed.",
          UNIT:
            "Focused unit-level validation is needed to establish correctness.",
          INTEGRATION:
            "Behavior across modules, boundaries, persistence, services, or contracts requires integration validation.",
          E2E:
            "User-visible or cross-system behavior requires end-to-end validation.",
          MANUAL_OR_EXTERNAL:
            "Correctness depends on a manual, signed, hardware, credentialed, or otherwise external validation step.",
        }),
      });
    case "ticket-decomposition":
      return Object.freeze({
        type: "choice",
        instructions: "Assess the proposed decomposition into implementation Tickets against the supplied requirement and dependency evidence. Do not design Tickets. If evidence is insufficient, select UNCERTAIN.",
        criteria: Object.freeze({
          SOUND: "The proposed Ticket boundaries permit coherent independent implementation and explicit dependencies.",
          SHOULD_SPLIT: "One proposed Ticket bundles separable responsibilities that should be split.",
          SHOULD_MERGE: "Two or more Tickets are artificially separated and should be combined.",
          DEPENDENCY_GAP: "The proposed dependency or integration boundaries are incomplete or inconsistent.",
          UNCERTAIN: "Evidence is insufficient to judge the decomposition reliably.",
        }),
      });
    case "acceptance-criteria-coverage":
      return Object.freeze({
        type: "choice",
        instructions: "Classify whether the candidate Ticket acceptance criteria cover the explicitly cited parent requirements. Do not invent new requirements; choose UNCERTAIN without source evidence.",
        criteria: Object.freeze({
          SUFFICIENT: "Explicitly cited requirements are sufficiently covered by verifiable acceptance criteria.",
          INCOMPLETE: "An evidenced required behavior is omitted from acceptance criteria.",
          AMBIGUOUS: "Acceptance criteria leave a material required outcome unclear.",
          CONTRADICTORY: "An acceptance criterion contradicts an evidenced requirement or decision.",
          UNCERTAIN: "Evidence does not permit a reliable assessment.",
        }),
      });
    case "change-risk":
      return Object.freeze({
        type: "choice",
        instructions: "Classify semantic change risk using only the supplied evidence; never waive security, authorization, concurrency, database, or required validation gates.",
        criteria: Object.freeze({
          LOW: "Localized, reversible, low-impact change with well-defined acceptance.",
          MODERATE: "Several interacting elements or moderate validation risk.",
          HIGH: "Sensitive boundary, persistent data, security, permissions, concurrency, or cross-component compatibility risk.",
          CRITICAL: "Irreversible or production-critical change with significant possible blast radius.",
          UNCERTAIN: "Evidence is insufficient to classify risk.",
        }),
      });
    case "worker-report-triage":
      return Object.freeze({
        type: "choice",
        instructions: "Advisory classification of a collected Worker Report and inspected implementation evidence. Worker 'completed' is not proof of acceptance. Never decide DONE or bypass validation.",
        criteria: Object.freeze({
          ACCEPT_CANDIDATE: "Acceptance criteria and required evidence appear satisfied, suitable for Coordinator verification.",
          REQUEST_CHANGES: "Specific remediable deficiency remains within the Ticket scope.",
          INVESTIGATE: "Reported result and evidence conflict or are insufficient to decide.",
          BLOCKED: "A concrete unmet prerequisite prevents further work; do not infer external blockers from ordinary test failures.",
        }),
      });
    case "retry-reason":
      return Object.freeze({
        type: "choice",
        instructions: "Classify why a Ticket attempt needs another pass. Use observed report, logs summarized as findings, and Coordinator evidence; do not infer a cause without evidence.",
        criteria: Object.freeze({
          IMPLEMENTATION_DEFECT: "Code or behavior failed to meet an explicit requirement or acceptance criterion.",
          VALIDATION_GAP: "Required test or evidence is missing or inconclusive.",
          HOST_OR_TOOL_FAILURE: "Execution host, infrastructure, command, or tooling failed without establishing an implementation defect.",
          REQUIREMENT_AMBIGUITY: "Missing or contradictory specification prevents a safe next change.",
          EXTERNAL_BLOCKER: "A verified external prerequisite genuinely prevents progress.",
          UNCERTAIN: "Evidence is insufficient for a reliable retry-cause classification.",
        }),
      });
    case "review-requirement-violation":
      return Object.freeze({
        type: "choice",
        instructions: "Classify whether a PR review comment identifies a demonstrable violation of requirements, Ticket AC, ADR, or security/transaction/concurrency invariant, using explicit sources and the inspected diff. Comments alone are not requirements.",
        criteria: Object.freeze({
          VIOLATION: "Inspected implementation demonstrably violates a cited required behavior or invariant.",
          NOT_VIOLATION: "Cited sources and inspected implementation demonstrate no violation, or the comment requests behavior outside requirements.",
          UNCERTAIN: "Source, reproduction, or implementation evidence is insufficient or conflicting.",
        }),
      });
    case "review-fix-necessity":
      return Object.freeze({
        type: "choice",
        instructions: "Use the AWOP review-decision-matrix: classify a review comment from requirement/Ticket evidence and PR base/head. Do not create scope or waive proven invariants; if uncertain choose UNRESOLVED.",
        criteria: Object.freeze({
          REQUIRED_FIX: "Proven requirement/AC/invariant violation within the PR or active Ticket scope; must be fixed before acceptance.",
          FOLLOW_UP: "Real requirement but outside completed scope, owner, or gate; requires a formally tracked follow-up.",
          NO_FIX: "Unrequested feature, style preference, already resolved issue, or requirement-inconsistent suggestion needing no change.",
          UNRESOLVED: "Evidence, reproduction, contract, or human approval is insufficient for a safe decision.",
        }),
      });
    case "reasoning-effort":
      return Object.freeze({
        type: "choice",
        instructions:
          "Select the minimum Codex reasoning effort sufficient to complete this software-development Ticket safely and correctly. Judge semantic complexity and risk, not keyword presence. Prefer the lowest effort that is still adequate.",
        criteria: Object.freeze({
          low:
            "Mechanical or very small change with narrow scope, little ambiguity, and trivial validation.",
          medium:
            "Standard localized implementation or review with clear scope and ordinary validation.",
          high:
            "Complex or sensitive work involving security or authorization, persistence or schema, concurrency, recovery, protocol or API contracts, or multiple interacting components.",
          max:
            "Extreme cross-cutting or architectural work spanning several domains, repositories, or lifecycle stages with substantial ambiguity, dependencies, or validation.",
        }),
      });
  }
}
