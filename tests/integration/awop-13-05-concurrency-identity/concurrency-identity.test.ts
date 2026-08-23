import assert from "node:assert/strict";
import { after, before, test } from "node:test";

const operationIdentity = await import(
  new URL("../../../../../dist/shared/operation-identity.js", import.meta.url).href,
) as typeof import("../../../src/shared/operation-identity.js");
const { computePayloadDigest, validateOperationIdentity } = operationIdentity;
import {
  acceptEvent,
  acceptOperation,
  acquireLease,
  assertCurrentRestoreGeneration,
  claimTask,
  claimTaskGroup,
  classifyContentIdentity,
  createBarrier,
  createExecution,
  createFixture,
  createPrismaClient,
  deleteFixture,
  execute,
  integrationEnabled,
  query,
  recordContentIdentity,
  testDatabaseUrl,
} from "../../../scripts/spikes/awop-13-05-concurrency-identity/index.js";
import type { Fixture } from "../../../scripts/spikes/awop-13-05-concurrency-identity/index.js";
import type { PrismaClient } from "@prisma/client";

let primaryPrisma!: PrismaClient;
let secondaryPrisma!: PrismaClient;

async function withFixture(work: (fixture: Fixture) => Promise<void>): Promise<void> {
  assert.ok(primaryPrisma);
  const fixture = await createFixture(primaryPrisma);
  try {
    return await work(fixture);
  } finally {
    await deleteFixture(primaryPrisma, fixture);
  }
}

async function digest(payload: unknown): Promise<string> {
  return computePayloadDigest(payload);
}

before(async () => {
  if (!integrationEnabled) {
    return;
  }

  assert.ok(testDatabaseUrl, "TEST_DATABASE_URL is required for database integration tests.");
  primaryPrisma = createPrismaClient(testDatabaseUrl);
  secondaryPrisma = createPrismaClient(testDatabaseUrl);
  await Promise.all([primaryPrisma.$connect(), secondaryPrisma.$connect()]);
  await assertCurrentRestoreGeneration(primaryPrisma);
});

after(async () => {
  await Promise.all([
    primaryPrisma?.$disconnect(),
    secondaryPrisma?.$disconnect(),
  ]);
});

test(
  "concurrent Claim and Lease transactions keep one Claim, Reservation, and Lease",
  { skip: !integrationEnabled },
  async () => {
    await withFixture(async (fixture) => {
      const claimBarrier = createBarrier(2);
      const claimAttempts = await Promise.all([
        claimTask(
          primaryPrisma,
          fixture,
          fixture.taskIds[0],
          fixture.runnerIds[0],
          claimBarrier,
        ),
        claimTask(
          secondaryPrisma,
          fixture,
          fixture.taskIds[0],
          fixture.runnerIds[1],
          claimBarrier,
        ),
      ]);

      assert.deepEqual(
        claimAttempts.map(({ status }) => status).sort(),
        ["claimed", "rejected"],
      );
      const winner = claimAttempts.find(
        (attempt): attempt is Extract<typeof claimAttempts[number], { status: "claimed" }> => attempt.status === "claimed",
      );
      assert.ok(winner);

      const leaseBarrier = createBarrier(2);
      const leaseAttempts = await Promise.all([
        acquireLease(
          primaryPrisma,
          fixture,
          fixture.taskIds[0],
          winner.claimId,
          fixture.runnerIds[0],
          fixture.runnerSessionIds[0],
          leaseBarrier,
        ),
        acquireLease(
          secondaryPrisma,
          fixture,
          fixture.taskIds[0],
          winner.claimId,
          fixture.runnerIds[0],
          fixture.runnerSessionIds[0],
          leaseBarrier,
        ),
      ]);
      assert.deepEqual(
        leaseAttempts.map(({ status }) => status).sort(),
        ["leased", "rejected"],
      );

      const [claimCount] = await query(
        primaryPrisma,
        "SELECT COUNT(*)::int AS count FROM claims WHERE project_id = $1 AND task_id = $2 AND status = 'ACTIVE'",
        fixture.projectId,
        fixture.taskIds[0],
      );
      const [reservationCount] = await query(
        primaryPrisma,
        "SELECT COUNT(*)::int AS count FROM change_reservations WHERE project_id = $1 AND task_id = $2 AND status = 'HELD'",
        fixture.projectId,
        fixture.taskIds[0],
      );
      const [leaseCount] = await query(
        primaryPrisma,
        "SELECT COUNT(*)::int AS count FROM leases WHERE project_id = $1 AND task_id = $2 AND status = 'HELD'",
        fixture.projectId,
        fixture.taskIds[0],
      );
      assert.equal(claimCount.count, 1);
      assert.equal(reservationCount.count, 1);
      assert.equal(leaseCount.count, 1);
    });
  },
);

