import { Prisma, type PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";

import {
  assertCurrentGeneration,
  GenerationFenceError,
} from "@/src/control-server/persistence/generation-fence.js";
import {
  assertProjectContext,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import { parseTaskId, type ProjectId, type TaskId } from "@/src/shared/contracts.js";
import {
  QUEUE_ENTRY_STATUSES,
  QueueValidationError,
  type QueueEntryProjection,
} from "./queue-contract.js";

export const QUEUE_REPOSITORY_INPUT_INVALID_CODE =
  "QUEUE_REPOSITORY_INPUT_INVALID" as const;
export const QUEUE_REPOSITORY_PROJECT_SCOPE_CODE =
  "QUEUE_REPOSITORY_PROJECT_SCOPE_VIOLATION" as const;
export const QUEUE_REPOSITORY_INVARIANT_CODE =
  "QUEUE_REPOSITORY_INVARIANT_VIOLATION" as const;

export type QueueRepositoryErrorCode =
  | typeof QUEUE_REPOSITORY_INPUT_INVALID_CODE
  | typeof QUEUE_REPOSITORY_PROJECT_SCOPE_CODE
  | typeof QUEUE_REPOSITORY_INVARIANT_CODE;

export class QueueRepositoryError extends Error {
  constructor(readonly code: QueueRepositoryErrorCode) {
    super(
      code === QUEUE_REPOSITORY_INPUT_INVALID_CODE
        ? "Invalid Queue repository input."
        : code === QUEUE_REPOSITORY_PROJECT_SCOPE_CODE
          ? "Queue project scope rejected."
          : "Queue persistence invariant violated.",
    );
    this.name = "QueueRepositoryError";
  }
}

export type QueueEntryRecord = Readonly<
  QueueEntryProjection & {
    restoreGeneration: bigint;
    dequeuedAt: Date | null;
  }
>;

export type EnqueueApprovedTaskInput = Readonly<{
  projectContext: unknown;
  taskId: unknown;
  restoreGeneration: unknown;
  queueEntryId?: unknown;
  eligibleAt?: unknown;
  enqueuedAt?: unknown;
}>;

export type RequeueAtTailInput = Readonly<{
  projectContext: unknown;
  taskId: unknown;
  restoreGeneration: unknown;
  reason: "BLOCKED_BEFORE_QUEUE" | "MANUAL_HOLD";
  queueEntryId?: unknown;
  requeuedAt?: unknown;
}>;

export type ReadQueueEntriesInput = Readonly<{
  projectContext: unknown;
}>;

type QueueTransactionRunner = <T>(
  operation: (transaction: Prisma.TransactionClient) => Promise<T>,
) => Promise<T>;

function invalid(): never {
  throw new QueueRepositoryError(QUEUE_REPOSITORY_INPUT_INVALID_CODE);
}

function scopeDenied(): never {
  throw new QueueRepositoryError(QUEUE_REPOSITORY_PROJECT_SCOPE_CODE);
}

function invariant(): never {
  throw new QueueRepositoryError(QUEUE_REPOSITORY_INVARIANT_CODE);
}

function opaqueString(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s|[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return invalid();
  }
  return value;
}

function validDate(value: unknown, fallback: Date = new Date()): Date {
  const candidate = value === undefined ? fallback : value;
  if (!(candidate instanceof Date) || Number.isNaN(candidate.getTime())) return invalid();
  return new Date(candidate.getTime());
}

function projectScope(value: unknown): ProjectContext {
  try {
    return requireProjectContext(value);
  } catch {
    return scopeDenied();
  }
}

function mapRow(row: {
  projectId: string;
  queueEntryId: string;
  taskId: string;
  queueSequence: bigint;
  status: string;
  eligibleAt: Date;
  enqueuedAt: Date;
  dequeuedAt: Date | null;
  version: number;
  restoreGeneration: bigint;
}): QueueEntryRecord {
  if (
    !QUEUE_ENTRY_STATUSES.includes(row.status as (typeof QUEUE_ENTRY_STATUSES)[number]) ||
    row.status === "QUEUED" && row.dequeuedAt !== null ||
    row.status !== "QUEUED" && row.dequeuedAt === null
  ) {
    return invariant();
  }
  let taskId: TaskId;
  try {
    taskId = parseTaskId(row.taskId);
  } catch {
    return invariant();
  }
  return Object.freeze({
    projectId: row.projectId as ProjectId,
    queueEntryId: row.queueEntryId,
    taskId,
    queueSequence: row.queueSequence,
    status: row.status as QueueEntryProjection["status"],
    eligibleAt: new Date(row.eligibleAt.getTime()),
    enqueuedAt: new Date(row.enqueuedAt.getTime()),
    originalEnqueuedAt: new Date(row.enqueuedAt.getTime()),
    version: row.version,
    restoreGeneration: row.restoreGeneration,
    dequeuedAt: row.dequeuedAt === null ? null : new Date(row.dequeuedAt.getTime()),
  });
}

async function lockProject(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
): Promise<void> {
  const rows = await transaction.$queryRaw<Array<{ project_id: string }>>(
    Prisma.sql`SELECT "project_id" FROM "projects" WHERE "project_id" = ${projectId} FOR UPDATE`,
  );
  if (rows.length !== 1) return invariant();
}

async function nextSequence(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
): Promise<bigint> {
  await lockProject(transaction, projectId);
  const latest = await transaction.taskQueueEntry.findFirst({
    where: { projectId },
    orderBy: { queueSequence: "desc" },
    select: { queueSequence: true },
  });
  return (latest?.queueSequence ?? -1n) + 1n;
}

function prepareEnqueue(input: EnqueueApprovedTaskInput): {
  context: ProjectContext;
  projectId: ProjectId;
  taskId: TaskId;
  queueEntryId: string;
  restoreGeneration: unknown;
  eligibleAt: Date;
  enqueuedAt: Date;
} {
  const context = projectScope(input.projectContext);
  let taskId: TaskId;
  try {
    taskId = parseTaskId(input.taskId);
  } catch {
    return invalid();
  }
  return {
    context,
    projectId: context.projectId,
    taskId,
    queueEntryId: input.queueEntryId === undefined ? randomUUID() : opaqueString(input.queueEntryId),
    restoreGeneration: input.restoreGeneration,
    eligibleAt: validDate(input.eligibleAt),
    enqueuedAt: validDate(input.enqueuedAt),
  };
}

async function persistEnqueue(
  transaction: Prisma.TransactionClient,
  prepared: ReturnType<typeof prepareEnqueue>,
): Promise<QueueEntryRecord> {
  const fence = await assertCurrentGeneration(transaction, prepared.restoreGeneration);
  assertProjectContext(prepared.context, prepared.projectId);
  const task = await transaction.task.findUnique({
    where: { projectId_taskId: { projectId: prepared.projectId, taskId: prepared.taskId } },
    select: {
      taskId: true,
      displayState: true,
      plan: { select: { approvedContractVersionId: true } },
    },
  });
  if (
    task === null ||
    task.plan === null ||
    task.displayState !== "READY"
  ) return invariant();
  const approval = await transaction.approval.findFirst({
    where: {
      projectId: prepared.projectId,
      contractVersionId: task.plan.approvedContractVersionId,
      decision: "APPROVED",
    },
    select: { approvalId: true },
  });
  if (approval === null) return invariant();
  const queueSequence = await nextSequence(transaction, prepared.projectId);
  const row = await transaction.taskQueueEntry.create({
    data: {
      queueEntryId: prepared.queueEntryId,
      projectId: prepared.projectId,
      taskId: prepared.taskId,
      queueSequence,
      status: "QUEUED",
      eligibleAt: prepared.eligibleAt,
      enqueuedAt: prepared.enqueuedAt,
      dequeuedAt: null,
      restoreGeneration: fence.generation,
    },
  });
  return mapRow(row);
}

function prepareRequeue(input: RequeueAtTailInput): {
  context: ProjectContext;
  projectId: ProjectId;
  taskId: TaskId;
  restoreGeneration: unknown;
  reason: RequeueAtTailInput["reason"];
  queueEntryId: string | null;
  requeuedAt: Date;
} {
  const context = projectScope(input.projectContext);
  let taskId: TaskId;
  try {
    taskId = parseTaskId(input.taskId);
  } catch {
    return invalid();
  }
  if (input.reason !== "BLOCKED_BEFORE_QUEUE" && input.reason !== "MANUAL_HOLD") return invalid();
  return {
    context,
    projectId: context.projectId,
    taskId,
    restoreGeneration: input.restoreGeneration,
    reason: input.reason,
    queueEntryId: input.queueEntryId === undefined ? null : opaqueString(input.queueEntryId),
    requeuedAt: validDate(input.requeuedAt),
  };
}

async function persistRequeue(
  transaction: Prisma.TransactionClient,
  prepared: ReturnType<typeof prepareRequeue>,
): Promise<QueueEntryRecord> {
  const fence = await assertCurrentGeneration(transaction, prepared.restoreGeneration);
  assertProjectContext(prepared.context, prepared.projectId);
  const task = await transaction.task.findUnique({
    where: { projectId_taskId: { projectId: prepared.projectId, taskId: prepared.taskId } },
    select: { taskId: true },
  });
  if (task === null) return invariant();
  await lockProject(transaction, prepared.projectId);
  if (prepared.queueEntryId !== null) {
    const current = await transaction.taskQueueEntry.findUnique({
      where: { projectId_queueEntryId: { projectId: prepared.projectId, queueEntryId: prepared.queueEntryId } },
      select: { queueEntryId: true, taskId: true, status: true, version: true },
    });
    if (current === null || current.taskId !== prepared.taskId || current.status !== "QUEUED") return invariant();
    await transaction.taskQueueEntry.update({
      where: { projectId_queueEntryId: { projectId: prepared.projectId, queueEntryId: prepared.queueEntryId } },
      data: { status: "REMOVED", dequeuedAt: prepared.requeuedAt, version: current.version + 1 },
    });
  }
  const latest = await transaction.taskQueueEntry.findFirst({
    where: { projectId: prepared.projectId },
    orderBy: { queueSequence: "desc" },
    select: { queueSequence: true },
  });
  const row = await transaction.taskQueueEntry.create({
    data: {
      queueEntryId: randomUUID(),
      projectId: prepared.projectId,
      taskId: prepared.taskId,
      queueSequence: (latest?.queueSequence ?? -1n) + 1n,
      status: "QUEUED",
      eligibleAt: prepared.requeuedAt,
      enqueuedAt: prepared.requeuedAt,
      dequeuedAt: null,
      restoreGeneration: fence.generation,
    },
  });
  return mapRow(row);
}

export class QueueRepository {
  private readonly runInTransaction: QueueTransactionRunner;

  constructor(
    client: PrismaClient | Prisma.TransactionClient,
    transactionRunner?: QueueTransactionRunner,
  ) {
    if (transactionRunner !== undefined) {
      this.runInTransaction = transactionRunner;
      return;
    }
    if (!("$transaction" in client)) throw new QueueRepositoryError(QUEUE_REPOSITORY_INVARIANT_CODE);
    const prismaClient = client as PrismaClient;
    this.runInTransaction = <T>(operation: (transaction: Prisma.TransactionClient) => Promise<T>) =>
      prismaClient.$transaction((transaction: Prisma.TransactionClient) => operation(transaction));
  }

  async enqueueApprovedTask(input: EnqueueApprovedTaskInput): Promise<QueueEntryRecord> {
    const prepared = prepareEnqueue(input);
    try {
      return await this.runInTransaction((transaction) => persistEnqueue(transaction, prepared));
    } catch (error: unknown) {
      if (error instanceof QueueRepositoryError || error instanceof QueueValidationError || error instanceof GenerationFenceError) throw error;
      throw new QueueRepositoryError(QUEUE_REPOSITORY_INVARIANT_CODE);
    }
  }

  async requeueAtTail(input: RequeueAtTailInput): Promise<QueueEntryRecord> {
    const prepared = prepareRequeue(input);
    try {
      return await this.runInTransaction((transaction) => persistRequeue(transaction, prepared));
    } catch (error: unknown) {
      if (error instanceof QueueRepositoryError || error instanceof QueueValidationError || error instanceof GenerationFenceError) throw error;
      throw new QueueRepositoryError(QUEUE_REPOSITORY_INVARIANT_CODE);
    }
  }

  async listQueuedEntries(input: ReadQueueEntriesInput): Promise<readonly QueueEntryRecord[]> {
    const context = projectScope(input.projectContext);
    try {
      return await this.runInTransaction(async (transaction) => {
        const rows = await transaction.taskQueueEntry.findMany({
          where: { projectId: context.projectId, status: "QUEUED" },
          orderBy: [{ enqueuedAt: "asc" }, { queueSequence: "asc" }, { taskId: "asc" }],
        });
        return Object.freeze(rows.map(mapRow));
      });
    } catch (error: unknown) {
      if (error instanceof QueueRepositoryError) throw error;
      throw new QueueRepositoryError(QUEUE_REPOSITORY_INVARIANT_CODE);
    }
  }
}

export function createQueueRepository(client: PrismaClient): QueueRepository {
  return new QueueRepository(client);
}

export function createTransactionBoundQueueRepository(
  transaction: Prisma.TransactionClient,
): QueueRepository {
  return new QueueRepository(transaction, async (operation) => operation(transaction));
}

export { QueueRepository as PrismaQueueRepository };
