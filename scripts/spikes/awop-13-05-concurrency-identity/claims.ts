import type { PrismaClient } from "@prisma/client";
import {
  execute,
  json,
  nextId,
  query,
  setReadCommitted,
} from "./database.js";
import {
  ACTIVE_CLAIM_STATUSES,
  RESTORE_GENERATION,
  type Barrier,
  type ClaimAttempt,
  type Fixture,
  type GroupClaimAttempt,
  type LeaseAttempt,
} from "./types.js";

export async function claimTask(
  client: PrismaClient,
  fixture: Fixture,
  taskId: string,
  runnerId: string,
  barrier: Barrier,
): Promise<ClaimAttempt> {
  await barrier.wait();
  return client.$transaction(async (transaction) => {
    await setReadCommitted(transaction);
    const [task] = await query<{ task_id: string; display_state: string }>(
      transaction,
      `
        SELECT task_id, display_state
        FROM tasks
        WHERE project_id = $1 AND task_id = $2
        FOR UPDATE
      `,
      fixture.projectId,
      taskId,
    );
    if (!task) {
      throw new Error("synthetic claim task was not found");
    }

    const existing = await query<{ claim_id: string }>(
      transaction,
      `
        SELECT claim_id
        FROM claims
        WHERE project_id = $1 AND task_id = $2 AND status = ANY($3::text[])
        LIMIT 1
      `,
      fixture.projectId,
      taskId,
      ACTIVE_CLAIM_STATUSES,
    );
    if (existing.length > 0) {
      return { status: "rejected", reason: "claim-exists" };
    }

    const claimId = nextId("claim");
    const reservationId = nextId("reservation");
    await execute(
      transaction,
      `
        INSERT INTO claims (
          claim_id, project_id, task_id, assignee_user_id, runner_id, status,
          restore_generation, claimed_at
        ) VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6, CURRENT_TIMESTAMP)
      `,
      claimId,
      fixture.projectId,
      taskId,
      fixture.ownerUserId,
      runnerId,
      RESTORE_GENERATION,
    );
    await execute(
      transaction,
      `
        INSERT INTO change_reservations (
          change_reservation_id, project_id, task_id, claim_id, repository_id,
          reservation_kind, range, base_commit_sha, status
        ) VALUES ($1, $2, $3, $4, $5, 'WRITE', $6::jsonb, 'commit-0', 'HELD')
      `,
      reservationId,
      fixture.projectId,
      taskId,
      claimId,
      fixture.repositoryId,
      json([{ path: "synthetic" }]),
    );
    await execute(transaction, "SELECT pg_sleep(0.05)");
    return { status: "claimed", claimId, reservationId };
  });
}

