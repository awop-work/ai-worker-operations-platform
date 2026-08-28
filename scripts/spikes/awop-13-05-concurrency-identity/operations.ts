import type { PrismaClient } from "@prisma/client";
import {
  execute,
  json,
  nextId,
  query,
  setReadCommitted,
} from "./database.js";
import {
  RESTORE_GENERATION,
  type Barrier,
  type EventAttempt,
  type EventInput,
  type Fixture,
  type OperationAttempt,
  type OperationInput,
} from "./types.js";

export async function acceptOperation(
  client: PrismaClient,
  fixture: Fixture,
  input: OperationInput,
  barrier?: Barrier,
): Promise<OperationAttempt> {
  await barrier?.wait();
  return client.$transaction(async (transaction) => {
    await setReadCommitted(transaction);
    const commandId = nextId("command");
    const inserted = await query<{ command_id: string }>(
      transaction,
      `
        INSERT INTO command_outbox (
          command_id, operation_id, project_id, task_id, execution_id,
          runner_session_id, restore_generation, command_kind, schema_version,
          payload_digest, safe_parameters, sequence, status
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, 'OTHER', 1, $8, $9::jsonb, 0, 'PENDING'
        )
        -- Operation and execution sequence are both unique identities. A
        -- concurrent retry may conflict with either one, so let PostgreSQL
        -- suppress both and reconcile from the stored operation row below.
        ON CONFLICT DO NOTHING
        RETURNING command_id
      `,
      commandId,
      input.operationId,
      fixture.projectId,
      fixture.taskIds[0],
      input.executionId,
      fixture.runnerSessionIds[0],
      RESTORE_GENERATION,
      input.payloadDigest,
      json({ kind: "synthetic" }),
    );
    if (inserted.length === 1) {
      return { status: "accepted", commandId: inserted[0].command_id };
    }

    const existing = await query<{ command_id: string; payload_digest: string }>(
      transaction,
      `
        SELECT command_id, payload_digest
        FROM command_outbox
        WHERE project_id = $1 AND operation_id = $2
        FOR UPDATE
      `,
      fixture.projectId,
      input.operationId,
    );
    if (existing.length !== 1) {
      const [sequenceConflict] = await query<{ command_id: string }>(
        transaction,
        `
          SELECT command_id
          FROM command_outbox
          WHERE project_id = $1 AND execution_id = $2 AND sequence = 0
          FOR UPDATE
        `,
        fixture.projectId,
        input.executionId,
      );
      return sequenceConflict
        ? { status: "rejected", reason: "execution-sequence-conflict" }
        : { status: "rejected", reason: "command-identity-conflict" };
    }
    return existing[0].payload_digest === input.payloadDigest
      ? { status: "replay", commandId: existing[0].command_id }
      : { status: "mismatch", reason: "operation-payload-mismatch" };
  });
}

export async function createExecution(
  client: PrismaClient,
  fixture: Fixture,
  claimId: string,
  runnerId: string,
  runnerSessionId: string,
): Promise<string> {
  const executionId = nextId("execution");
  await execute(
    client,
    `
      INSERT INTO executions (
        execution_id, project_id, task_id, claim_id, contract_version_id,
        runner_id, runner_session_id, restore_generation, attempt_number,
        status, internal_stage, started_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 1, 'RUNNING', 'IMPLEMENTING', CURRENT_TIMESTAMP)
    `,
    executionId,
    fixture.projectId,
    fixture.taskIds[0],
    claimId,
    fixture.contractVersionId,
    runnerId,
    runnerSessionId,
    RESTORE_GENERATION,
  );
  return executionId;
}

export async function acceptEvent(
  client: PrismaClient,
  fixture: Fixture,
  input: EventInput,
): Promise<EventAttempt> {
  return client.$transaction(async (transaction) => {
    await setReadCommitted(transaction);
    const [task] = await query<{ display_state: string }>(
      transaction,
      `
        SELECT display_state
        FROM tasks
        WHERE project_id = $1 AND task_id = $2
        FOR UPDATE
      `,
      fixture.projectId,
      fixture.taskIds[0],
    );
    if (!task) {
      throw new Error("synthetic event task was not found");
    }

    const existing = await query<{
      event_sequence: bigint;
      event_kind: string;
      operation_id: string;
      payload_digest: string;
    }>(
      transaction,
      `
        SELECT event_sequence, event_kind, operation_id, payload_digest
        FROM execution_events
        WHERE project_id = $1 AND execution_id = $2 AND event_sequence = $3
      `,
      fixture.projectId,
      input.executionId,
      BigInt(input.sequence),
    );
    if (existing.length === 1) {
      if (
        existing[0].event_kind === input.eventKind &&
        existing[0].operation_id === input.operationId &&
        existing[0].payload_digest === input.payloadDigest
      ) {
        return { status: "replay" };
      }
      return { status: "rejected", reason: "stale-event" };
    }

    const [lastEvent] = await query<{ sequence: string | null }>(
      transaction,
      `
        SELECT MAX(event_sequence)::text AS sequence
        FROM execution_events
        WHERE project_id = $1 AND execution_id = $2
      `,
      fixture.projectId,
      input.executionId,
    );
    const expectedSequence = lastEvent.sequence === null ? 0n : BigInt(lastEvent.sequence) + 1n;
    if (BigInt(input.sequence) !== expectedSequence) {
      return { status: "rejected", reason: "out-of-order-event" };
    }
    if (task.display_state === "DONE") {
      return { status: "rejected", reason: "done-task-event" };
    }

    await execute(
      transaction,
      `
        INSERT INTO execution_events (
          execution_event_id, project_id, execution_id, event_sequence,
          event_kind, operation_id, restore_generation, payload_digest,
          safe_summary, occurred_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, CURRENT_TIMESTAMP)
      `,
      nextId("event"),
      fixture.projectId,
      input.executionId,
      BigInt(input.sequence),
      input.eventKind,
      input.operationId,
      RESTORE_GENERATION,
      input.payloadDigest,
      json({ kind: input.eventKind }),
    );

    // Execution Events persist SUCCEEDED; the business-facing Task display state is DONE.
    if (input.eventKind === "SUCCEEDED") {
      await execute(
        transaction,
        `
          UPDATE tasks
          SET display_state = 'DONE', completed_at = CURRENT_TIMESTAMP, version = version + 1
          WHERE project_id = $1 AND task_id = $2 AND display_state <> 'DONE'
        `,
        fixture.projectId,
        fixture.taskIds[0],
      );
      await execute(
        transaction,
        `
          UPDATE executions
          SET status = 'SUCCEEDED', finished_at = CURRENT_TIMESTAMP, version = version + 1
          WHERE project_id = $1 AND execution_id = $2 AND status <> 'SUCCEEDED'
        `,
        fixture.projectId,
        input.executionId,
      );
    }
    return { status: "accepted" };
  });
}
