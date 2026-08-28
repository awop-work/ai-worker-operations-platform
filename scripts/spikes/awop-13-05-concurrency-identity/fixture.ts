import type { PrismaClient } from "@prisma/client";
import { execute, json, nextGithubId, nextId } from "./database.js";
import { RESTORE_GENERATION, type Fixture } from "./types.js";

export async function createFixture(client: PrismaClient): Promise<Fixture> {
  const ownerUserId = nextId("owner");
  const projectId = nextId("project");
  const repositoryId = nextId("repository");
  const requestId = nextId("request");
  const contractRootId = nextId("contract-root");
  const contractVersionId = nextId("contract-version");
  const taskPlanId = nextId("task-plan");
  const taskGroupId = nextId("task-group");
  const taskIds: [string, string] = [nextId("task-a"), nextId("task-b")];
  const runnerIds: [string, string] = [nextId("runner-a"), nextId("runner-b")];
  const runnerSessionIds: [string, string] = [nextId("session-a"), nextId("session-b")];

  await client.$transaction(async (transaction) => {
    await execute(
      transaction,
      `
        INSERT INTO users (
          user_id, github_numeric_id, github_account_name, updated_at
        ) VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      `,
      ownerUserId,
      nextGithubId(),
      ownerUserId,
    );
    await execute(
      transaction,
      `
        INSERT INTO projects (
          project_id, name, created_by_user_id, updated_at
        ) VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      `,
      projectId,
      "awop-13-05 synthetic project",
      ownerUserId,
    );
    await execute(
      transaction,
      `
        INSERT INTO repositories (
          repository_id, project_id, normalized_identifier, base_branch,
          current_commit_sha, status, created_by_user_id, updated_at
        ) VALUES ($1, $2, $3, 'main', $4, 'ACTIVE', $5, CURRENT_TIMESTAMP)
      `,
      repositoryId,
      projectId,
      `awop-13-05/${repositoryId}`,
      "remote-commit-1",
      ownerUserId,
    );
    await execute(
      transaction,
      `
        INSERT INTO requests (
          request_id, project_id, requester_user_id, status, updated_at
        ) VALUES ($1, $2, $3, 'APPROVED', CURRENT_TIMESTAMP)
      `,
      requestId,
      projectId,
      ownerUserId,
    );
    await execute(
      transaction,
      `
        INSERT INTO contract_roots (
          contract_root_id, project_id, request_id, requester_user_id
        ) VALUES ($1, $2, $3, $4)
      `,
      contractRootId,
      projectId,
      requestId,
      ownerUserId,
    );
    await execute(
      transaction,
      `
        INSERT INTO contract_versions (
          contract_version_id, project_id, contract_root_id, version_number,
          goal, acceptance_criteria, scope, forbidden_scope, constraints,
          non_goals, validation_requirements, known_risks,
          human_gate_conditions, evidence_refs, content_digest, created_by_user_id
        ) VALUES (
          $1, $2, $3, 1, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb,
          $9::jsonb, $10::jsonb, $11::jsonb, $12::jsonb, $13::jsonb, $14, $15
        )
      `,
      contractVersionId,
      projectId,
      contractRootId,
      "AWOP-13-05 synthetic concurrency identity spike",
      json(["synthetic transaction evidence"]),
      json(["awop-13-05"]),
      json(["production state transitions"]),
      json(["dedicated local database only"]),
      json(["distributed coordination"]),
      json(["database integration tests"]),
      json(["local database unavailable"]),
      json([]),
      json([]),
      "sha256:awop-13-05-contract",
      ownerUserId,
    );
    await execute(
      transaction,
      `
        INSERT INTO task_plans (
          task_plan_id, project_id, request_id, approved_contract_version_id,
          revision_number, status, scope, created_by_user_id, updated_at
        ) VALUES ($1, $2, $3, $4, 1, 'READY', $5::jsonb, $6, CURRENT_TIMESTAMP)
      `,
      taskPlanId,
      projectId,
      requestId,
      contractVersionId,
      json(["synthetic transaction evidence"]),
      ownerUserId,
    );
    await execute(
      transaction,
      `
        INSERT INTO task_groups (
          task_group_id, project_id, task_plan_id, contract_version_id,
          status, updated_at
        ) VALUES ($1, $2, $3, $4, 'READY', CURRENT_TIMESTAMP)
      `,
      taskGroupId,
      projectId,
      taskPlanId,
      contractVersionId,
    );
    for (const [index, taskId] of taskIds.entries()) {
      await execute(
        transaction,
        `
          INSERT INTO tasks (
            task_id, project_id, task_plan_id, task_group_id, title,
            task_kind, display_state, scope, created_by_user_id, updated_at
          ) VALUES ($1, $2, $3, $4, $5, 'IMPLEMENT', 'READY', $6::jsonb, $7, CURRENT_TIMESTAMP)
        `,
        taskId,
        projectId,
        taskPlanId,
        taskGroupId,
        `awop-13-05 synthetic task ${index + 1}`,
        json(["synthetic"]),
        ownerUserId,
      );
    }
    for (const [index, runnerId] of runnerIds.entries()) {
      await execute(
        transaction,
        `
          INSERT INTO runners (
            runner_id, owner_user_id, display_name, platform, status, updated_at
          ) VALUES ($1, $2, $3, 'MACOS', 'AVAILABLE', CURRENT_TIMESTAMP)
        `,
        runnerId,
        ownerUserId,
        `awop-13-05 synthetic runner ${index + 1}`,
      );
      await execute(
        transaction,
        `
          INSERT INTO runner_sessions (
            runner_session_id, runner_id, restore_generation, status,
            connected_at, last_heartbeat_at
          ) VALUES ($1, $2, $3, 'CONNECTED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `,
        runnerSessionIds[index],
        runnerId,
        RESTORE_GENERATION,
      );
    }
  });

  return {
    ownerUserId,
    projectId,
    repositoryId,
    requestId,
    contractRootId,
    contractVersionId,
    taskPlanId,
    taskGroupId,
    taskIds,
    runnerIds,
    runnerSessionIds,
  };
}

const PROJECT_CHILD_TABLES = [
  "audit_events",
  "evidence",
  "artifact_metadata",
  "map_versions",
  "checkpoint_metadata",
  "execution_events",
  "operation_results",
  "command_outbox",
  "cancel_reviews",
  "blockers",
  "human_gate_decisions",
  "human_gates",
  "change_reservations",
  "executions",
  "leases",
  "claims",
  "task_queue_entries",
  "task_dependencies",
  "task_repositories",
  "tasks",
  "task_group_assignments",
  "task_groups",
  "task_plans",
  "approvals",
  "contract_repositories",
  "contract_versions",
  "contract_roots",
  "conversation_messages",
  "requests",
  "repository_runner_bindings",
  "runner_bindings",
  "runners",
  "memberships",
  "repositories",
  "projects",
] as const;

export async function deleteFixture(client: PrismaClient, fixture: Fixture): Promise<void> {
  await client.$transaction(async (transaction) => {
    for (const table of PROJECT_CHILD_TABLES) {
      if (table === "runners") {
        await execute(
          transaction,
          "DELETE FROM runner_sessions WHERE runner_id = ANY($1::text[])",
          fixture.runnerIds,
        );
        await execute(
          transaction,
          "DELETE FROM runners WHERE runner_id = ANY($1::text[])",
          fixture.runnerIds,
        );
        continue;
      }
      await execute(transaction, `DELETE FROM ${table} WHERE project_id = $1`, fixture.projectId);
    }
    await execute(transaction, "DELETE FROM users WHERE user_id = $1", fixture.ownerUserId);
  });
}
