import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import {
  generateCsrfToken,
  serializeCsrfCookie,
  CSRF_TOKEN_HEADER_NAME,
} from "@/src/auth/csrf.js";
import {
  serializeApplicationSessionCookie,
} from "@/src/auth/session-cookie.js";
import type {
  ProjectAuthorizationDecision,
  ProjectAuthorizationRequest,
  ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization.js";
import {
  createProjectContext,
  projectScopeWhere,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import type {
  AuditEventAppendInput,
  AuditEventRecord,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  RequestRepositoryError,
  REQUEST_REPOSITORY_INVARIANT_VIOLATION_CODE,
  REQUEST_REPOSITORY_REQUEST_NOT_FOUND_CODE,
  REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE,
  REQUEST_REPOSITORY_VERSION_CONFLICT_CODE,
  type ConversationMessageCreateInput,
  type ConversationMessageReadInput,
  type ConversationMessageRecord,
  type RequestCreateInput,
  type RequestReadInput,
  type RequestRecord,
  type RequestRepositoryPort,
  type RequestTransitionInput,
  type RequestWithdrawInput,
  type WithdrawnRequestRecord,
} from "@/src/control-server/persistence/request-repository.js";
import {
  transitionRequestStatus,
} from "@/src/control-server/request/request-state.js";
import {
  createRequestApi,
  RequestApiError,
  REQUEST_API_STATE_TRANSITION_INVALID_CODE,
  REQUEST_API_VERSION_CONFLICT_CODE,
  type RequestApiPort,
} from "@/src/control-server/request/request-api.js";
import { parseRestoreGeneration } from "@/src/awop-protocol/contracts";
import {
  createRequestRoute,
  type RequestRouteDependencies,
} from "@/src/app/api/projects/[projectId]/requests/route.js";
import {
  createRequestConversationRoute,
} from "@/src/app/api/projects/[projectId]/requests/[requestId]/conversation/route.js";
import {
  createRequestItemRoute,
} from "@/src/app/api/projects/[projectId]/requests/[requestId]/route.js";
import { createAuditEventStore } from "@/src/control-server/persistence/audit-event-store.js";

const allowedOrigin = "http://localhost:3000";
const fixedNow = new Date("2026-08-31T03:00:00.000Z");
const futureIdleExpiry = new Date("2026-09-01T03:00:00.000Z");
const futureAbsoluteExpiry = new Date("2026-09-02T03:00:00.000Z");

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function key(projectId: string, requestId: string): string {
  return `${projectId}\u0000${requestId}`;
}

function stringValue(value: unknown): string {
  assert.equal(typeof value, "string");
  return value as string;
}

function repositoryError(
  code:
    | typeof REQUEST_REPOSITORY_INVARIANT_VIOLATION_CODE
    | typeof REQUEST_REPOSITORY_REQUEST_NOT_FOUND_CODE
    | typeof REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE
    | typeof REQUEST_REPOSITORY_VERSION_CONFLICT_CODE,
): RequestRepositoryError {
  return new RequestRepositoryError(code);
}

/** A small D0-shaped double used to exercise the real API/route boundary. */
class MemoryRequestRepository implements RequestRepositoryPort {
  readonly requests = new Map<string, RequestRecord>();
  readonly messages = new Map<string, ConversationMessageRecord>();

  private projectId(input: { projectContext: unknown }): string {
    return projectScopeWhere(input.projectContext).projectId;
  }

  private requestId(input: { requestId: unknown }): string {
    return stringValue(input.requestId);
  }

  private now(): Date {
    return cloneDate(fixedNow);
  }

  seedAwaiting(projectId: string, requestId: string): void {
    const current = this.requests.get(key(projectId, requestId));
    assert.ok(current);
    this.requests.set(
      key(projectId, requestId),
      Object.freeze({
        ...current,
        status: "AWAITING_REQUESTER_APPROVAL",
        withdrawnAt: null,
        withdrawnFromStatus: null,
      }),
    );
  }

  async create(input: RequestCreateInput): Promise<RequestRecord> {
    const projectId = this.projectId(input);
    const requestId = this.requestId(input);
    const requesterUserId = stringValue(input.requesterUserId);
    const record = Object.freeze({
      projectId,
      requestId,
      requesterUserId,
      version: 0,
      createdAt:
        input.createdAt instanceof Date
          ? cloneDate(input.createdAt)
          : this.now(),
      updatedAt:
        input.createdAt instanceof Date
          ? cloneDate(input.createdAt)
          : this.now(),
      status: "REQUEST_INTAKE" as const,
      withdrawnAt: null,
      withdrawnFromStatus: null,
    });
    const requestKey = key(projectId, requestId);
    if (this.requests.has(requestKey)) {
      throw repositoryError(REQUEST_REPOSITORY_INVARIANT_VIOLATION_CODE);
    }
    this.requests.set(requestKey, record);
    return record;
  }

  async read(input: RequestReadInput): Promise<RequestRecord | null> {
    return this.requests.get(key(this.projectId(input), this.requestId(input))) ?? null;
  }

  async transition(input: RequestTransitionInput): Promise<RequestRecord> {
    const projectId = this.projectId(input);
    const requestId = this.requestId(input);
    const requestKey = key(projectId, requestId);
    const current = this.requests.get(requestKey);
    if (current === undefined) {
      throw repositoryError(REQUEST_REPOSITORY_VERSION_CONFLICT_CODE);
    }
    assert.equal(typeof input.expectedVersion, "number");
    if (current.version !== input.expectedVersion) {
      throw repositoryError(REQUEST_REPOSITORY_VERSION_CONFLICT_CODE);
    }

    const result = transitionRequestStatus(
      current.status,
      input.toStatus,
      input.actor,
    );
    if (result.kind === "rejected") {
      throw repositoryError(REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE);
    }

    const updatedAt = this.now();
    let updated: RequestRecord;
    if (result.state === "WITHDRAWN") {
      let withdrawnFromStatus;
      if (current.status === "WITHDRAWN") {
        withdrawnFromStatus = current.withdrawnFromStatus;
      } else {
        if (current.status === "APPROVED") {
          throw repositoryError(REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE);
        }
        withdrawnFromStatus = current.status;
      }
      updated = Object.freeze({
        ...current,
        version: current.version + 1,
        updatedAt,
        status: "WITHDRAWN",
        withdrawnAt: updatedAt,
        withdrawnFromStatus,
      });
    } else {
      updated = Object.freeze({
        ...current,
        version: current.version + 1,
        updatedAt,
        status: result.state,
        withdrawnAt: null,
        withdrawnFromStatus: null,
      });
    }
    this.requests.set(requestKey, updated);
    return updated;
  }

  async withdraw(input: RequestWithdrawInput): Promise<WithdrawnRequestRecord> {
    const updated = await this.transition({
      projectContext: input.projectContext,
      requestId: input.requestId,
      expectedVersion: input.expectedVersion,
      actor: input.actor,
      toStatus: "WITHDRAWN",
    });
    assert.equal(updated.status, "WITHDRAWN");
    return updated;
  }

  async appendConversationMessage(
    input: ConversationMessageCreateInput,
  ): Promise<ConversationMessageRecord> {
    const projectId = this.projectId(input);
    const requestId = this.requestId(input);
    if (!this.requests.has(key(projectId, requestId))) {
      throw repositoryError(REQUEST_REPOSITORY_REQUEST_NOT_FOUND_CODE);
    }
    const conversationMessageId = stringValue(input.conversationMessageId);
    const authorUserId = stringValue(input.authorUserId);
    assert.equal(typeof input.sequence, "bigint");
    assert.equal(
      input.messageKind === "QUESTION" || input.messageKind === "ANSWER",
      true,
    );
    const body = stringValue(input.body);
    const message = Object.freeze({
      conversationMessageId,
      projectId,
      requestId,
      authorUserId,
      sequence: input.sequence as bigint,
      messageKind: input.messageKind as "QUESTION" | "ANSWER",
      body,
      createdAt:
        input.createdAt instanceof Date
          ? cloneDate(input.createdAt)
          : this.now(),
    });
    const messageKey = key(projectId, conversationMessageId);
    if (this.messages.has(messageKey)) {
      throw repositoryError(REQUEST_REPOSITORY_INVARIANT_VIOLATION_CODE);
    }
    this.messages.set(messageKey, message);
    return message;
  }

  async listConversationMessages(
    input: ConversationMessageReadInput,
  ): Promise<readonly ConversationMessageRecord[]> {
    const projectId = this.projectId(input);
    const requestId = this.requestId(input);
    return Object.freeze(
      [...this.messages.values()]
        .filter(
          (message) =>
            message.projectId === projectId && message.requestId === requestId,
        )
        .sort((left, right) =>
          left.sequence < right.sequence
            ? -1
            : left.sequence > right.sequence
              ? 1
              : 0,
        ),
    );
  }
}

class RecordingAuditPort {
  readonly events: AuditEventAppendInput[] = [];

  async append(
    _transaction: Prisma.TransactionClient,
    input: AuditEventAppendInput,
  ): Promise<AuditEventRecord> {
    this.events.push(input);
    const projectContext = input.projectContext as ProjectContext;
    const auditEventId =
      typeof input.auditEventId === "string"
        ? input.auditEventId
        : typeof input.eventId === "string"
          ? input.eventId
          : `audit-${this.events.length}`;
    return Object.freeze({
      ...input,
      auditEventId,
      projectId: projectContext.projectId,
      actorKind: input.actorKind as "USER",
      actorId: input.actorId as string,
      subjectKind: "REQUEST",
      subjectId: input.subjectId as string,
      eventKind: "STATE_CHANGE",
      outcome: "ACCEPTED",
      payloadDigest: input.payloadDigest as AuditEventRecord["payloadDigest"],
      restoreGeneration: input.restoreGeneration as AuditEventRecord["restoreGeneration"],
      createdAt: input.createdAt as Date,
      sequence: BigInt(this.events.length - 1),
    }) as AuditEventRecord;
  }
}

type Harness = Readonly<{
  projectId: string;
  otherProjectId: string;
  repository: MemoryRequestRepository;
  audits: RecordingAuditPort;
  api: RequestApiPort;
  dependencies: RequestRouteDependencies;
  collection: ReturnType<typeof createRequestRoute>;
  item: ReturnType<typeof createRequestItemRoute>;
  conversation: ReturnType<typeof createRequestConversationRoute>;
  addPrincipal(
    userId: string,
    roleKey?: "MEMBER" | "PROJECT_ADMIN" | "VIEWER",
  ): string;
  setRequestCreateEnabled(userId: string, enabled: boolean): void;
}>;

function fakePrismaClient(): PrismaClient {
  const transaction = {} as Prisma.TransactionClient;
  const client = {
    $transaction: async <T>(
      operation: (value: Prisma.TransactionClient) => Promise<T>,
    ): Promise<T> => operation(transaction),
  };
  return client as unknown as PrismaClient;
}

function makeSession(userId: string): ProjectAuthorizationSession {
  return Object.freeze({
    applicationSessionId: `session-${userId}`,
    userId,
    restoreGeneration: 0n,
    idleExpiresAt: cloneDate(futureIdleExpiry),
    absoluteExpiresAt: cloneDate(futureAbsoluteExpiry),
  });
}

function createHarness(): Harness {
  const projectId = "project-private-a";
  const otherProjectId = "project-private-b";
  const repository = new MemoryRequestRepository();
  const audits = new RecordingAuditPort();
  const principals = new Map<string, ProjectAuthorizationSession>();
  const roles = new Map<string, "MEMBER" | "PROJECT_ADMIN" | "VIEWER">();
  const requestCreateEnabled = new Map<string, boolean>();
  const api = createRequestApi(fakePrismaClient(), {
    now: () => cloneDate(fixedNow),
    requestIdFactory: () => "generated-request",
    conversationMessageIdFactory: () => "generated-message",
    requestRepository: repository,
    transactionRepositoryFactory: () => repository,
    auditAppendPort: audits,
  });

  const addPrincipal = (
    userId: string,
    roleKey: "MEMBER" | "PROJECT_ADMIN" | "VIEWER" = "MEMBER",
  ): string => {
    principals.set(userId, makeSession(userId));
    roles.set(userId, roleKey);
    requestCreateEnabled.set(userId, roleKey !== "VIEWER");
    return `material-${userId}`;
  };
  const materials = new Map<string, string>();
  const defaultUsers = [
    ["user-a", "MEMBER"],
    ["user-b", "MEMBER"],
    ["admin-a", "PROJECT_ADMIN"],
  ] as const;
  for (const [userId, roleKey] of defaultUsers) {
    materials.set(userId, addPrincipal(userId, roleKey));
  }

  const dependencies: RequestRouteDependencies = Object.freeze({
    authenticate: async (material: string) => {
      const userId = [...materials.entries()].find(
        ([, candidate]) => candidate === material,
      )?.[0];
      return userId === undefined ? null : principals.get(userId) ?? null;
    },
    authorize: async (
      input: ProjectAuthorizationRequest,
    ): Promise<ProjectAuthorizationDecision> => {
      const scopedProjectId = input.projectId as string;
      const session = principals.get(input.session.userId);
      const roleKey = roles.get(input.session.userId);
      const operationKey =
        input.operationKey === "PROJECT_VIEW" ||
        input.operationKey === "REQUEST_CREATE"
          ? input.operationKey
          : null;
      if (session === undefined || roleKey === undefined || operationKey === null) {
        return { outcome: "DENIED" };
      }
      if (
        operationKey === "REQUEST_CREATE" &&
        requestCreateEnabled.get(session.userId) !== true
      ) {
        return { outcome: "DENIED" };
      }
      const context = createProjectContext(scopedProjectId);
      return {
        outcome: "ALLOWED",
        projectContext: context,
        projectId: scopedProjectId as ProjectContext["projectId"],
        userId: session.userId,
        roleKey,
        operationKey,
        permissionVersion: 0,
      };
    },
    requestApi: api,
    allowedOrigin,
  });

  return Object.freeze({
    projectId,
    otherProjectId,
    repository,
    audits,
    api,
    dependencies,
    collection: createRequestRoute(dependencies),
    item: createRequestItemRoute(dependencies),
    conversation: createRequestConversationRoute(dependencies),
    addPrincipal: (userId, roleKey = "MEMBER") => {
      const material = addPrincipal(userId, roleKey);
      materials.set(userId, material);
      return material;
    },
    setRequestCreateEnabled: (userId, enabled) => {
      requestCreateEnabled.set(userId, enabled);
    },
  });
}

function requestHeaders(
  material: string,
  mutation: boolean,
): Headers {
  const sessionCookie = serializeApplicationSessionCookie(material, {
    secure: false,
    idleExpiresAt: cloneDate(futureIdleExpiry),
    absoluteExpiresAt: cloneDate(futureAbsoluteExpiry),
  });
  const csrfToken = generateCsrfToken();
  const csrfCookie = serializeCsrfCookie(csrfToken, { secure: false });
  const headers = new Headers({ cookie: `${sessionCookie}; ${csrfCookie}` });
  if (mutation) {
    headers.set(CSRF_TOKEN_HEADER_NAME, csrfToken);
    headers.set("origin", allowedOrigin);
  }
  return headers;
}

function routeRequest(
  material: string,
  method: string,
  projectId: string,
  requestId?: string,
  body?: unknown,
  mutation = false,
): Request {
  const suffix =
    requestId === undefined
      ? `/api/projects/${projectId}/requests`
      : `/api/projects/${projectId}/requests/${requestId}`;
  return new Request(`http://localhost${suffix}`, {
    method,
    headers: requestHeaders(material, mutation),
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

function projectContext(
  projectId: string,
): { params: Promise<{ projectId: string }> } {
  return { params: Promise.resolve({ projectId }) };
}

function requestContext(
  projectId: string,
  requestId: string,
): { params: Promise<{ projectId: string; requestId: string }> } {
  return { params: Promise.resolve({ projectId, requestId }) };
}

async function jsonBody(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>;
}

function requestIdFrom(body: Record<string, unknown>): string {
  const requestId = body.requestId;
  if (typeof requestId !== "string") {
    throw new Error("Request response did not contain a generated ID.");
  }
  return requestId;
}















const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

function isDedicatedTestDatabaseUrl(
  value: string | undefined,
): value is string {
  if (value === undefined || value.length === 0) return false;
  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.replace(/^\[|\]$/gu, "");
    const databaseName = decodeURIComponent(parsed.pathname.slice(1));
    return (
      ["postgres:", "postgresql:"].includes(parsed.protocol) &&
      localHosts.has(hostname) &&
      databaseName === "awop_test"
    );
  } catch {
    return false;
  }
}

const databaseConfigurationValid = isDedicatedTestDatabaseUrl(testDatabaseUrl);
const databaseIntegrationAvailable =
  integrationOptIn && databaseConfigurationValid;
let prisma: PrismaClient | undefined;
let fixtureSequence = 0;
const MAX_SHARED_RESTORE_GENERATION = BigInt(Number.MAX_SAFE_INTEGER);

function database(): PrismaClient {
  assert.ok(prisma, "Database integration is disabled.");
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-03-01-d1-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

function createFixtureRestoreGeneration(): bigint {
  // The shared wire contract represents RestoreGeneration as a non-negative
  // safe integer. Keep the database BigInt fixture inside that boundary while
  // retaining per-process uniqueness from the timestamp/sequence pair.
  const generation = BigInt(Date.now()) + BigInt(fixtureSequence);
  assert.ok(generation <= MAX_SHARED_RESTORE_GENERATION);
  parseRestoreGeneration(Number(generation));
  return generation;
}

async function createDatabaseFixture(): Promise<Readonly<{
  projectId: string;
  userId: string;
  restoreGeneration: bigint;
}>> {
  const userId = nextId("user");
  const projectId = nextId("project");
  const restoreGeneration = createFixtureRestoreGeneration();
  await database().user.create({
    data: {
      userId,
      githubNumericId: BigInt(Date.now()) * 1_000n + BigInt(fixtureSequence),
      githubAccountName: nextId("github"),
    },
  });
  await database().project.create({
    data: {
      projectId,
      name: projectId,
      createdByUserId: userId,
    },
  });
  await database().restoreGeneration.create({
    data: {
      generation: restoreGeneration,
      activatedAt: fixedNow,
      reasonCode: "AWOP_03_01_D1_INTEGRATION",
    },
  });
  return Object.freeze({ projectId, userId, restoreGeneration });
}

before(async () => {
  if (integrationOptIn && !databaseConfigurationValid) {
    throw new Error("AWOP-03-01 dedicated database configuration is invalid.");
  }
  if (!databaseIntegrationAvailable || testDatabaseUrl === undefined) return;
  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  await prisma.$connect();
});

after(async () => {
  await prisma?.$disconnect();
});

export { assert, after, before, test, PrismaClient, generateCsrfToken, serializeCsrfCookie, CSRF_TOKEN_HEADER_NAME, serializeApplicationSessionCookie, createProjectContext, projectScopeWhere, RequestRepositoryError, REQUEST_REPOSITORY_INVARIANT_VIOLATION_CODE, REQUEST_REPOSITORY_REQUEST_NOT_FOUND_CODE, REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE, REQUEST_REPOSITORY_VERSION_CONFLICT_CODE, transitionRequestStatus, createRequestApi, RequestApiError, REQUEST_API_STATE_TRANSITION_INVALID_CODE, REQUEST_API_VERSION_CONFLICT_CODE, parseRestoreGeneration, createRequestRoute, createRequestConversationRoute, createRequestItemRoute, createAuditEventStore, allowedOrigin, fixedNow, futureIdleExpiry, futureAbsoluteExpiry, cloneDate, key, stringValue, repositoryError, MemoryRequestRepository, RecordingAuditPort, fakePrismaClient, makeSession, createHarness, requestHeaders, routeRequest, projectContext, requestContext, jsonBody, requestIdFrom, integrationOptIn, testDatabaseUrl, localHosts, isDedicatedTestDatabaseUrl, databaseConfigurationValid, databaseIntegrationAvailable, prisma, fixtureSequence, MAX_SHARED_RESTORE_GENERATION, database, nextId, createFixtureRestoreGeneration, createDatabaseFixture };
export type { Prisma, ProjectAuthorizationDecision, ProjectAuthorizationRequest, ProjectAuthorizationSession, ProjectContext, AuditEventAppendInput, AuditEventRecord, ConversationMessageCreateInput, ConversationMessageReadInput, ConversationMessageRecord, RequestCreateInput, RequestReadInput, RequestRecord, RequestRepositoryPort, RequestTransitionInput, RequestWithdrawInput, WithdrawnRequestRecord, RequestApiPort, RequestRouteDependencies, Harness };