test(
  "concurrent Task Group transactions reserve all children or none",
  { skip: !integrationEnabled },
  async () => {
    await withFixture(async (fixture) => {
      const groupBarrier = createBarrier(2);
      const attempts = await Promise.all([
        claimTaskGroup(
          primaryPrisma,
          fixture,
          fixture.runnerIds[0],
          groupBarrier,
        ),
        claimTaskGroup(
          secondaryPrisma,
          fixture,
          fixture.runnerIds[1],
          groupBarrier,
        ),
      ]);
      assert.deepEqual(
        attempts.map(({ status }) => status).sort(),
        ["claimed", "rejected"],
      );

      const [assignmentCount] = await query(
        primaryPrisma,
        "SELECT COUNT(*)::int AS count FROM task_group_assignments WHERE project_id = $1 AND task_group_id = $2 AND status = 'RESERVED'",
        fixture.projectId,
        fixture.taskGroupId,
      );
      const [claimCount] = await query(
        primaryPrisma,
        "SELECT COUNT(*)::int AS count FROM claims WHERE project_id = $1 AND task_id = ANY($2::text[]) AND status = 'ACTIVE'",
        fixture.projectId,
        fixture.taskIds,
      );
      const [reservationCount] = await query(
        primaryPrisma,
        "SELECT COUNT(*)::int AS count FROM change_reservations WHERE project_id = $1 AND task_id = ANY($2::text[]) AND status = 'HELD'",
        fixture.projectId,
        fixture.taskIds,
      );
      assert.equal(assignmentCount.count, 1);
      assert.equal(claimCount.count, fixture.taskIds.length);
      assert.equal(reservationCount.count, fixture.taskIds.length);
    });
  },
);

test(
  "Operation Identity is idempotent and SUCCEEDED Events map to Task display DONE",
  { skip: !integrationEnabled },
  async () => {
    await withFixture(async (fixture) => {
      const claim = await claimTask(
        primaryPrisma,
        fixture,
        fixture.taskIds[0],
        fixture.runnerIds[0],
        createBarrier(1),
      );
      assert.equal(claim.status, "claimed");
      const executionId = await createExecution(
        primaryPrisma,
        fixture,
        claim.claimId,
        fixture.runnerIds[0],
        fixture.runnerSessionIds[0],
      );
      const operationId = `operation-${fixture.projectId}`;
      const payload = { action: "synthetic-command", value: "same" };
      const payloadDigest = await digest(payload);
      const envelope = {
        schemaVersion: 1,
        operationId,
        payloadDigest,
        restoreGeneration: 0,
        payload,
      };
      assert.equal(
        await validateOperationIdentity(envelope, { currentRestoreGeneration: 0 }),
        "new",
      );

      const operationBarrier = createBarrier(2);
      const operationAttempts = await Promise.all([
        acceptOperation(
          primaryPrisma,
          fixture,
          { operationId, payloadDigest, executionId },
          operationBarrier,
        ),
        acceptOperation(
          secondaryPrisma,
          fixture,
          { operationId, payloadDigest, executionId },
          operationBarrier,
        ),
      ]);
      assert.deepEqual(
        operationAttempts.map(({ status }) => status).sort(),
        ["accepted", "replay"],
      );

      const changedDigest = await digest({ action: "synthetic-command", value: "changed" });
      const mismatch = await acceptOperation(
        primaryPrisma,
        fixture,
        { operationId, payloadDigest: changedDigest, executionId },
      );
      assert.deepEqual(mismatch, {
        status: "mismatch",
        reason: "operation-payload-mismatch",
      });

      const sequenceConflict = await acceptOperation(
        primaryPrisma,
        fixture,
        {
          operationId: `${operationId}-sequence-conflict`,
          payloadDigest,
          executionId,
        },
      );
      assert.deepEqual(sequenceConflict, {
        status: "rejected",
        reason: "execution-sequence-conflict",
      });

      const [commandCount] = await query(
        primaryPrisma,
        "SELECT COUNT(*)::int AS count FROM command_outbox WHERE project_id = $1 AND operation_id = $2",
        fixture.projectId,
        operationId,
      );
      assert.equal(commandCount.count, 1);

      await execute(
        primaryPrisma,
        "UPDATE tasks SET display_state = 'IN_PROGRESS' WHERE project_id = $1 AND task_id = $2",
        fixture.projectId,
        fixture.taskIds[0],
      );
      const progressPayloadDigest = await digest({ event: "progress" });
      const donePayloadDigest = await digest({ event: "done" });
      const reverse = await acceptEvent(primaryPrisma, fixture, {
        executionId,
        operationId,
        sequence: 1,
        eventKind: "SUCCEEDED",
        payloadDigest: donePayloadDigest,
      });
      assert.deepEqual(reverse, {
        status: "rejected",
        reason: "out-of-order-event",
      });
      const [beforeDone] = await query(
        primaryPrisma,
        "SELECT display_state FROM tasks WHERE project_id = $1 AND task_id = $2",
        fixture.projectId,
        fixture.taskIds[0],
      );
      assert.equal(beforeDone.display_state, "IN_PROGRESS");

      assert.deepEqual(
        await acceptEvent(primaryPrisma, fixture, {
          executionId,
          operationId,
          sequence: 0,
          eventKind: "PROGRESS",
          payloadDigest: progressPayloadDigest,
        }),
        { status: "accepted" },
      );
      assert.deepEqual(
        await acceptEvent(primaryPrisma, fixture, {
          executionId,
          operationId,
          sequence: 0,
          eventKind: "SUCCEEDED",
          payloadDigest: progressPayloadDigest,
        }),
        { status: "rejected", reason: "stale-event" },
      );
      const [afterEventKindMismatch] = await query(
        primaryPrisma,
        "SELECT display_state FROM tasks WHERE project_id = $1 AND task_id = $2",
        fixture.projectId,
        fixture.taskIds[0],
      );
      assert.equal(afterEventKindMismatch.display_state, "IN_PROGRESS");
      assert.deepEqual(
        await acceptEvent(primaryPrisma, fixture, {
          executionId,
          operationId,
          sequence: 1,
          eventKind: "SUCCEEDED",
          payloadDigest: donePayloadDigest,
        }),
        { status: "accepted" },
      );
      assert.deepEqual(
        await acceptEvent(primaryPrisma, fixture, {
          executionId,
          operationId,
          sequence: 1,
          eventKind: "SUCCEEDED",
          payloadDigest: donePayloadDigest,
        }),
        { status: "replay" },
      );
      const staleDigest = await digest({ event: "stale" });
      assert.deepEqual(
        await acceptEvent(primaryPrisma, fixture, {
          executionId,
          operationId,
          sequence: 0,
          eventKind: "PROGRESS",
          payloadDigest: staleDigest,
        }),
        { status: "rejected", reason: "stale-event" },
      );

      const [eventCount] = await query(
        primaryPrisma,
        "SELECT COUNT(*)::int AS count FROM execution_events WHERE project_id = $1 AND execution_id = $2",
        fixture.projectId,
        executionId,
      );
      const eventKinds = await query(
        primaryPrisma,
        "SELECT event_kind FROM execution_events WHERE project_id = $1 AND execution_id = $2 ORDER BY event_sequence",
        fixture.projectId,
        executionId,
      );
      const [afterDone] = await query(
        primaryPrisma,
        "SELECT display_state FROM tasks WHERE project_id = $1 AND task_id = $2",
        fixture.projectId,
        fixture.taskIds[0],
      );
      assert.equal(eventCount.count, 2);
      assert.deepEqual(
        eventKinds.map(({ event_kind: eventKind }) => eventKind),
        ["PROGRESS", "SUCCEEDED"],
      );
      assert.equal(afterDone.display_state, "DONE");
    });
  },
);

