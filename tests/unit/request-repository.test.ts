import assert from "node:assert/strict";
import test from "node:test";
import type {
  ConversationMessage as PrismaConversationMessage,
  Prisma,
  PrismaClient,
  Request as PrismaRequest,
} from "@prisma/client";

import {
  REQUEST_ALLOWED_TRANSITIONS,
  REQUEST_PERSISTED_STATUSES,
  REQUEST_STATUSES,
  canTransitionRequestStatus,
  transitionRequestStatus,
} from "@/src/control-server/request/request-state.js";
import {
  createRequestRepository,
  RequestRepositoryError,
  REQUEST_REPOSITORY_INPUT_INVALID_CODE,
  REQUEST_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
  REQUEST_REPOSITORY_REQUEST_NOT_FOUND_CODE,
  REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE,
  REQUEST_REPOSITORY_VERSION_CONFLICT_CODE,
  type RequestCreateInput,
  type RequestRepositoryPort,
} from "@/src/control-server/persistence/request-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

type RequestWhere = Readonly<{
  projectId_requestId?: Readonly<{
    projectId: string;
    requestId: string;
  }>;
  projectId?: string;
  requestId?: string;
  status?: string;
  version?: number;
  withdrawnAt?: Date | null;
}>;

type RequestUpdate = Readonly<{
  status?: string;
  version?: Readonly<{ increment: number }>;
  updatedAt?: Date;
  withdrawnAt?: Date | null;
}>;

type ConversationWhere = Readonly<{
  projectId?: string;
  requestId?: string;
}>;

