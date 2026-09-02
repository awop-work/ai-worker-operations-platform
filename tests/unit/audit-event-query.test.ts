import assert from "node:assert/strict";
import test from "node:test";

import {
  AUDIT_EVENT_QUERY_INVARIANT_CODE,
  AUDIT_EVENT_QUERY_INVALID_CODE,
  AUDIT_EVENT_QUERY_UNAVAILABLE_CODE,
  AuditEventQuery,
  AuditEventQueryError,
  buildAuditEventWhere,
  normalizePersistedAuditEvent,
  parseAuditEventSearchRequest,
  resolveAuditEventVisibility,
  serializeAuditEventView,
  toAuditEventView,
  type AuditEventQueryPort,
  type AuditEventSearchPageRequest,
  type AuditEventSearchRequest,
  type AuditEventVisibilityRequest,
} from "@/src/control-server/audit/audit-event-query.js";
import {
  type AuditEventAppendInput,
  type AuditEventRecord,
  validateAuditEventAppendInput,
} from "@/src/control-server/audit/audit-event-contract.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const projectContext = createProjectContext("project-a");
const otherProjectContext = createProjectContext("project-b");
const payloadDigest = `sha256:${"b".repeat(64)}`;

function makeRecord(
  overrides: Record<string, unknown> = {},
  sequence = 0n,
  context = projectContext,
): AuditEventRecord {
  const input: AuditEventAppendInput = {
    auditEventId: `audit-${sequence.toString()}`,
    projectContext: context,
    actorKind: "USER",
    actorId: "user-a",
    subjectKind: "PROJECT",
    subjectId: context.projectId,
    eventKind: "GIT_OPERATION",
    outcome: "ACCEPTED",
    payloadDigest,
    safeMetadata: { source: "query-fixture" },
    restoreGeneration: 0,
    createdAt: new Date("2026-09-02T00:00:00.000Z"),
    ...overrides,
  };
  return Object.freeze({
    ...validateAuditEventAppendInput(input),
    sequence,
  });
}

class FakeQueryPort implements AuditEventQueryPort {
  readonly searches: AuditEventSearchRequest[] = [];
  readonly reads: string[] = [];
  readonly searchPages: AuditEventSearchPageRequest[] = [];
  searchResult: readonly AuditEventRecord[] = [makeRecord()];
  readResult: AuditEventRecord | null = makeRecord();
  failure: Error | null = null;

  async search(
    input: AuditEventSearchRequest,
  ): Promise<readonly AuditEventRecord[]> {
    this.searches.push(input);
    if (this.failure !== null) throw this.failure;
    return this.searchResult;
  }

  async searchPage(
    _input: AuditEventSearchRequest,
    page: AuditEventSearchPageRequest,
  ): Promise<readonly AuditEventRecord[]> {
    this.searchPages.push(page);
    return this.searchResult.slice(page.offset, page.offset + page.limit);
  }

  async read(input: {
    auditEventId: string;
  }): Promise<AuditEventRecord | null> {
    this.reads.push(input.auditEventId);
    if (this.failure !== null) throw this.failure;
    return this.readResult;
  }
}

test("query parsing requires a ProjectContext and builds Project-first filters", () => {
  const from = new Date("2026-09-01T00:00:00.000Z");
  const to = new Date("2026-09-03T00:00:00.000Z");
  const request = parseAuditEventSearchRequest({
    projectContext,
    eventKind: "GIT_OPERATION",
    outcome: "ACCEPTED",
    actorKind: "USER",
    subjectKind: "PROJECT",
    subjectId: "project-a",
    from,
    to,
    limit: 25,
  });
  const where = buildAuditEventWhere(request);

  assert.equal(where.projectId, "project-a");
  assert.equal(where.eventKind, "GIT_OPERATION");
  assert.equal(where.outcome, "ACCEPTED");
  assert.equal(where.actorKind, "USER");
  assert.equal(where.subjectKind, "PROJECT");
  assert.equal(where.subjectId, "project-a");
  assert.deepEqual(where.createdAt, { gte: from, lte: to });
  assert.equal(request.limit, 25);

  assert.throws(
    () => parseAuditEventSearchRequest({ projectId: "project-a" }),
    (error: unknown) => {
      assert.equal(error instanceof AuditEventQueryError, true);
      assert.equal(
        error instanceof AuditEventQueryError ? error.code : undefined,
        AUDIT_EVENT_QUERY_INVALID_CODE,
      );
      return true;
    },
  );
});

