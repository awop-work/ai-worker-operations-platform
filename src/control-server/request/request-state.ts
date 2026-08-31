/**
 * Request has a finite pre-approval lifecycle. Withdrawal is represented in
 * storage by `withdrawnAt` because the existing database status constraint is
 * intentionally limited to the five workflow states below.
 */
export const REQUEST_PERSISTED_STATUSES = [
  "REQUEST_INTAKE",
  "CLARIFYING",
  "CONTRACT_DRAFT",
  "AWAITING_REQUESTER_APPROVAL",
  "APPROVED",
] as const;

export type RequestPersistedStatus = (typeof REQUEST_PERSISTED_STATUSES)[number];

export const REQUEST_WITHDRAWN_STATUS = "WITHDRAWN" as const;

export const REQUEST_STATUSES = [
  ...REQUEST_PERSISTED_STATUSES,
  REQUEST_WITHDRAWN_STATUS,
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const REQUEST_PRE_APPROVAL_STATUSES = [
  "REQUEST_INTAKE",
  "CLARIFYING",
  "CONTRACT_DRAFT",
  "AWAITING_REQUESTER_APPROVAL",
] as const;

export type RequestPreApprovalStatus =
  (typeof REQUEST_PRE_APPROVAL_STATUSES)[number];

export const REQUEST_ACTORS = ["REQUESTER", "SUPERVISOR"] as const;

export type RequestActor = (typeof REQUEST_ACTORS)[number];

export const REQUEST_STATE_INPUT_INVALID_CODE =
  "REQUEST_STATE_INPUT_INVALID" as const;
export const REQUEST_STATE_TRANSITION_INVALID_CODE =
  "REQUEST_STATE_TRANSITION_INVALID" as const;

export type RequestStateErrorCode =
  | typeof REQUEST_STATE_INPUT_INVALID_CODE
  | typeof REQUEST_STATE_TRANSITION_INVALID_CODE;

export type RequestStateErrorField = "status" | "actor";

export class RequestStateError extends Error {
  constructor(
    readonly code: RequestStateErrorCode,
    readonly field?: RequestStateErrorField,
  ) {
    const message =
      code === REQUEST_STATE_INPUT_INVALID_CODE && field !== undefined
        ? `Invalid Request state input field: ${field}`
        : code === REQUEST_STATE_TRANSITION_INVALID_CODE
          ? "Request state transition is not allowed."
          : "Invalid Request state input.";
    super(message);
    this.name = "RequestStateError";
  }
}

export type RequestTransitionResult =
  | Readonly<{
      kind: "accepted";
      state: RequestStatus;
      actor: RequestActor;
    }>
  | Readonly<{
      kind: "rejected";
      code:
        | "INVALID_CURRENT_STATUS"
        | "INVALID_TARGET_STATUS"
        | "INVALID_ACTOR"
        | "TRANSITION_NOT_ALLOWED";
    }>;

export type RequestAllowedTransition = Readonly<{
  from: RequestStatus;
  to: RequestStatus;
  actor: RequestActor;
}>;

/**
 * This table is the single state/actor contract used by the pure evaluator
 * and the persistence adapter. A withdrawn Request is terminal.
 */
export const REQUEST_ALLOWED_TRANSITIONS: readonly RequestAllowedTransition[] =
  Object.freeze([
    {
      from: "REQUEST_INTAKE",
      to: "CLARIFYING",
      actor: "SUPERVISOR",
    },
    {
      from: "CLARIFYING",
      to: "CONTRACT_DRAFT",
      actor: "SUPERVISOR",
    },
    {
      from: "CONTRACT_DRAFT",
      to: "AWAITING_REQUESTER_APPROVAL",
      actor: "SUPERVISOR",
    },
    {
      from: "AWAITING_REQUESTER_APPROVAL",
      to: "CLARIFYING",
      actor: "REQUESTER",
    },
    {
      from: "AWAITING_REQUESTER_APPROVAL",
      to: "APPROVED",
      actor: "REQUESTER",
    },
    ...REQUEST_PRE_APPROVAL_STATUSES.map((from) => ({
      from,
      to: REQUEST_WITHDRAWN_STATUS,
      actor: "REQUESTER" as const,
    })),
  ]);

export function isRequestPersistedStatus(
  value: unknown,
): value is RequestPersistedStatus {
  return (
    typeof value === "string" &&
    REQUEST_PERSISTED_STATUSES.some((status) => status === value)
  );
}

export function isRequestStatus(value: unknown): value is RequestStatus {
  return (
    isRequestPersistedStatus(value) || value === REQUEST_WITHDRAWN_STATUS
  );
}

export function parseRequestStatus(value: unknown): RequestStatus {
  if (!isRequestStatus(value)) {
    throw new RequestStateError(REQUEST_STATE_INPUT_INVALID_CODE, "status");
  }
  return value;
}

export function isRequestPreApprovalStatus(
  value: unknown,
): value is RequestPreApprovalStatus {
  return (
    typeof value === "string" &&
    REQUEST_PRE_APPROVAL_STATUSES.some((status) => status === value)
  );
}

export function isRequestActor(value: unknown): value is RequestActor {
  return (
    typeof value === "string" && REQUEST_ACTORS.some((actor) => actor === value)
  );
}

export function parseRequestActor(value: unknown): RequestActor {
  if (!isRequestActor(value)) {
    throw new RequestStateError(REQUEST_STATE_INPUT_INVALID_CODE, "actor");
  }
  return value;
}

/**
 * Return whether a transition is allowed for the supplied actor.
 */
export function canTransitionRequestStatus(
  from: unknown,
  to: unknown,
  actor: unknown,
): boolean {
  if (!isRequestStatus(from) || !isRequestStatus(to)) return false;
  if (!isRequestActor(actor)) return false;

  return REQUEST_ALLOWED_TRANSITIONS.some(
    (transition) =>
      transition.from === from &&
      transition.to === to &&
      transition.actor === actor,
  );
}

/**
 * Evaluate one transition without mutating a Request or consulting storage.
 */
export function transitionRequestStatus(
  from: unknown,
  to: unknown,
  actor: unknown,
): RequestTransitionResult {
  if (!isRequestStatus(from)) {
    return { kind: "rejected", code: "INVALID_CURRENT_STATUS" };
  }
  if (!isRequestStatus(to)) {
    return { kind: "rejected", code: "INVALID_TARGET_STATUS" };
  }
  if (!isRequestActor(actor)) {
    return { kind: "rejected", code: "INVALID_ACTOR" };
  }
  if (!canTransitionRequestStatus(from, to, actor)) {
    return { kind: "rejected", code: "TRANSITION_NOT_ALLOWED" };
  }

  return { kind: "accepted", state: to, actor };
}