function key(projectId: string, entityId: string): string {
  return `${projectId}\u0000${entityId}`;
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function toDate(value: Date | string | undefined, fallback?: Date): Date {
  if (value === undefined) {
    assert.ok(fallback);
    return cloneDate(fallback);
  }
  return value instanceof Date ? cloneDate(value) : new Date(value);
}

function toNullableDate(value: Date | string | null | undefined): Date | null {
  return value === null || value === undefined ? null : toDate(value);
}

class MemoryRequestClient {
  readonly requests = new Map<string, PrismaRequest>();
  readonly messages = new Map<string, PrismaConversationMessage>();
  readonly requestFindUniqueCalls: Array<
    Readonly<{ where: RequestWhere }>
  > = [];
  readonly requestUpdateManyCalls: Array<
    Readonly<{ where: RequestWhere; data: RequestUpdate }>
  > = [];
  readonly conversationFindManyCalls: Array<
    Readonly<{ where: ConversationWhere }>
  > = [];
  transactionCalls = 0;

  readonly request = {
    create: async ({
      data,
    }: Readonly<{
      data: Prisma.RequestUncheckedCreateInput;
    }>): Promise<PrismaRequest> => {
      const row: PrismaRequest = {
        requestId: data.requestId,
        projectId: data.projectId,
        requesterUserId: data.requesterUserId,
        status: data.status,
        version: data.version ?? 0,
        createdAt: toDate(data.createdAt, new Date("2026-08-31T00:00:00.000Z")),
        updatedAt: toDate(data.updatedAt, new Date("2026-08-31T00:00:00.000Z")),
        withdrawnAt: toNullableDate(data.withdrawnAt),
      };
      if (
        [...this.requests.values()].some(
          (candidate) => candidate.requestId === row.requestId,
        )
      ) {
        throw new Error("duplicate request");
      }
      this.requests.set(key(row.projectId, row.requestId), row);
      return this.cloneRequest(row);
    },
    findUnique: async ({
      where,
    }: Readonly<{
      where: Prisma.RequestWhereUniqueInput;
    }>): Promise<PrismaRequest | null> => {
      const normalized = where as RequestWhere;
      this.requestFindUniqueCalls.push({ where: normalized });
      const composite = normalized.projectId_requestId;
      if (composite === undefined) {
        throw new Error("request fake requires a Project composite key");
      }
      const row = this.requests.get(key(composite.projectId, composite.requestId));
      return row === undefined ? null : this.cloneRequest(row);
    },
    updateMany: async ({
      where,
      data,
    }: Readonly<{
      where: Prisma.RequestWhereInput;
      data: Prisma.RequestUncheckedUpdateManyInput;
    }>): Promise<{ count: number }> => {
      const normalizedWhere = where as RequestWhere;
      const normalizedData = data as RequestUpdate;
      this.requestUpdateManyCalls.push({
        where: normalizedWhere,
        data: normalizedData,
      });
      const row = [...this.requests.values()].find((candidate) =>
        this.matchesRequest(candidate, normalizedWhere),
      );
      if (row === undefined) return { count: 0 };

      if (normalizedData.status !== undefined) row.status = normalizedData.status;
      if (normalizedData.version !== undefined) {
        row.version += normalizedData.version.increment;
      }
      if (normalizedData.updatedAt !== undefined) {
        row.updatedAt = cloneDate(normalizedData.updatedAt);
      }
      if (normalizedData.withdrawnAt !== undefined) {
        row.withdrawnAt =
          normalizedData.withdrawnAt === null
            ? null
            : cloneDate(normalizedData.withdrawnAt);
      }
      return { count: 1 };
    },
  };

  readonly conversationMessage = {
    create: async ({
      data,
    }: Readonly<{
      data: Prisma.ConversationMessageUncheckedCreateInput;
    }>): Promise<PrismaConversationMessage> => {
      const row: PrismaConversationMessage = {
        conversationMessageId: data.conversationMessageId,
        projectId: data.projectId,
        requestId: data.requestId,
        authorUserId: data.authorUserId,
        sequence: BigInt(data.sequence),
        messageKind: data.messageKind,
        body: data.body,
        createdAt: toDate(
          data.createdAt,
          new Date("2026-08-31T00:00:00.000Z"),
        ),
      };
      if (
        [...this.messages.values()].some(
          (candidate) =>
            candidate.conversationMessageId === row.conversationMessageId,
        )
      ) {
        throw new Error("duplicate conversation message");
      }
      this.messages.set(
        key(row.projectId, row.conversationMessageId),
        row,
      );
      return this.cloneMessage(row);
    },
    findMany: async ({
      where,
    }: Readonly<{
      where?: Prisma.ConversationMessageWhereInput;
      orderBy?: Prisma.ConversationMessageOrderByWithRelationInput;
    }>): Promise<PrismaConversationMessage[]> => {
      const normalized = (where ?? {}) as ConversationWhere;
      this.conversationFindManyCalls.push({ where: normalized });
      return [...this.messages.values()]
        .filter((candidate) => {
          return (
            (normalized.projectId === undefined ||
              candidate.projectId === normalized.projectId) &&
            (normalized.requestId === undefined ||
              candidate.requestId === normalized.requestId)
          );
        })
        .sort((left, right) =>
          left.sequence < right.sequence
            ? -1
            : left.sequence > right.sequence
              ? 1
              : 0,
        )
        .map((row) => this.cloneMessage(row));
    },
  };

  async $transaction<T>(
    callback: (transaction: this) => Promise<T>,
  ): Promise<T> {
    this.transactionCalls += 1;
    const requestSnapshot = new Map<string, PrismaRequest>();
    for (const [rowKey, row] of this.requests) {
      requestSnapshot.set(rowKey, this.cloneRequest(row));
    }
    const messageSnapshot = new Map<string, PrismaConversationMessage>();
    for (const [rowKey, row] of this.messages) {
      messageSnapshot.set(rowKey, this.cloneMessage(row));
    }

    try {
      return await callback(this);
    } catch (error: unknown) {
      this.requests.clear();
      for (const [rowKey, row] of requestSnapshot) {
        this.requests.set(rowKey, row);
      }
      this.messages.clear();
      for (const [rowKey, row] of messageSnapshot) {
        this.messages.set(rowKey, row);
      }
      throw error;
    }
  }

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }

  getRequest(projectId: string, requestId: string): PrismaRequest | undefined {
    const row = this.requests.get(key(projectId, requestId));
    return row === undefined ? undefined : this.cloneRequest(row);
  }

  private matchesRequest(
    row: PrismaRequest,
    where: RequestWhere,
  ): boolean {
    const composite = where.projectId_requestId;
    if (
      composite !== undefined &&
      (row.projectId !== composite.projectId ||
        row.requestId !== composite.requestId)
    ) {
      return false;
    }
    if (where.projectId !== undefined && row.projectId !== where.projectId) {
      return false;
    }
    if (where.requestId !== undefined && row.requestId !== where.requestId) {
      return false;
    }
    if (where.status !== undefined && row.status !== where.status) {
      return false;
    }
    if (where.version !== undefined && row.version !== where.version) {
      return false;
    }
    if (where.withdrawnAt !== undefined) {
      if (
        where.withdrawnAt === null
          ? row.withdrawnAt !== null
          : row.withdrawnAt?.getTime() !== where.withdrawnAt.getTime()
      ) {
        return false;
      }
    }
    return true;
  }

  private cloneRequest(row: PrismaRequest): PrismaRequest {
    return {
      ...row,
      createdAt: cloneDate(row.createdAt),
      updatedAt: cloneDate(row.updatedAt),
      withdrawnAt:
        row.withdrawnAt === null ? null : cloneDate(row.withdrawnAt),
    };
  }

  private cloneMessage(row: PrismaConversationMessage): PrismaConversationMessage {
    return {
      ...row,
      createdAt: cloneDate(row.createdAt),
    };
  }
}

