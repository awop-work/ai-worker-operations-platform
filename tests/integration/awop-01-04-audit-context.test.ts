import assert from "node:assert/strict";
import test from "node:test";

import {
  AuditContextValidationError,
  createAuditEventContext,
  createAuditRecordContext,
  type AuditEventContext,
  type AuditRecordContext,
} from "../../src/control-server/persistence/audit-context.js";
import { createProjectContext } from "../../src/control-server/persistence/project-context.js";

const projectContext = createProjectContext("project-integration");
const payloadDigest = `sha256:${"b".repeat(64)}`;

function eventFixture(): Record<string, unknown> {
  return {
    actorKind: "USER",
    actorId: "user-1",
    projectContext,
    restoreGeneration: 4,
    payloadDigest,
    safeMetadata: { action: "publish", changed: true },
    createdAt: new Date("2026-08-24T01:00:01.000Z"),
  };
}

function persistEvent(input: unknown): {
  projectId: string;
  actorKind: AuditEventContext["actorKind"];
  actorId: string;
  restoreGeneration: number;
  payloadDigest?: string;
  safeMetadata?: AuditEventContext["safeMetadata"];
  createdAt: Date;
} {
  const context = createAuditEventContext(input);
  return {
    projectId: context.projectContext.projectId,
    actorKind: context.actorKind,
    actorId: context.actorId,
    restoreGeneration: context.restoreGeneration,
    ...(context.payloadDigest === undefined
      ? {}
      : { payloadDigest: context.payloadDigest }),
    ...(context.safeMetadata === undefined
      ? {}
      : { safeMetadata: context.safeMetadata }),
    createdAt: context.createdAt,
  };
}

function persistRecord(input: unknown): Pick<
  AuditRecordContext,
  "actorKind" | "actorId" | "restoreGeneration" | "payloadDigest" | "createdAt" | "updatedAt"
> {
  const context = createAuditRecordContext(input);
  return {
    actorKind: context.actorKind,
    actorId: context.actorId,
    restoreGeneration: context.restoreGeneration,
    payloadDigest: context.payloadDigest,
    createdAt: context.createdAt,
    updatedAt: context.updatedAt,
  };
}

test("the persistence boundary keeps project, actor, generation, and digest context", () => {
  const persisted = persistEvent(eventFixture());

  assert.deepEqual(persisted, {
    projectId: "project-integration",
    actorKind: "USER",
    actorId: "user-1",
    restoreGeneration: 4,
    payloadDigest,
    safeMetadata: { action: "publish", changed: true },
    createdAt: new Date("2026-08-24T01:00:01.000Z"),
  });
  assert.equal("payload" in persisted, false);
});

test("the persistence boundary allows a context without optional digest or metadata", () => {
  const input = eventFixture();
  delete input.payloadDigest;
  delete input.safeMetadata;

  const persisted = persistEvent(input);
  assert.equal(persisted.payloadDigest, undefined);
  assert.equal(persisted.safeMetadata, undefined);
  assert.equal("payloadDigest" in persisted, false);
  assert.equal("safeMetadata" in persisted, false);
  assert.equal(persisted.projectId, "project-integration");
});

test("the persistence boundary rejects a decoded project and payload body before storage", () => {
  assert.throws(
    () =>
      persistEvent({
        ...eventFixture(),
        projectContext: { projectId: "project-integration" },
      }),
    (error: unknown) => {
      assert.ok(error instanceof AuditContextValidationError);
      assert.equal(error.field, "projectContext");
      assert.equal(error.message.includes("project-integration"), false);
      return true;
    },
  );

  assert.throws(
    () => persistEvent({ ...eventFixture(), payload: "raw payload body" }),
    (error: unknown) => {
      assert.ok(error instanceof AuditContextValidationError);
      assert.equal(error.message.includes("raw payload body"), false);
      return true;
    },
  );
});

test("event append and record update use separate timestamp contracts", () => {
  const event = persistEvent(eventFixture());
  const recordInput: Record<string, unknown> = {
    actorKind: "SYSTEM",
    actorId: "control-server",
    projectContext,
    restoreGeneration: 4,
    payloadDigest,
    createdAt: new Date("2026-08-24T01:00:00.000Z"),
    updatedAt: new Date("2026-08-24T01:00:02.000Z"),
  };
  const record = persistRecord(recordInput);

  assert.equal(event.createdAt.toISOString(), "2026-08-24T01:00:01.000Z");
  assert.equal(record.createdAt.toISOString(), "2026-08-24T01:00:00.000Z");
  assert.equal(record.updatedAt.toISOString(), "2026-08-24T01:00:02.000Z");

  assert.throws(
    () =>
      createAuditEventContext({
        ...eventFixture(),
        updatedAt: new Date("2026-08-24T01:00:02.000Z"),
      }),
    AuditContextValidationError,
  );
  assert.throws(
    () =>
      createAuditRecordContext({
        ...recordInput,
        occurredAt: new Date("2026-08-24T01:00:00.000Z"),
      }),
    AuditContextValidationError,
  );
});
