import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma, PrismaClient } from "@prisma/client";

import {
  createInviteAuditAppendPort,
  AuditEventStore,
  AUDIT_EVENT_STORE_WRITE_CODE,
} from "@/src/control-server/persistence/audit-event-store.js";
import type {
  AuditEventAppendInput,
  InviteAuditAppendInput,
} from "@/src/control-server/audit/audit-event-contract.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const projectContext = createProjectContext("project-a");
const payloadDigest = `sha256:${"b".repeat(64)}`;

function appendInput(
  overrides: Record<string, unknown> = {},
): AuditEventAppendInput {
  return {
    auditEventId: "audit-a",
    projectContext,
    actorKind: "SYSTEM",
    actorId: "control-server",
    subjectKind: "PROJECT",
    subjectId: "project-a",
    eventKind: "STATE_CHANGE",
    outcome: "ACCEPTED",
    payloadDigest,
    safeMetadata: { operation: "append" },
    restoreGeneration: 0,
    createdAt: new Date("2026-08-31T01:00:00.000Z"),
    ...overrides,
  };
}

function inviteInput(
  overrides: Record<string, unknown> = {},
): InviteAuditAppendInput {
  return {
    auditEventId: "invite-audit-a",
    projectContext,
    actorKind: "USER",
    actorId: "user-a",
    inviteId: "invite-a",
    eventKind: "INVITE_ISSUED",
    outcome: "ACCEPTED",
    payloadDigest,
    safeMetadata: { role: "MEMBER" },
    restoreGeneration: 0,
    createdAt: new Date("2026-08-31T01:00:00.000Z"),
    ...overrides,
  };
}

class FakeTransaction {
  readonly rows: Prisma.AuditEventUncheckedCreateInput[] = [];
  projectLockCount = 0;
  readonly project = {
    findUnique: async (): Promise<{ projectId: string }> => ({
      projectId: "project-a",
    }),
  };
  readonly auditEvent = {
    findFirst: async (args: {
      where: { projectId: string };
      orderBy: { sequence: "desc" };
      select: { sequence: true };
    }): Promise<{ sequence: bigint } | null> => {
      const matching = this.rows
        .filter((row) => row.projectId === args.where.projectId)
        .sort((left, right) => {
          const leftSequence = BigInt(left.sequence);
          const rightSequence = BigInt(right.sequence);
          return leftSequence < rightSequence ? 1 : -1;
        });
      const latest = matching[0];
      return latest === undefined
        ? null
        : { sequence: BigInt(latest.sequence) };
    },
    create: async (args: {
      data: Prisma.AuditEventUncheckedCreateInput;
    }): Promise<Prisma.AuditEventUncheckedCreateInput> => {
      this.rows.push(args.data);
      return args.data;
    },
  };

  async $queryRaw<T>(_query: unknown): Promise<T> {
    void _query;
    this.projectLockCount += 1;
    return [{ project_id: "project-a" }] as T;
  }

  asTransaction(): Prisma.TransactionClient {
    return this as unknown as Prisma.TransactionClient;
  }
}

function fakeClient(): PrismaClient {
  return {
    $transaction: async () => {
      throw new Error("the store must not start a transaction");
    },
  } as unknown as PrismaClient;
}

test("append allocates a per-Project sequence on the caller transaction", async () => {
  const database = new FakeTransaction();
  const store = new AuditEventStore(fakeClient());

  const first = await store.append(
    database.asTransaction(),
    appendInput({ auditEventId: "audit-first" }),
  );
  const second = await store.append(
    database.asTransaction(),
    appendInput({ auditEventId: "audit-second" }),
  );

  assert.equal(first.sequence, 0n);
  assert.equal(second.sequence, 1n);
  assert.equal(database.projectLockCount, 2);
  assert.deepEqual(
    database.rows.map((row) => row.auditEventId),
    ["audit-first", "audit-second"],
  );
  assert.equal(Object.isFrozen(first), true);
  assert.equal("$transaction" in store, false);
});

test("the store accepts the Invite narrow port and does not allow OTHER substitution", async () => {
  const database = new FakeTransaction();
  const store = new AuditEventStore(fakeClient());
  const port = createInviteAuditAppendPort(store);

  const event = await port.append(
    database.asTransaction(),
    inviteInput(),
  );
  assert.equal(event.subjectKind, "INVITE");
  assert.equal(event.subjectId, "invite-a");
  assert.equal(event.eventKind, "INVITE_ISSUED");

  await assert.rejects(
    () =>
      port.append(
        database.asTransaction(),
        inviteInput({ eventKind: "OTHER" }),
      ),
    (error: unknown) => {
      assert.equal(
        error instanceof Error && "code" in error
          ? error.code
          : undefined,
        "AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION",
      );
      return true;
    },
  );
  assert.equal(database.rows.length, 1);
});

test("B-04 deletion success keeps only safe post-body-delete metadata", async () => {
  const database = new FakeTransaction();
  const store = new AuditEventStore(fakeClient());
  const metadata = {
    artifactId: "artifact-a",
    artifactKind: "SCREENSHOT",
    byteSize: 64,
    contentDigest: payloadDigest,
    createdByUserId: "user-a",
    createdAt: "2026-08-30T00:00:00.000Z",
    bodyState: "DELETED",
    deletedAt: "2026-08-31T00:00:00.000Z",
    deletionReason: "RETENTION_EXPIRED",
  };

  const event = await store.append(
    database.asTransaction(),
    appendInput({
      auditEventId: "artifact-audit",
      subjectKind: "ARTIFACT",
      subjectId: "artifact-a",
      eventKind: "ARTIFACT_DELETION_SUCCEEDED",
      safeMetadata: metadata,
    }),
  );
  assert.deepEqual(event.safeMetadata, metadata);
  assert.equal("payload" in event, false);
  assert.deepEqual(database.rows[0]?.safeMetadata, metadata);
});

test("database write failures are stable and do not echo database details", async () => {
  const database = new FakeTransaction();
  database.auditEvent.create = async () => {
    throw new Error("secret-token-and-raw-payload");
  };
  const store = new AuditEventStore(fakeClient());

  await assert.rejects(
    () => store.append(database.asTransaction(), appendInput()),
    (error: unknown) => {
      assert.equal(error instanceof Error, true);
      assert.equal(
        error instanceof Error && "code" in error
          ? error.code
          : undefined,
        AUDIT_EVENT_STORE_WRITE_CODE,
      );
      assert.equal(
        error instanceof Error && error.message.includes("secret-token"),
        false,
      );
      return true;
    },
  );
});