function createClock(): {
  now: () => Date;
  advance: (milliseconds: number) => void;
} {
  let timestamp = Date.parse("2026-08-31T01:00:00.000Z");
  return {
    now: () => new Date(timestamp),
    advance: (milliseconds) => {
      timestamp += milliseconds;
    },
  };
}

function requestInput(
  projectContext: unknown,
  overrides: Readonly<{
    requestId?: unknown;
    requesterUserId?: unknown;
    createdAt?: unknown;
  }> = {},
): RequestCreateInput {
  return {
    projectContext,
    requestId: overrides.requestId ?? "request-1",
    requesterUserId: overrides.requesterUserId ?? "requester-1",
    ...(overrides.createdAt === undefined
      ? {}
      : { createdAt: overrides.createdAt }),
  };
}

function repository(
  client: MemoryRequestClient,
  clock: ReturnType<typeof createClock>,
): RequestRepositoryPort {
  return createRequestRepository(client.asPrismaClient(), { now: clock.now });
}

function isRepositoryError(
  code: string,
  field?: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof RequestRepositoryError);
    assert.equal(error.code, code);
    if (field === undefined) assert.equal(error.field, undefined);
    else assert.equal(error.field, field);
    assert.doesNotMatch(error.message, /request-1|project-secret|body-secret/u);
    return true;
  };
}

test("Request state exposes the finite workflow and actor matrix", () => {
  assert.deepEqual(REQUEST_PERSISTED_STATUSES, [
    "REQUEST_INTAKE",
    "CLARIFYING",
    "CONTRACT_DRAFT",
    "AWAITING_REQUESTER_APPROVAL",
    "APPROVED",
  ]);
  assert.deepEqual(REQUEST_STATUSES, [
    ...REQUEST_PERSISTED_STATUSES,
    "WITHDRAWN",
  ]);
  assert.equal(REQUEST_ALLOWED_TRANSITIONS.length, 9);
  assert.equal(
    canTransitionRequestStatus(
      "REQUEST_INTAKE",
      "CLARIFYING",
      "SUPERVISOR",
    ),
    true,
  );
  assert.equal(
    canTransitionRequestStatus(
      "REQUEST_INTAKE",
      "CLARIFYING",
      "REQUESTER",
    ),
    false,
  );
  assert.equal(
    canTransitionRequestStatus(
      "AWAITING_REQUESTER_APPROVAL",
      "APPROVED",
      "REQUESTER",
    ),
    true,
  );
  assert.equal(
    canTransitionRequestStatus("WITHDRAWN", "CLARIFYING", "REQUESTER"),
    false,
  );
  assert.deepEqual(
    transitionRequestStatus(
      "AWAITING_REQUESTER_APPROVAL",
      "WITHDRAWN",
      "REQUESTER",
    ),
    {
      kind: "accepted",
      state: "WITHDRAWN",
      actor: "REQUESTER",
    },
  );
  assert.deepEqual(
    transitionRequestStatus("APPROVED", "WITHDRAWN", "REQUESTER"),
    { kind: "rejected", code: "TRANSITION_NOT_ALLOWED" },
  );
});