test("query service passes scoped filters to the port and returns a safe view", async () => {
  const port = new FakeQueryPort();
  port.searchResult = [
    makeRecord({
      auditEventId: "audit-git",
      safeMetadata: { source: "query-fixture", token: "secret" },
    }),
  ];
  const query = new AuditEventQuery(port);

  const events = await query.search({
    projectContext,
    eventKind: "GIT_OPERATION",
    subjectKind: "PROJECT",
    subjectId: "project-a",
    limit: 10,
  });

  assert.equal(port.searches.length, 1);
  assert.equal(port.searches[0]?.projectContext, projectContext);
  assert.equal(port.searches[0]?.eventKind, "GIT_OPERATION");
  assert.equal(events.length, 1);
  assert.equal(events[0]?.auditEventId, "audit-git");
  assert.equal("projectContext" in (events[0] ?? {}), false);
  assert.equal(events[0]?.safeMetadata?.token, "[REDACTED]");

  const serialized = serializeAuditEventView(events[0]);
  assert.equal("sequence" in serialized, false);
  assert.equal("rawPayload" in serialized, false);
  assert.equal("projectContext" in serialized, false);
  assert.equal(JSON.stringify(serialized).includes("secret"), false);
});

test("Request and Contract audit visibility use the viewer resolver while ordinary audit bypasses it", async () => {
  const requestEvent = toAuditEventView(
    makeRecord({
      auditEventId: "audit-request-private",
      subjectKind: "REQUEST",
      subjectId: "request-private",
    }),
  );
  const contractEvent = toAuditEventView(
    makeRecord({
      auditEventId: "audit-contract-private",
      subjectKind: "CONTRACT",
      subjectId: "contract-private",
    }),
  );
  const ordinaryEvent = toAuditEventView(
    makeRecord({
      auditEventId: "audit-project-public",
      subjectKind: "PROJECT",
      subjectId: "project-a",
    }),
  );
  const calls: AuditEventVisibilityRequest[] = [];
  const resolver = (input: AuditEventVisibilityRequest): boolean => {
    calls.push(input);
    return input.viewerUserId === "user-a";
  };

  assert.equal(
    await resolveAuditEventVisibility(
      ordinaryEvent,
      projectContext,
      "user-b",
      resolver,
    ),
    true,
  );
  assert.equal(calls.length, 0);
  assert.equal(
    await resolveAuditEventVisibility(
      requestEvent,
      projectContext,
      "user-a",
      resolver,
    ),
    true,
  );
  assert.equal(
    await resolveAuditEventVisibility(
      requestEvent,
      projectContext,
      "user-b",
      resolver,
    ),
    false,
  );
  assert.equal(
    await resolveAuditEventVisibility(
      contractEvent,
      projectContext,
      "user-a",
      resolver,
    ),
    true,
  );
  assert.equal(
    await resolveAuditEventVisibility(
      contractEvent,
      projectContext,
      "user-b",
      resolver,
    ),
    false,
  );
  assert.equal(calls.length, 4);
  assert.equal(calls[0]?.projectContext, projectContext);
  assert.equal(calls[0]?.event, requestEvent);
  assert.equal(calls[2]?.event, contractEvent);

  assert.equal(
    await resolveAuditEventVisibility(
      ordinaryEvent,
      projectContext,
      "user-b",
      undefined,
    ),
    true,
  );
  await assert.rejects(
    () =>
      resolveAuditEventVisibility(
        requestEvent,
        projectContext,
        "user-b",
        undefined,
      ),
    (error: unknown) => {
      assert.equal(error instanceof AuditEventQueryError, true);
      assert.equal(
        error instanceof AuditEventQueryError ? error.code : undefined,
        AUDIT_EVENT_QUERY_UNAVAILABLE_CODE,
      );
      return true;
    },
  );
  await assert.rejects(
    () =>
      resolveAuditEventVisibility(
        contractEvent,
        projectContext,
        "user-b",
        undefined,
      ),
    (error: unknown) => {
      assert.equal(error instanceof AuditEventQueryError, true);
      assert.equal(
        error instanceof AuditEventQueryError ? error.code : undefined,
        AUDIT_EVENT_QUERY_UNAVAILABLE_CODE,
      );
      return true;
    },
  );

  const unknownSubjectEvent = {
    ...ordinaryEvent,
    subjectKind: "UNKNOWN",
  } as unknown as typeof ordinaryEvent;
  await assert.rejects(
    () =>
      resolveAuditEventVisibility(
        unknownSubjectEvent,
        projectContext,
        "user-b",
        resolver,
      ),
    (error: unknown) => {
      assert.equal(error instanceof AuditEventQueryError, true);
      assert.equal(
        error instanceof AuditEventQueryError ? error.code : undefined,
        AUDIT_EVENT_QUERY_INVARIANT_CODE,
      );
      return true;
    },
  );
});