export async function claimTaskGroup(
  client: PrismaClient,
  fixture: Fixture,
  runnerId: string,
  barrier: Barrier,
): Promise<GroupClaimAttempt> {
  await barrier.wait();
  return client.$transaction(async (transaction) => {
    await setReadCommitted(transaction);
    const [group] = await query<{ task_group_id: string }>(
      transaction,
      `
        SELECT task_group_id
        FROM task_groups
        WHERE project_id = $1 AND task_group_id = $2
        FOR UPDATE
      `,
      fixture.projectId,
      fixture.taskGroupId,
    );
    if (!group) {
      throw new Error("synthetic task group was not found");
    }

    const tasks = await query<{ task_id: string }>(
      transaction,
      `
        SELECT task_id
        FROM tasks
        WHERE project_id = $1 AND task_group_id = $2
        ORDER BY task_id
        FOR UPDATE
      `,
      fixture.projectId,
      fixture.taskGroupId,
    );
    if (tasks.length !== fixture.taskIds.length) {
      throw new Error("synthetic task group fixture is incomplete");
    }

    const assignment = await query<{ task_group_assignment_id: string }>(
      transaction,
      `
        SELECT task_group_assignment_id
        FROM task_group_assignments
        WHERE project_id = $1 AND task_group_id = $2 AND status = 'RESERVED'
        LIMIT 1
      `,
      fixture.projectId,
      fixture.taskGroupId,
    );
    const activeClaims = await query<{ task_id: string }>(
      transaction,
      `
        SELECT task_id
        FROM claims
        WHERE project_id = $1
          AND task_id = ANY($2::text[])
          AND status = ANY($3::text[])
      `,
      fixture.projectId,
      fixture.taskIds,
      ACTIVE_CLAIM_STATUSES,
    );
    if (assignment.length > 0 || activeClaims.length > 0) {
      return { status: "rejected", reason: "group-reserved" };
    }

    const assignmentId = nextId("group-assignment");
    await execute(
      transaction,
      `
        INSERT INTO task_group_assignments (
          task_group_assignment_id, project_id, task_group_id,
          assignee_user_id, status, reserved_at
        ) VALUES ($1, $2, $3, $4, 'RESERVED', CURRENT_TIMESTAMP)
      `,
      assignmentId,
      fixture.projectId,
      fixture.taskGroupId,
      fixture.ownerUserId,
    );

    const claims = [];
    for (const task of tasks) {
      const claimId = nextId("group-claim");
      const reservationId = nextId("group-reservation");
      await execute(
        transaction,
        `
          INSERT INTO claims (
            claim_id, project_id, task_id, assignee_user_id, runner_id, status,
            restore_generation, claimed_at
          ) VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6, CURRENT_TIMESTAMP)
        `,
        claimId,
        fixture.projectId,
        task.task_id,
        fixture.ownerUserId,
        runnerId,
        RESTORE_GENERATION,
      );
      await execute(
        transaction,
        `
          INSERT INTO change_reservations (
            change_reservation_id, project_id, task_id, claim_id, repository_id,
            reservation_kind, range, base_commit_sha, status
          ) VALUES ($1, $2, $3, $4, $5, 'WRITE', $6::jsonb, 'commit-0', 'HELD')
        `,
        reservationId,
        fixture.projectId,
        task.task_id,
        claimId,
        fixture.repositoryId,
        json([{ path: "synthetic" }]),
      );
      claims.push({ taskId: task.task_id, claimId, reservationId });
    }
    await execute(transaction, "SELECT pg_sleep(0.05)");
    return { status: "claimed", assignmentId, claims };
  });
}

export async function acquireLease(
  client: PrismaClient,
  fixture: Fixture,
  taskId: string,
  claimId: string,
  runnerId: string,
  runnerSessionId: string,
  barrier: Barrier,
): Promise<LeaseAttempt> {
  await barrier.wait();
  return client.$transaction(async (transaction) => {
    await setReadCommitted(transaction);
    const [task] = await query<{ task_id: string }>(
      transaction,
      `
        SELECT task_id
        FROM tasks
        WHERE project_id = $1 AND task_id = $2
        FOR UPDATE
      `,
      fixture.projectId,
      taskId,
    );
    if (!task) {
      throw new Error("synthetic lease task was not found");
    }

    const held = await query<{ lease_id: string }>(
      transaction,
      `
        SELECT lease_id
        FROM leases
        WHERE project_id = $1 AND task_id = $2 AND status = 'HELD'
        LIMIT 1
      `,
      fixture.projectId,
      taskId,
    );
    if (held.length > 0) {
      return { status: "rejected", reason: "lease-held" };
    }

    const claim = await query<{ claim_id: string }>(
      transaction,
      `
        SELECT claim_id
        FROM claims
        WHERE project_id = $1 AND claim_id = $2 AND task_id = $3 AND status = 'ACTIVE'
      `,
      fixture.projectId,
      claimId,
      taskId,
    );
    if (claim.length !== 1) {
      return { status: "rejected", reason: "claim-not-active" };
    }

    const leaseId = nextId("lease");
    await execute(
      transaction,
      `
        INSERT INTO leases (
          lease_id, project_id, task_id, claim_id, runner_id, runner_session_id,
          restore_generation, status, acquired_at, renewed_at, expires_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, 'HELD', CURRENT_TIMESTAMP,
          CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '1 minute'
        )
      `,
      leaseId,
      fixture.projectId,
      taskId,
      claimId,
      runnerId,
      runnerSessionId,
      RESTORE_GENERATION,
    );
    await execute(transaction, "SELECT pg_sleep(0.05)");
    return { status: "leased", leaseId };
  });
}