test("Request creation persists the Project-scoped owner and initial state", async () => {
  const client = new MemoryRequestClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const createdAt = new Date("2026-08-31T02:00:00.000Z");
  const request = await repository(client, clock).create(
    requestInput(context, { createdAt }),
  );

  assert.equal(request.projectId, "project-a");
  assert.equal(request.requestId, "request-1");
  assert.equal(request.requesterUserId, "requester-1");
  assert.equal(request.status, "REQUEST_INTAKE");
  assert.equal(request.version, 0);
  assert.equal(request.withdrawnAt, null);
  assert.equal(request.withdrawnFromStatus, null);
  assert.equal(request.createdAt.getTime(), createdAt.getTime());
  assert.equal(request.updatedAt.getTime(), createdAt.getTime());
  assert.equal(Object.isFrozen(request), true);

  const stored = client.getRequest("project-a", "request-1");
  assert.ok(stored);
  assert.equal(stored.projectId, "project-a");
  assert.equal(stored.requesterUserId, "requester-1");
  assert.equal(stored.status, "REQUEST_INTAKE");
  assert.equal(stored.version, 0);
  assert.equal(stored.withdrawnAt, null);
  assert.equal(
    await repository(client, clock).read({
      projectContext: createProjectContext("project-b"),
      requestId: "request-1",
    }),
    null,
  );
  assert.deepEqual(client.requestFindUniqueCalls.at(-1)?.where, {
    projectId_requestId: {
      projectId: "project-b",
      requestId: "request-1",
    },
  });
});

test("allowed transitions use the server-side actor matrix and increment Version", async () => {
  const client = new MemoryRequestClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const repo = repository(client, clock);
  await repo.create(requestInput(context));

  const clarifying = await repo.transition({
    projectContext: context,
    requestId: "request-1",
    expectedVersion: 0,
    actor: "SUPERVISOR",
    toStatus: "CLARIFYING",
  });
  assert.equal(clarifying.status, "CLARIFYING");
  assert.equal(clarifying.version, 1);

  const draft = await repo.transition({
    projectContext: context,
    requestId: "request-1",
    expectedVersion: 1,
    actor: "SUPERVISOR",
    toStatus: "CONTRACT_DRAFT",
  });
  assert.equal(draft.status, "CONTRACT_DRAFT");
  assert.equal(draft.version, 2);

  const awaitingApproval = await repo.transition({
    projectContext: context,
    requestId: "request-1",
    expectedVersion: 2,
    actor: "SUPERVISOR",
    toStatus: "AWAITING_REQUESTER_APPROVAL",
  });
  assert.equal(awaitingApproval.status, "AWAITING_REQUESTER_APPROVAL");
  assert.equal(awaitingApproval.version, 3);

  const returnedToClarifying = await repo.transition({
    projectContext: context,
    requestId: "request-1",
    expectedVersion: 3,
    actor: "REQUESTER",
    toStatus: "CLARIFYING",
  });
  assert.equal(returnedToClarifying.status, "CLARIFYING");
  assert.equal(returnedToClarifying.version, 4);

  await assert.rejects(
    () =>
      repo.transition({
        projectContext: context,
        requestId: "request-1",
        expectedVersion: 4,
        actor: "REQUESTER",
        toStatus: "CONTRACT_DRAFT",
      }),
    isRepositoryError(REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE),
  );
  assert.equal(client.getRequest("project-a", "request-1")?.version, 4);
  assert.equal(client.getRequest("project-a", "request-1")?.status, "CLARIFYING");
});