test("visibility is resolved before the public limit and sequence is not serialized", async () => {
  const port = new FakeQueryPort();
  port.searchResult = [
    makeRecord(
      {
        auditEventId: "audit-public-head",
        subjectKind: "PROJECT",
        subjectId: "project-a",
      },
      3n,
    ),
    makeRecord(
      {
        auditEventId: "audit-request-private",
        subjectKind: "REQUEST",
        subjectId: "request-private",
      },
      2n,
    ),
    makeRecord(
      {
        auditEventId: "audit-public-tail",
        subjectKind: "ARTIFACT",
        subjectId: "artifact-a",
      },
      1n,
    ),
  ];
  const query = new AuditEventQuery(port);

  const events = await query.search(
    { projectContext, limit: 2 },
    {
      viewerUserId: "user-b",
      resolveVisibility: (input) => input.event.subjectId !== "request-private",
    },
  );

  assert.deepEqual(
    events.map((event) => event.auditEventId),
    ["audit-public-head", "audit-public-tail"],
  );
  assert.deepEqual(
    port.searchPages.map((page) => page.offset),
    [0, 2],
  );
  assert.equal("sequence" in serializeAuditEventView(events[0]), false);
});

test("detail query uses the scoped port and conceals a missing or other-Project entity", async () => {
  const port = new FakeQueryPort();
  port.readResult = makeRecord({ auditEventId: "audit-detail" });
  const query = new AuditEventQuery(port);

  const event = await query.read({
    projectContext,
    auditEventId: "audit-detail",
  });
  assert.equal(event?.auditEventId, "audit-detail");
  assert.deepEqual(port.reads, ["audit-detail"]);

  port.readResult = null;
  const missing = await query.get({
    projectContext: otherProjectContext,
    auditEventId: "audit-detail",
  });
  assert.equal(missing, null);
  assert.deepEqual(port.reads, ["audit-detail", "audit-detail"]);
});

test("selected persisted fields are revalidated and raw adapter fields are ignored", () => {
  const normalized = normalizePersistedAuditEvent(
    {
      ...makeRecord({ auditEventId: "audit-persisted" }),
      projectId: "project-a",
      restoreGeneration: 0n,
      sequence: 7n,
      safeMetadata: { token: "secret-from-adapter", source: "db" },
      rawPayload: "raw-adapter-payload",
    },
    projectContext,
  );

  assert.equal(normalized.sequence, 7n);
  assert.equal(normalized.safeMetadata?.token, "[REDACTED]");
  assert.equal("rawPayload" in normalized, false);
});

test("query port failures are converted to a stable error", async () => {
  const port = new FakeQueryPort();
  port.failure = new Error("database token raw payload");
  const query = new AuditEventQuery(port);

  await assert.rejects(
    () => query.search({ projectContext }),
    (error: unknown) => {
      assert.equal(error instanceof AuditEventQueryError, true);
      assert.equal(
        error instanceof AuditEventQueryError ? error.code : undefined,
        AUDIT_EVENT_QUERY_UNAVAILABLE_CODE,
      );
      assert.equal(
        error instanceof Error && error.message.includes("database token"),
        false,
      );
      return true;
    },
  );
});
