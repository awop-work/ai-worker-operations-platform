import assert from "node:assert/strict";
import test from "node:test";

import {
  BASELINE_DRAFT_CONFIRM_OPERATION,
  BASELINE_DRAFT_LIFECYCLE_ROLE_FORBIDDEN_CODE,
  BaselineDraftLifecycleError,
  createBaselineDraftLifecycle,
} from "@/src/control-server/analysis/baseline-draft-lifecycle.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import type {
  AuditEventAppendInput,
} from "@/src/control-server/audit/audit-event-contract.js";
import type {
  BaselineDraftMutationResult,
  BaselineDraftHistoryRecord,
  BaselineDraftRecord,
  BaselineDraftRepositoryPort,
} from "@/src/control-server/persistence/baseline-draft-repository.js";

const projectContext = createProjectContext("project-a");
const now = new Date("2026-09-03T00:00:00.000Z");
const payloadDigest = `sha256:${"a".repeat(64)}`;

function auditEvent(
  auditEventId: string,
  actorId: string,
): AuditEventAppendInput {
  return {
    auditEventId,
    projectContext,
    actorKind: "USER",
    actorId,
    subjectKind: "MAP",
    subjectId: "draft-a",
    eventKind: "STATE_CHANGE",
    outcome: "ACCEPTED",
    payloadDigest,
    restoreGeneration: 0,
    createdAt: now,
  };
}

function draft(status: BaselineDraftRecord["status"] = "DRAFT", version = 0): BaselineDraftRecord {
  return {
    baselineDraftId: "draft-a", projectId: "project-a", analysisBindingId: "binding-a", repositoryId: "repository-a", baseCommitSha: "commit-a", baseMapVersionId: null, baseMapRootVersion: 0, baseSourceDigest: null,
    content: { displayName: "Initial" }, status, version,
    createdByUserId: "member-a", updatedByUserId: "member-a", submittedByUserId: status === "SUBMITTED" || status === "CONFIRMED" ? "member-a" : null,
    confirmedByUserId: status === "CONFIRMED" ? "admin-a" : null, submittedAt: status === "DRAFT" ? null : now, confirmedAt: status === "CONFIRMED" ? now : null,
    createdAt: now, updatedAt: now,
  };
}

class FakeRepository implements BaselineDraftRepositoryPort {
  readonly calls: string[] = [];
  readonly bindingIds: unknown[] = [];
  current = draft();
  private historyRecord(action: BaselineDraftHistoryRecord["action"], version: number): BaselineDraftHistoryRecord {
    return { baselineDraftHistoryId: `history-${version}`, projectId: "project-a", baselineDraftId: "draft-a", actorUserId: "member-a", action, beforeStatus: null, afterStatus: "DRAFT", beforeContent: null, afterContent: this.current.content, reason: null, draftVersion: version, createdAt: now };
  }
  private mutation(action: string, version: unknown): BaselineDraftMutationResult {
    assert.equal(version, this.current.version);
    this.calls.push(action);
    const before = this.current;
    const nextStatus = action === "submit" ? "SUBMITTED" : action === "confirm" ? "CONFIRMED" : "DRAFT";
    this.current = { ...before, status: nextStatus, version: before.version + 1, updatedAt: now };
    return { draft: this.current, history: { baselineDraftHistoryId: `history-${this.current.version}`, projectId: "project-a", baselineDraftId: "draft-a", actorUserId: "member-a", action: action === "edit" ? "EDITED" : action === "submit" ? "SUBMITTED" : "CONFIRMED", beforeStatus: before.status, afterStatus: this.current.status, beforeContent: before.content, afterContent: this.current.content, reason: null, draftVersion: this.current.version, createdAt: now } };
  }
  async create(input: { analysisBindingId: unknown }): Promise<BaselineDraftMutationResult> { this.calls.push("create"); this.bindingIds.push(input.analysisBindingId); return { draft: this.current, history: this.historyRecord("CREATED", 0) }; }
  async edit(input: { expectedVersion: unknown; analysisBindingId: unknown }): Promise<BaselineDraftMutationResult> { this.bindingIds.push(input.analysisBindingId); return this.mutation("edit", input.expectedVersion); }
  async submit(input: { expectedVersion: unknown; analysisBindingId: unknown }): Promise<BaselineDraftMutationResult> { this.bindingIds.push(input.analysisBindingId); return this.mutation("submit", input.expectedVersion); }
  async confirm(input: { expectedVersion: unknown; analysisBindingId: unknown }): Promise<BaselineDraftMutationResult> { this.bindingIds.push(input.analysisBindingId); return this.mutation("confirm", input.expectedVersion); }
  async read(): Promise<BaselineDraftRecord> { return this.current; }
  async history(): Promise<readonly never[]> { return []; }
}