test(
  "Snapshot, Commit, Remote, and Map identity accept, replay, and reject mismatches",
  { skip: !integrationEnabled },
  async () => {
    await withFixture(async (fixture) => {
      const identity = {
        snapshotDigest: "snapshot-1",
        commitSha: "commit-1",
        remoteCommitSha: "remote-commit-1",
        mapVersionId: `map-${fixture.projectId}`,
        mapSourceDigest: "map-source-1",
      };
      assert.equal(classifyContentIdentity(identity), "new");

      const concurrentResults = await Promise.all([
        recordContentIdentity(primaryPrisma, fixture, identity),
        recordContentIdentity(secondaryPrisma, fixture, identity),
      ]);
      assert.deepEqual(
        concurrentResults.map(({ status }) => status).sort(),
        ["accepted", "replay"],
      );
      assert.equal(classifyContentIdentity(identity, identity), "replay");

      const commitMismatch = {
        ...identity,
        commitSha: "commit-2",
      };
      assert.equal(classifyContentIdentity(commitMismatch, identity), "mismatch");
      assert.deepEqual(
        await recordContentIdentity(primaryPrisma, fixture, commitMismatch),
        { status: "mismatch", reason: "stored-content-mismatch" },
      );
      assert.deepEqual(
        await recordContentIdentity(primaryPrisma, fixture, {
          ...identity,
          remoteCommitSha: "remote-commit-2",
        }),
        { status: "mismatch", reason: "remote-content-mismatch" },
      );

      const [mapCount] = await query(
        primaryPrisma,
        "SELECT COUNT(*)::int AS count FROM map_versions WHERE project_id = $1 AND repository_id = $2 AND status = 'CURRENT'",
        fixture.projectId,
        fixture.repositoryId,
      );
      const [evidenceCount] = await query(
        primaryPrisma,
        "SELECT COUNT(*)::int AS count FROM evidence WHERE project_id = $1 AND task_id = $2 AND evidence_kind = 'VALIDATION'",
        fixture.projectId,
        fixture.taskIds[1],
      );
      assert.equal(mapCount.count, 1);
      assert.equal(evidenceCount.count, 1);
    });
  },
);
