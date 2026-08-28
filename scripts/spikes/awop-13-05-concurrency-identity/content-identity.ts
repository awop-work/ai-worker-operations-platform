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
  type ContentIdentity,
  type ContentIdentityDecision,
  type ContentIdentityField,
  type Fixture,
} from "./types.js";

export class ContentIdentityError extends Error {
  readonly code: "INVALID_CONTENT_IDENTITY";

  constructor(code: "INVALID_CONTENT_IDENTITY") {
    super(`Content identity validation failed: ${code}`);
    this.name = "ContentIdentityError";
    this.code = code;
  }
}

function validateContentIdentity(identity: unknown): ContentIdentity {
  if (typeof identity !== "object" || identity === null) {
    throw new ContentIdentityError("INVALID_CONTENT_IDENTITY");
  }
  const candidate = identity as Record<string, unknown>;
  const fields: ContentIdentityField[] = [
    "snapshotDigest",
    "commitSha",
    "remoteCommitSha",
    "mapVersionId",
    "mapSourceDigest",
  ];
  for (const field of fields) {
    if (typeof candidate[field] !== "string" || candidate[field].length === 0) {
      throw new ContentIdentityError("INVALID_CONTENT_IDENTITY");
    }
  }
  return candidate as unknown as ContentIdentity;
}

export function classifyContentIdentity(incoming: unknown, previous?: unknown): ContentIdentityDecision {
  const current = validateContentIdentity(incoming);
  if (previous === undefined || previous === null) {
    return "new";
  }
  const prior = validateContentIdentity(previous);
  const fields: ContentIdentityField[] = [
    "snapshotDigest",
    "commitSha",
    "remoteCommitSha",
    "mapVersionId",
    "mapSourceDigest",
  ];
  return fields.every((field) => current[field] === prior[field])
    ? "replay"
    : "mismatch";
}

export async function recordContentIdentity(
  client: PrismaClient,
  fixture: Fixture,
  identity: ContentIdentity,
): Promise<{ status: "accepted" | "replay" } | { status: "mismatch"; reason: "remote-content-mismatch" | "stored-content-mismatch" }> {
  validateContentIdentity(identity);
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
      fixture.taskIds[1],
    );
    if (!task) {
      throw new Error("synthetic content identity task was not found");
    }

    const [repository] = await query<{ current_commit_sha: string }>(
      transaction,
      `
        SELECT current_commit_sha
        FROM repositories
        WHERE project_id = $1 AND repository_id = $2
        FOR SHARE
      `,
      fixture.projectId,
      fixture.repositoryId,
    );
    if (!repository || repository.current_commit_sha !== identity.remoteCommitSha) {
      return { status: "mismatch", reason: "remote-content-mismatch" };
    }

    const existing = await query<{ safe_summary: unknown }>(
      transaction,
      `
        SELECT safe_summary
        FROM evidence
        WHERE project_id = $1 AND task_id = $2 AND evidence_kind = 'VALIDATION'
        ORDER BY created_at
        LIMIT 1
      `,
      fixture.projectId,
      fixture.taskIds[1],
    );
    if (existing.length === 1) {
      const summary = existing[0].safe_summary;
      const decision = classifyContentIdentity(identity, summary);
      return decision === "replay"
        ? { status: "replay" }
        : { status: "mismatch", reason: "stored-content-mismatch" };
    }

    await execute(
      transaction,
      `
        INSERT INTO map_versions (
          map_version_id, project_id, repository_id, version_number, map_kind,
          base_commit_sha, source_digest, status, created_by_runner_id,
          restore_generation, updated_at
        ) VALUES ($1, $2, $3, 1, 'REPOSITORY_CODE_GRAPH', $4, $5, 'CURRENT', $6, $7, CURRENT_TIMESTAMP)
      `,
      identity.mapVersionId,
      fixture.projectId,
      fixture.repositoryId,
      identity.commitSha,
      identity.mapSourceDigest,
      fixture.runnerIds[0],
      RESTORE_GENERATION,
    );
    await execute(
      transaction,
      `
        INSERT INTO evidence (
          evidence_id, project_id, task_id, evidence_kind, source_kind,
          content_digest, safe_summary, status, restore_generation, created_by_user_id
        ) VALUES ($1, $2, $3, 'VALIDATION', 'RUNNER', $4, $5::jsonb, 'CONFIRMED', $6, $7)
      `,
      nextId("evidence"),
      fixture.projectId,
      fixture.taskIds[1],
      identity.snapshotDigest,
      json(identity),
      RESTORE_GENERATION,
      fixture.ownerUserId,
    );
    return { status: "accepted" };
  });
}