test("stale and future Versions reject atomically without changing the Request", async () => {
  const client = new MemoryRequestClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const repo = repository(client, clock);
  await repo.create(requestInput(context));
  await repo.transition({
    projectContext: context,
    requestId: "request-1",
    expectedVersion: 0,
    actor: "SUPERVISOR",
    toStatus: "CLARIFYING",
  });
  const before = client.getRequest("project-a", "request-1");
  assert.ok(before);

  for (const expectedVersion of [0, 2]) {
    await assert.rejects(
      () =>
        repo.transition({
          projectContext: context,
          requestId: "request-1",
          expectedVersion,
          actor: "SUPERVISOR",
          toStatus: "CONTRACT_DRAFT",
        }),
      isRepositoryError(REQUEST_REPOSITORY_VERSION_CONFLICT_CODE),
    );
  }

  const after = client.getRequest("project-a", "request-1");
  assert.deepEqual(after, before);
  assert.equal(client.requestUpdateManyCalls.length, 1);
});

test("withdrawal is a terminal record overlay and cannot be reopened", async () => {
  const client = new MemoryRequestClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const repo = repository(client, clock);
  await repo.create(requestInput(context));
  clock.advance(10_000);

  const withdrawn = await repo.withdraw({
    projectContext: context,
    requestId: "request-1",
    expectedVersion: 0,
    actor: "REQUESTER",
  });
  assert.equal(withdrawn.status, "WITHDRAWN");
  assert.equal(withdrawn.withdrawnFromStatus, "REQUEST_INTAKE");
  assert.equal(withdrawn.version, 1);
  assert.equal(withdrawn.withdrawnAt?.getTime(), clock.now().getTime());

  const stored = client.getRequest("project-a", "request-1");
  assert.ok(stored);
  assert.equal(stored.status, "REQUEST_INTAKE");
  assert.equal(stored.withdrawnAt?.getTime(), clock.now().getTime());
  assert.equal(stored.version, 1);

  for (const toStatus of ["CLARIFYING", "APPROVED"] as const) {
    await assert.rejects(
      () =>
        repo.transition({
          projectContext: context,
          requestId: "request-1",
          expectedVersion: 1,
          actor: "REQUESTER",
          toStatus,
        }),
      isRepositoryError(REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE),
    );
  }
  assert.deepEqual(client.getRequest("project-a", "request-1"), stored);
});

test("APPROVED cannot be withdrawn", async () => {
  const client = new MemoryRequestClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const repo = repository(client, clock);
  await repo.create(requestInput(context));
  await repo.transition({
    projectContext: context,
    requestId: "request-1",
    expectedVersion: 0,
    actor: "SUPERVISOR",
    toStatus: "CLARIFYING",
  });
  await repo.transition({
    projectContext: context,
    requestId: "request-1",
    expectedVersion: 1,
    actor: "SUPERVISOR",
    toStatus: "CONTRACT_DRAFT",
  });
  await repo.transition({
    projectContext: context,
    requestId: "request-1",
    expectedVersion: 2,
    actor: "SUPERVISOR",
    toStatus: "AWAITING_REQUESTER_APPROVAL",
  });
  await repo.transition({
    projectContext: context,
    requestId: "request-1",
    expectedVersion: 3,
    actor: "REQUESTER",
    toStatus: "APPROVED",
  });

  await assert.rejects(
    () =>
      repo.withdraw({
        projectContext: context,
        requestId: "request-1",
        expectedVersion: 4,
        actor: "REQUESTER",
      }),
    isRepositoryError(REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE),
  );
  assert.equal(client.getRequest("project-a", "request-1")?.withdrawnAt, null);
});