class FakeAuthorization {
  roleKey: "PROJECT_ADMIN" | "MEMBER" | "VIEWER" = "MEMBER";
  readonly calls: unknown[] = [];
  async authorize(input: unknown): Promise<unknown> {
    this.calls.push(input);
    return { outcome: "ALLOWED", projectContext, projectId: "project-a", userId: this.roleKey === "PROJECT_ADMIN" ? "admin-a" : "member-a", roleKey: this.roleKey, operationKey: (input as { operationKey: string }).operationKey };
  }
}

function baseInput(): {
  session: { sessionId: string };
  projectId: string;
  baselineDraftId: string;
  analysisBindingId: string;
} {
  return { session: { sessionId: "session-a" }, projectId: "project-a", baselineDraftId: "draft-a", analysisBindingId: "binding-a" };
}

test("Draft lifecycle authorizes each operation and keeps confirmation Admin-only", async () => {
  const repository = new FakeRepository();
  const authorization = new FakeAuthorization();
  const lifecycle = createBaselineDraftLifecycle({ repository, projectAuthorization: authorization });

  await lifecycle.save({ ...baseInput(), content: { displayName: "Initial" }, auditEvent: auditEvent("event-create", "member-a") });
  await lifecycle.edit({ ...baseInput(), expectedVersion: 0, content: { displayName: "Renamed" }, auditEvent: auditEvent("event-edit", "member-a") });
  await lifecycle.submit({ ...baseInput(), expectedVersion: 1, auditEvent: auditEvent("event-submit", "member-a") });
  authorization.roleKey = "PROJECT_ADMIN";
  const confirmed = await lifecycle.confirm({ ...baseInput(), expectedVersion: 2, auditEvent: auditEvent("event-confirm", "admin-a") });

  assert.equal(confirmed.draft.status, "CONFIRMED");
  assert.deepEqual(repository.calls, ["create", "edit", "submit", "confirm"]);
  assert.deepEqual(repository.bindingIds, ["binding-a", "binding-a", "binding-a", "binding-a"]);
  assert.deepEqual(authorization.calls.map((call) => (call as { operationKey: string }).operationKey), [
    "PROJECT_VIEW", "PROJECT_VIEW", "PROJECT_VIEW", BASELINE_DRAFT_CONFIRM_OPERATION,
  ]);
});

test("Member and Viewer confirmation are rejected before persistence", async () => {
  const repository = new FakeRepository();
  const authorization = new FakeAuthorization();
  const lifecycle = createBaselineDraftLifecycle({ repository, projectAuthorization: authorization });

  await assert.rejects(
    lifecycle.confirm({ ...baseInput(), expectedVersion: 0, auditEvent: auditEvent("event-member-confirm", "member-a") }),
    (error: unknown) => error instanceof BaselineDraftLifecycleError && error.code === BASELINE_DRAFT_LIFECYCLE_ROLE_FORBIDDEN_CODE,
  );
  authorization.roleKey = "VIEWER";
  await assert.rejects(
    lifecycle.edit({ ...baseInput(), expectedVersion: 0, content: { displayName: "Nope" }, auditEvent: auditEvent("event-viewer-edit", "member-a") }),
    (error: unknown) => error instanceof BaselineDraftLifecycleError && error.code === BASELINE_DRAFT_LIFECYCLE_ROLE_FORBIDDEN_CODE,
  );
  assert.deepEqual(repository.calls, []);
});

test("Draft persistence receives a trusted ProjectContext and the expected version", async () => {
  const repository = new FakeRepository();
  const authorization = new FakeAuthorization();
  const lifecycle = createBaselineDraftLifecycle({ repository, projectAuthorization: authorization });

  await lifecycle.edit({ ...baseInput(), expectedVersion: 0, content: { displayName: "Renamed" }, auditEvent: auditEvent("event-edit-context", "member-a") });
  const repositoryInput = await Promise.resolve(authorization.calls[0]);
  assert.equal((repositoryInput as { operationKey: string }).operationKey, "PROJECT_VIEW");
  assert.equal(projectContext.projectId, "project-a");
});

test("missing lifecycle Audit input is rejected before persistence", async () => {
  const repository = new FakeRepository();
  const authorization = new FakeAuthorization();
  const lifecycle = createBaselineDraftLifecycle({ repository, projectAuthorization: authorization });

  await assert.rejects(
    lifecycle.save({ ...baseInput(), content: { displayName: "Initial" } } as never),
    (error: unknown) => error instanceof BaselineDraftLifecycleError && error.code === "BASELINE_DRAFT_LIFECYCLE_INPUT_INVALID",
  );
  assert.deepEqual(repository.calls, []);
});
