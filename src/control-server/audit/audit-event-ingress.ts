import type { Prisma } from "@prisma/client";

import {
  AUDIT_EVENT_KINDS,
  validateAuditEventAppendInput,
  type AuditEventAppendInput,
  type AuditEventAppendPort,
  type AuditEventRecord,
} from "@/src/control-server/audit/audit-event-contract.js";

/**
 * The event kinds required by requirements/09. The C0 contract remains the
 * single classification source; this list documents the C1 ingress surface
 * without creating a second Audit schema.
 */
export const REQUIRED_AUDIT_EVENT_KINDS = [
  "AUTHORIZATION_DENIED",
  "CREDENTIAL_REVOKED",
  "GIT_OPERATION",
  "ARTIFACT_SHARED",
  "CANCEL",
  "ARTIFACT_DELETION_PLANNED",
  "ARTIFACT_DELETION_CANCELED",
  "ARTIFACT_DELETION_SUCCEEDED",
  "ARTIFACT_DELETION_FAILED",
  "ARTIFACT_DELETION_RETRIED",
] as const satisfies readonly (typeof AUDIT_EVENT_KINDS)[number][];

export type RequiredAuditEventKind =
  (typeof REQUIRED_AUDIT_EVENT_KINDS)[number];

/** Domain input is deliberately the untrusted C0 append shape. */
export type AuditEventIngressInput = AuditEventAppendInput;

export type AuditEventIngressDependencies = Readonly<
  Pick<AuditEventAppendPort, "append">
>;

/**
 * Normalize a domain event before it reaches the append port. C0 performs the
 * authoritative finite-classification, ProjectContext, digest, timestamp,
 * and safe-metadata checks; this projection removes the derived Project ID
 * and carries only the validated, redacted C0 fields forward.
 */
export function normalizeAuditEventIngressInput(
  value: unknown,
): AuditEventAppendInput {
  const validated = validateAuditEventAppendInput(value);

  return Object.freeze({
    auditEventId: validated.auditEventId,
    projectContext: validated.projectContext,
    actorKind: validated.actorKind,
    actorId: validated.actorId,
    subjectKind: validated.subjectKind,
    subjectId: validated.subjectId,
    ...(validated.taskId === undefined ? {} : { taskId: validated.taskId }),
    ...(validated.executionId === undefined
      ? {}
      : { executionId: validated.executionId }),
    ...(validated.operationId === undefined
      ? {}
      : { operationId: validated.operationId }),
    eventKind: validated.eventKind,
    outcome: validated.outcome,
    payloadDigest: validated.payloadDigest,
    ...(validated.safeMetadata === undefined
      ? {}
      : { safeMetadata: Object.freeze({ ...validated.safeMetadata }) }),
    restoreGeneration: validated.restoreGeneration,
    createdAt: new Date(validated.createdAt.getTime()),
  });
}

function isCallable(value: unknown): value is (...args: never[]) => unknown {
  return typeof value === "function";
}

function assertIngressDependencies(
  value: AuditEventIngressDependencies,
): AuditEventIngressDependencies {
  let append: unknown;
  try {
    append = Reflect.get(value, "append");
  } catch {
    throw new TypeError("Audit event ingress dependencies are invalid.");
  }
  if (
    (typeof value !== "object" && typeof value !== "function") ||
    value === null ||
    !isCallable(append)
  ) {
    throw new TypeError("Audit event ingress dependencies are invalid.");
  }
  return value;
}

/**
 * Domain-facing adapter. The transaction is supplied by the caller so the
 * Domain mutation and its Audit append can remain one atomic operation.
 */
export class AuditEventIngress {
  private readonly appendPort: AuditEventIngressDependencies;

  constructor(dependencies: AuditEventIngressDependencies) {
    this.appendPort = assertIngressDependencies(dependencies);
  }

  async ingest(
    transaction: Prisma.TransactionClient,
    value: unknown,
  ): Promise<AuditEventRecord> {
    const normalized = normalizeAuditEventIngressInput(value);
    return this.appendPort.append(transaction, normalized);
  }

  async append(
    transaction: Prisma.TransactionClient,
    value: AuditEventIngressInput,
  ): Promise<AuditEventRecord> {
    return this.ingest(transaction, value);
  }

  async receive(
    transaction: Prisma.TransactionClient,
    value: unknown,
  ): Promise<AuditEventRecord> {
    return this.ingest(transaction, value);
  }
}

export function createAuditEventIngress(
  dependencies: AuditEventIngressDependencies,
): AuditEventIngress {
  return new AuditEventIngress(dependencies);
}

export { AuditEventIngress as AuditEventIngestor };
export const createAuditEventIngestor = createAuditEventIngress;