test("conversation messages are only listed through a Project and Request scope", async () => {
  const client = new MemoryRequestClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const repo = repository(client, clock);
  await repo.create(requestInput(context));

  await repo.appendConversationMessage({
    projectContext: context,
    requestId: "request-1",
    conversationMessageId: "message-2",
    authorUserId: "supervisor-1",
    sequence: 2n,
    messageKind: "ANSWER",
    body: "second",
  });
  await repo.appendConversationMessage({
    projectContext: context,
    requestId: "request-1",
    conversationMessageId: "message-1",
    authorUserId: "supervisor-1",
    sequence: 1,
    messageKind: "QUESTION",
    body: "first",
  });

  const messages = await repo.listConversationMessages({
    projectContext: context,
    requestId: "request-1",
  });
  assert.equal(Object.isFrozen(messages), true);
  assert.deepEqual(
    messages.map((message) => [message.sequence, message.messageKind, message.body]),
    [
      [1n, "QUESTION", "first"],
      [2n, "ANSWER", "second"],
    ],
  );
  assert.equal(Object.isFrozen(messages[0]), true);
  assert.deepEqual(client.conversationFindManyCalls[0]?.where, {
    projectId: "project-a",
    requestId: "request-1",
  });

  const otherProjectMessages = await repo.listConversationMessages({
    projectContext: createProjectContext("project-b"),
    requestId: "request-1",
  });
  assert.deepEqual(otherProjectMessages, []);
  await assert.rejects(
    () =>
      repo.appendConversationMessage({
        projectContext: createProjectContext("project-b"),
        requestId: "request-1",
        conversationMessageId: "message-secret",
        authorUserId: "author-1",
        sequence: 3,
        messageKind: "QUESTION",
        body: "body-secret",
      }),
    isRepositoryError(REQUEST_REPOSITORY_REQUEST_NOT_FOUND_CODE),
  );
  assert.equal(client.messages.size, 2);
});

test("untrusted Project context, unknown actors, and invalid message data fail before writes", async () => {
  const client = new MemoryRequestClient();
  const clock = createClock();
  const context = createProjectContext("project-a");
  const repo = repository(client, clock);

  await assert.rejects(
    () =>
      repo.create(
        requestInput({ projectId: "project-a" }, { requestId: "request-secret" }),
      ),
    isRepositoryError(REQUEST_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE),
  );
  await assert.rejects(
    () =>
      repo.create({
        ...requestInput(context),
        secret: "body-secret",
      } as never),
    isRepositoryError(REQUEST_REPOSITORY_INPUT_INVALID_CODE),
  );
  await repo.create(requestInput(context));
  await assert.rejects(
    () =>
      repo.transition({
        projectContext: context,
        requestId: "request-1",
        expectedVersion: 0,
        actor: "REQUESTER",
        toStatus: "CLARIFYING",
      }),
    isRepositoryError(REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE),
  );
  await assert.rejects(
    () =>
      repo.appendConversationMessage({
        projectContext: context,
        requestId: "request-1",
        conversationMessageId: "message-1",
        authorUserId: "author-1",
        sequence: -1,
        messageKind: "QUESTION",
        body: "question",
      }),
    isRepositoryError(REQUEST_REPOSITORY_INPUT_INVALID_CODE, "sequence"),
  );
  await assert.rejects(
    () =>
      repo.appendConversationMessage({
        projectContext: context,
        requestId: "request-1",
        conversationMessageId: "message-1",
        authorUserId: "author-1",
        sequence: 0,
        messageKind: "QUESTION",
        body: "   ",
      }),
    isRepositoryError(REQUEST_REPOSITORY_INPUT_INVALID_CODE, "body"),
  );
  assert.equal(client.requests.size, 1);
  assert.equal(client.messages.size, 0);
});
