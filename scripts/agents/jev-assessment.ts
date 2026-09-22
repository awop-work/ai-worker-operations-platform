import type { TicketDefinition, TicketStatus } from "./ticket.js";

export const JEV_ASSESSMENT_KINDS = Object.freeze([
  "dispatch-readiness",
  "repository-ownership",
  "scope-clarity",
  "validation-level",
  "reasoning-effort",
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
  state: JevAssessmentState;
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
