import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import type { PrismaClient } from "@prisma/client";

import type { HmacKeyResolver } from "@/src/auth/application-session-store.js";
import type {
  AuthServerAuditRouteDependencies,
  AuthServerRequestRouteDependencies,
} from "@/src/auth/server-bootstrap.js";
import type {
  ProjectAuthorizationDecision,
  ProjectAuthorizationRequest,
  ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization.js";
import type {
  AuditEventDetailInput,
  AuditEventSearchOptions,
  AuditEventSearchPageRequest,
  AuditEventSearchRequest,
  AuditEventVisibilityRequest,
  AuditEventView,
} from
  "@/src/control-server/audit/audit-event-query.js";
import type { AuditEventRecord } from
  "@/src/control-server/audit/audit-event-contract.js";
import type { RequestApiPort } from "@/src/control-server/request/request-api.js";
import type { RequestRecord } from "@/src/control-server/persistence/request-repository.js";

type ProductionRuntime = Readonly<{
  serverRuntimeOwner: typeof import("@/src/auth/server-runtime-owner.js");
  instrumentation: typeof import("@/src/instrumentation.js");
  csrf: typeof import("@/src/auth/csrf.js");
  sessionCookie: typeof import("@/src/auth/session-cookie.js");
  contracts: typeof import("@/src/awop-protocol/contracts");
  internalApi: typeof import("@/src/awop-protocol/internal-api-contract");
  auditContract: typeof import("@/src/control-server/audit/audit-event-contract.js");
  auditQuery: typeof import("@/src/control-server/audit/audit-event-query.js");
  context: typeof import("@/src/control-server/persistence/project-context.js");
  requestCollection: typeof import("@/src/app/api/projects/[projectId]/requests/route.js");
  requestItem: typeof import("@/src/app/api/projects/[projectId]/requests/[requestId]/route.js");
  auditCollection: typeof import("@/src/app/api/projects/[projectId]/audit/route.js");
  auditItem: typeof import("@/src/app/api/projects/[projectId]/audit/[auditEventId]/route.js");
}>;

type JitiRuntimeLoader = (modulePath: string) => unknown;
type JitiPackage = Readonly<{
  createJiti: (
    id: string,
    options: Readonly<{
      alias: Record<string, string>;
      tryNative: false;
    }>,
  ) => JitiRuntimeLoader;
}>;

const testRequire = createRequire(import.meta.url);
const allowedOrigin = "http://localhost:3000";
const fixedNow = new Date("2026-09-02T00:00:00.000Z");
const idleExpiresAt = new Date("2026-09-03T00:00:00.000Z");
const absoluteExpiresAt = new Date("2026-09-04T00:00:00.000Z");
const payloadDigest = `sha256:${"a".repeat(64)}`;

const keyResolver: HmacKeyResolver = Object.freeze({
  currentVersion: () => 1,
  versions: () => [1],
  resolve: () => new Uint8Array([1]),
});

function loadRuntime(): ProductionRuntime {
  const runtimeSourceRoot = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../../../src",
  );
  const { createJiti } = testRequire("jiti") as JitiPackage;
  const load = createJiti(import.meta.url, {
    alias: { "@/src": runtimeSourceRoot },
    tryNative: false,
  });
  const loadModule = <T>(modulePath: string): T =>
    load(resolve(runtimeSourceRoot, modulePath)) as T;

  return Object.freeze({
    serverRuntimeOwner: loadModule<ProductionRuntime["serverRuntimeOwner"]>(
      "auth/server-runtime-owner",
    ),
    instrumentation: loadModule<ProductionRuntime["instrumentation"]>(
      "instrumentation",
    ),
    csrf: loadModule<ProductionRuntime["csrf"]>("auth/csrf"),
    sessionCookie: loadModule<ProductionRuntime["sessionCookie"]>(
      "auth/session-cookie",
    ),
    contracts: loadModule<ProductionRuntime["contracts"]>(
      "shared/contracts",
    ),
    internalApi: loadModule<ProductionRuntime["internalApi"]>(
      "shared/internal-api-contract",
    ),
    auditContract: loadModule<ProductionRuntime["auditContract"]>(
      "control-server/audit/audit-event-contract",
    ),
    auditQuery: loadModule<ProductionRuntime["auditQuery"]>(
      "control-server/audit/audit-event-query",
    ),
    context: loadModule<ProductionRuntime["context"]>(
      "control-server/persistence/project-context",
    ),
    requestCollection: loadModule<ProductionRuntime["requestCollection"]>(
      "app/api/projects/[projectId]/requests/route",
    ),
    requestItem: loadModule<ProductionRuntime["requestItem"]>(
      "app/api/projects/[projectId]/requests/[requestId]/route",
    ),
    auditCollection: loadModule<ProductionRuntime["auditCollection"]>(
      "app/api/projects/[projectId]/audit/route",
    ),
    auditItem: loadModule<ProductionRuntime["auditItem"]>(
      "app/api/projects/[projectId]/audit/[auditEventId]/route",
    ),
  });
}

function sessionHeaders(
  runtime: ProductionRuntime,
  material: string,
  mutation = false,
): Headers {
  const sessionCookie = runtime.sessionCookie.serializeApplicationSessionCookie(
    material,
    {
      secure: false,
      idleExpiresAt,
      absoluteExpiresAt,
    },
  );
  const headers = new Headers({ cookie: sessionCookie });
  if (mutation) {
    const csrfToken = runtime.csrf.generateCsrfToken();
    const csrfCookie = runtime.csrf.serializeCsrfCookie(csrfToken, {
      secure: false,
    });
    headers.set("cookie", `${sessionCookie}; ${csrfCookie}`);
    headers.set(runtime.csrf.CSRF_TOKEN_HEADER_NAME, csrfToken);
    headers.set("origin", allowedOrigin);
  }
  return headers;
}

function requestProjectContext(
  projectId: string,
): Readonly<{ params: Promise<Readonly<{ projectId: string }>> }> {
  return { params: Promise.resolve({ projectId }) };
}

function requestItemContext(
  projectId: string,
  requestId: string,
): Readonly<{
  params: Promise<Readonly<{ projectId: string; requestId: string }>>;
}> {
  return { params: Promise.resolve({ projectId, requestId }) };
}

function auditProjectContext(
  projectId: string,
): Readonly<{ params: Promise<Readonly<{ projectId: string }>> }> {
  return { params: Promise.resolve({ projectId }) };
}

function auditItemContext(
  projectId: string,
  auditEventId: string,
): Readonly<{
  params: Promise<Readonly<{ projectId: string; auditEventId: string }>>;
}> {
  return { params: Promise.resolve({ projectId, auditEventId }) };
}

const internalApiLimitProfile = Object.freeze({ maxPayloadBytes: 1024 });

function createRequestEnvelope(
  runtime: ProductionRuntime,
  projectId: string,
  payload: unknown,
): string {
  return JSON.stringify(
    runtime.internalApi.createInternalApiRequest(
      {
        schemaVersion: runtime.internalApi.INTERNAL_API_SCHEMA_VERSION,
        operationId: `request-create-${projectId}`,
        projectId,
        payloadDigest,
        restoreGeneration: 0,
        payload,
      },
      internalApiLimitProfile,
    ),
  );
}

function makeAuditRecord(
  runtime: ProductionRuntime,
  projectContext: ReturnType<ProductionRuntime["context"]["createProjectContext"]>,
  overrides: Record<string, unknown>,
  sequence: bigint,
): AuditEventRecord {
  const validated = runtime.auditContract.validateAuditEventAppendInput({
    auditEventId: `audit-${sequence.toString()}`,
    projectContext,
    actorKind: "USER",
    actorId: "user-a",
    subjectKind: "PROJECT",
    subjectId: projectContext.projectId,
    eventKind: "STATE_CHANGE",
    outcome: "ACCEPTED",
    payloadDigest,
    restoreGeneration: 0,
    createdAt: new Date(fixedNow),
    ...overrides,
  });
  return Object.freeze({ ...validated, sequence });
}

test("process-owned Composition publishes Request and Audit routes", async () => {
  const runtime = loadRuntime();
  const projectContext = runtime.context.createProjectContext("project-a");
  const requestRecord: RequestRecord = Object.freeze({
    projectId: "project-a",
    requestId: "request-bridge",
    requesterUserId: "user-a",
    version: 0,
    createdAt: new Date(fixedNow),
    updatedAt: new Date(fixedNow),
    status: "REQUEST_INTAKE",
    withdrawnAt: null,
    withdrawnFromStatus: null,
  });
  const auditRequestRecord = makeAuditRecord(
    runtime,
    projectContext,
    {
      auditEventId: "audit-bridge",
      subjectKind: "REQUEST",
      subjectId: "request-bridge",
    },
    3n,
  );
  const auditContractRecord = makeAuditRecord(
    runtime,
    projectContext,
    {
      auditEventId: "audit-contract-private",
      subjectKind: "CONTRACT",
      subjectId: "contract-private",
    },
    2n,
  );
  const auditPublicRecord = makeAuditRecord(
    runtime,
    projectContext,
    {
      auditEventId: "audit-public",
      subjectKind: "PROJECT",
      subjectId: projectContext.projectId,
    },
    1n,
  );

  const memberSession: ProjectAuthorizationSession = Object.freeze({
    applicationSessionId: "session-a",
    userId: "user-a",
    restoreGeneration: 0n,
    idleExpiresAt: new Date(idleExpiresAt),
    absoluteExpiresAt: new Date(absoluteExpiresAt),
  });
  const otherUserSession: ProjectAuthorizationSession = Object.freeze({
    ...memberSession,
    applicationSessionId: "session-b",
    userId: "user-b",
  });
  const sessions = new Map<string, ProjectAuthorizationSession>([
    ["member-material", memberSession],
    ["other-material", otherUserSession],
  ]);
  const authenticateInputs: string[] = [];
  const authorizeInputs: ProjectAuthorizationRequest[] = [];
  const authenticate = async (
    material: string,
  ): Promise<ProjectAuthorizationSession | null> => {
    authenticateInputs.push(material);
    return sessions.get(material) ?? null;
  };
  const authorize = async (
    input: ProjectAuthorizationRequest,
  ): Promise<ProjectAuthorizationDecision> => {
    authorizeInputs.push(input);
    if (input.projectId !== "project-a") {
      return { outcome: "DENIED" };
    }
    if (
      input.operationKey === "REQUEST_CREATE" &&
      input.session.userId !== "user-a"
    ) {
      return { outcome: "DENIED" };
    }
    if (
      input.operationKey !== "REQUEST_CREATE" &&
      input.operationKey !== "PROJECT_VIEW"
    ) {
      return { outcome: "DENIED" };
    }
    if (
      input.operationKey === "PROJECT_VIEW" &&
      input.session.userId !== "user-a" &&
      input.session.userId !== "user-b"
    ) {
      return { outcome: "DENIED" };
    }

    return {
      outcome: "ALLOWED",
      projectContext,
      projectId: projectContext.projectId,
      userId: input.session.userId,
      roleKey: "MEMBER",
      operationKey: input.operationKey,
      permissionVersion: 1,
    };
  };

  const requestCreateInputs: Array<Parameters<RequestApiPort["create"]>[0]> =
    [];
  const requestReadInputs: Array<Parameters<RequestApiPort["read"]>[0]> = [];
  const requestApi: RequestApiPort = {
    create: async (input) => {
      requestCreateInputs.push(input);
      return requestRecord;
    },
    read: async (input) => {
      requestReadInputs.push(input);
      return input.requestId === "request-bridge" &&
        input.requesterUserId === "user-a"
        ? requestRecord
        : null;
    },
    transition: async () => {
      throw new Error("unexpected Request transition in composition smoke");
    },
    withdraw: async () => {
      throw new Error("unexpected Request withdrawal in composition smoke");
    },
    appendConversationMessage: async () => {
      throw new Error("unexpected conversation append in composition smoke");
    },
    listConversationMessages: async () => {
      throw new Error("unexpected conversation read in composition smoke");
    },
  };

  const auditSearchInputs: AuditEventSearchRequest[] = [];
  const auditSearchOptions: AuditEventSearchOptions[] = [];
  const auditSearchPages: AuditEventSearchPageRequest[] = [];
  const auditReadInputs: AuditEventDetailInput[] = [];
  const auditVisibilityInputs: AuditEventVisibilityRequest[] = [];
  const auditRecords = [
    auditRequestRecord,
    auditContractRecord,
    auditPublicRecord,
  ] as const;
  const auditQuery = new runtime.auditQuery.AuditEventQuery({
    search: async (
      input: AuditEventSearchRequest,
    ): Promise<readonly AuditEventRecord[]> =>
      auditRecords.slice(0, input.limit),
    searchPage: async (
      _input: AuditEventSearchRequest,
      page: AuditEventSearchPageRequest,
    ): Promise<readonly AuditEventRecord[]> => {
      auditSearchPages.push(page);
      return auditRecords.slice(page.offset, page.offset + page.limit);
    },
    read: async (
      input: AuditEventDetailInput,
    ): Promise<AuditEventRecord | null> =>
      auditRecords.find((record) => record.auditEventId === input.auditEventId) ??
      null,
  });
  const search = async (
    input: AuditEventSearchRequest,
    options: AuditEventSearchOptions,
  ): Promise<readonly AuditEventView[]> => {
    auditSearchInputs.push(input);
    auditSearchOptions.push(options);
    return auditQuery.search(input, options);
  };
  const resolveVisibility = async (
    input: AuditEventVisibilityRequest,
  ): Promise<boolean> => {
    auditVisibilityInputs.push(input);
    if (
      input.event.subjectKind === "REQUEST" ||
      input.event.subjectKind === "CONTRACT"
    ) {
      return input.viewerUserId === "user-a";
    }
    return true;
  };
  const read = async (
    input: AuditEventDetailInput,
  ): Promise<AuditEventView | null> => {
    auditReadInputs.push(input);
    return auditQuery.read(input);
  };

  const requestBridge: AuthServerRequestRouteDependencies = {
    authenticate,
    authorize,
    requestApi,
    allowedOrigin,
  };
  const auditBridge: AuthServerAuditRouteDependencies = {
    authenticate,
    authorize,
    search,
    resolveVisibility,
    read,
  };
  const ownerClient = {
    $disconnect: async () => undefined,
  } as PrismaClient;
  const owner = runtime.serverRuntimeOwner.createAuthServerRuntimeOwner({
    createPrismaClient: () => ownerClient,
    hmacEnvironment: "test",
    keyResolver,
    appBaseUrl: allowedOrigin,
    secure: false,
    now: () => new Date(fixedNow),
    internalApiLimitProfile,
    internalApiRequestValidator:
      runtime.internalApi.validateInternalApiRequest,
    request: requestBridge,
    audit: auditBridge,
  });

  const unconfiguredRequest = await runtime.requestCollection.POST(
    new Request(`${allowedOrigin}/api/projects/project-a/requests`, {
      method: "POST",
    }),
    requestProjectContext("project-a"),
  );
  assert.equal(unconfiguredRequest.status, 503);
  const unconfiguredAudit = await runtime.auditCollection.GET(
    new Request(`${allowedOrigin}/api/projects/project-a/audit`),
    auditProjectContext("project-a"),
  );
  assert.equal(unconfiguredAudit.status, 503);

  runtime.instrumentation.configureAuthServerRuntimeOwner(owner);

  try {
    const notStartedRequest = await runtime.requestCollection.POST(
      new Request(`${allowedOrigin}/api/projects/project-a/requests`, {
        method: "POST",
      }),
      requestProjectContext("project-a"),
    );
    assert.equal(notStartedRequest.status, 503);
    const notStartedAudit = await runtime.auditCollection.GET(
      new Request(`${allowedOrigin}/api/projects/project-a/audit`),
      auditProjectContext("project-a"),
    );
    assert.equal(notStartedAudit.status, 503);
    assert.equal(authenticateInputs.length, 0);
    assert.equal(requestCreateInputs.length, 0);
    assert.equal(auditSearchInputs.length, 0);

    const route = await owner.start();
    assert.strictEqual(route.request, requestBridge);
    assert.strictEqual(route.audit, auditBridge);
    assert.strictEqual(route.request?.authenticate, route.audit?.authenticate);
    assert.strictEqual(route.request?.authorize, route.audit?.authorize);
    assert.equal(typeof route.browserBoundary?.validateRequest, "function");
    assert.strictEqual(
      route.browserBoundary?.authenticate,
      requestBridge.authenticate,
    );
    assert.strictEqual(
      route.browserBoundary?.authorize,
      requestBridge.authorize,
    );
    assert.equal(
      route.browserBoundary?.limitProfile.maxPayloadBytes,
      internalApiLimitProfile.maxPayloadBytes,
    );

    const authCallsBeforeInvalidC0 = authenticateInputs.length;
    const createsBeforeInvalidC0 = requestCreateInputs.length;
    const validEnvelope = JSON.parse(
      createRequestEnvelope(runtime, "project-a", {}),
    ) as Record<string, unknown>;
    const invalidC0Bodies = [
      JSON.stringify({}),
      JSON.stringify({
        ...validEnvelope,
        schemaVersion: 2,
        payload: "x".repeat(2048),
      }),
      JSON.stringify({
        ...validEnvelope,
        payload: "x".repeat(2048),
      }),
    ];
    for (const body of invalidC0Bodies) {
      const invalidC0Response = await runtime.requestCollection.POST(
        new Request(`${allowedOrigin}/api/projects/project-a/requests`, {
          method: "POST",
          headers: sessionHeaders(runtime, "member-material", true),
          body,
        }),
        requestProjectContext("project-a"),
      );
      assert.equal(invalidC0Response.status, 400);
    }
    assert.equal(authenticateInputs.length, authCallsBeforeInvalidC0);
    assert.equal(requestCreateInputs.length, createsBeforeInvalidC0);

    const createResponse = await runtime.requestCollection.POST(
      new Request(`${allowedOrigin}/api/projects/project-a/requests`, {
        method: "POST",
        headers: sessionHeaders(runtime, "member-material", true),
        body: createRequestEnvelope(runtime, "project-a", {}),
      }),
      requestProjectContext("project-a"),
    );
    assert.equal(createResponse.status, 201);
    assert.deepEqual(await createResponse.json(), {
      projectId: "project-a",
      requestId: "request-bridge",
      requesterUserId: "user-a",
      version: 0,
      status: "REQUEST_INTAKE",
      createdAt: fixedNow.toISOString(),
      updatedAt: fixedNow.toISOString(),
      withdrawnAt: null,
      withdrawnFromStatus: null,
    });
    assert.equal(requestCreateInputs.length, 1);
    assert.deepEqual(requestCreateInputs[0]?.projectContext, projectContext);
    assert.equal(requestCreateInputs[0]?.requesterUserId, "user-a");
    assert.equal(requestCreateInputs[0]?.restoreGeneration, 0);

    const requestReadResponse = await runtime.requestItem.GET(
      new Request(`${allowedOrigin}/api/projects/project-a/requests/request-bridge`, {
        headers: sessionHeaders(runtime, "member-material"),
      }),
      requestItemContext("project-a", "request-bridge"),
    );
    assert.equal(requestReadResponse.status, 200);
    assert.deepEqual(await requestReadResponse.json(), {
      projectId: "project-a",
      requestId: "request-bridge",
      requesterUserId: "user-a",
      version: 0,
      status: "REQUEST_INTAKE",
      createdAt: fixedNow.toISOString(),
      updatedAt: fixedNow.toISOString(),
      withdrawnAt: null,
      withdrawnFromStatus: null,
    });
    assert.equal(requestReadInputs.length, 1);
    assert.deepEqual(requestReadInputs[0]?.projectContext, projectContext);
    assert.equal(requestReadInputs[0]?.requesterUserId, "user-a");

    const auditSearchResponse = await runtime.auditCollection.GET(
      new Request(
        `${allowedOrigin}/api/projects/project-a/audit?subjectKind=REQUEST&limit=1`,
        {
          headers: sessionHeaders(runtime, "member-material"),
        },
      ),
      auditProjectContext("project-a"),
    );
    assert.equal(auditSearchResponse.status, 200);
    assert.deepEqual(await auditSearchResponse.json(), {
      events: [
        {
          auditEventId: "audit-bridge",
          projectId: "project-a",
          actorKind: "USER",
          actorId: "user-a",
          subjectKind: "REQUEST",
          subjectId: "request-bridge",
          eventKind: "STATE_CHANGE",
          outcome: "ACCEPTED",
          payloadDigest,
          restoreGeneration: 0,
          createdAt: fixedNow.toISOString(),
        },
      ],
    });
    assert.equal(auditSearchInputs.length, 1);
    assert.deepEqual(auditSearchInputs[0]?.projectContext, projectContext);
    assert.equal(auditSearchOptions.length, 1);
    assert.equal(auditSearchOptions[0]?.viewerUserId, "user-a");
    assert.equal(typeof auditSearchOptions[0]?.resolveVisibility, "function");
    assert.deepEqual(auditSearchPages, [{ offset: 0, limit: 1 }]);

    const auditReadResponse = await runtime.auditItem.GET(
      new Request(`${allowedOrigin}/api/projects/project-a/audit/audit-bridge`, {
        headers: sessionHeaders(runtime, "member-material"),
      }),
      auditItemContext("project-a", "audit-bridge"),
    );
    assert.equal(auditReadResponse.status, 200);
    assert.deepEqual(await auditReadResponse.json(), {
      auditEventId: "audit-bridge",
      projectId: "project-a",
      actorKind: "USER",
      actorId: "user-a",
      subjectKind: "REQUEST",
      subjectId: "request-bridge",
      eventKind: "STATE_CHANGE",
      outcome: "ACCEPTED",
      payloadDigest,
      restoreGeneration: 0,
      createdAt: fixedNow.toISOString(),
    });
    assert.equal(auditReadInputs.length, 1);
    assert.deepEqual(auditReadInputs[0]?.projectContext, projectContext);

    const privateAuditSearch = await runtime.auditCollection.GET(
      new Request(`${allowedOrigin}/api/projects/project-a/audit?limit=1`, {
        headers: sessionHeaders(runtime, "other-material"),
      }),
      auditProjectContext("project-a"),
    );
    assert.equal(privateAuditSearch.status, 200);
    const privateAuditBody = (await privateAuditSearch.json()) as {
      events: Array<Record<string, unknown>>;
    };
    assert.deepEqual(privateAuditBody.events, [
      {
        auditEventId: "audit-public",
        projectId: "project-a",
        actorKind: "USER",
        actorId: "user-a",
        subjectKind: "PROJECT",
        subjectId: "project-a",
        eventKind: "STATE_CHANGE",
        outcome: "ACCEPTED",
        payloadDigest,
        restoreGeneration: 0,
        createdAt: fixedNow.toISOString(),
      },
    ]);
    assert.equal(auditSearchOptions.length, 2);
    assert.equal(auditSearchOptions[1]?.viewerUserId, "user-b");
    assert.equal(typeof auditSearchOptions[1]?.resolveVisibility, "function");
    assert.equal(
      await auditSearchOptions[1]?.resolveVisibility?.({
        projectContext,
        viewerUserId: "user-b",
        event: runtime.auditQuery.toAuditEventView(auditRequestRecord),
      }),
      false,
    );
    assert.deepEqual(auditSearchPages, [
      { offset: 0, limit: 1 },
      { offset: 0, limit: 1 },
      { offset: 1, limit: 1 },
      { offset: 2, limit: 1 },
    ]);
    assert.equal(
      auditVisibilityInputs.some(
        (input) =>
          input.viewerUserId === "user-b" &&
          input.event.subjectKind === "REQUEST" &&
          input.event.subjectId === "request-bridge",
      ),
      true,
    );
    assert.equal(
      auditVisibilityInputs.some(
        (input) =>
          input.viewerUserId === "user-b" &&
          input.event.subjectKind === "CONTRACT" &&
          input.event.subjectId === "contract-private",
      ),
      true,
    );

    const requestCallsBeforeDenied = requestReadInputs.length;
    const auditCallsBeforeDenied = auditSearchInputs.length;
    const auditReadsBeforeDenied = auditReadInputs.length;
    const otherUserRequest = await runtime.requestItem.GET(
      new Request(`${allowedOrigin}/api/projects/project-a/requests/request-bridge`, {
        headers: sessionHeaders(runtime, "other-material"),
      }),
      requestItemContext("project-a", "request-bridge"),
    );
    assert.equal(otherUserRequest.status, 404);
    assert.deepEqual(await otherUserRequest.json(), {
      error: "REQUEST_NOT_FOUND",
    });
    const otherProjectRequest = await runtime.requestItem.GET(
      new Request(`${allowedOrigin}/api/projects/project-b/requests/request-bridge`, {
        headers: sessionHeaders(runtime, "member-material"),
      }),
      requestItemContext("project-b", "request-bridge"),
    );
    assert.equal(otherProjectRequest.status, 404);
    assert.equal(requestReadInputs.length, requestCallsBeforeDenied + 1);
    assert.equal(
      requestReadInputs[requestReadInputs.length - 1]?.requesterUserId,
      "user-b",
    );

    const otherUserAudit = await runtime.auditItem.GET(
      new Request(`${allowedOrigin}/api/projects/project-a/audit/audit-bridge`, {
        headers: sessionHeaders(runtime, "other-material"),
      }),
      auditItemContext("project-a", "audit-bridge"),
    );
    assert.equal(otherUserAudit.status, 404);
    assert.deepEqual(await otherUserAudit.json(), {
      error: "AUDIT_NOT_FOUND",
    });
    const otherUserContractAudit = await runtime.auditItem.GET(
      new Request(
        `${allowedOrigin}/api/projects/project-a/audit/audit-contract-private`,
        {
          headers: sessionHeaders(runtime, "other-material"),
        },
      ),
      auditItemContext("project-a", "audit-contract-private"),
    );
    assert.equal(otherUserContractAudit.status, 404);
    assert.deepEqual(await otherUserContractAudit.json(), {
      error: "AUDIT_NOT_FOUND",
    });
    const otherProjectAudit = await runtime.auditCollection.GET(
      new Request(`${allowedOrigin}/api/projects/project-b/audit`, {
        headers: sessionHeaders(runtime, "member-material"),
      }),
      auditProjectContext("project-b"),
    );
    assert.equal(otherProjectAudit.status, 403);
    assert.equal(auditSearchInputs.length, auditCallsBeforeDenied);
    assert.equal(auditReadInputs.length, auditReadsBeforeDenied + 2);

    const authCallsBeforeInvalidBridge = authenticateInputs.length;
    const requestCallsBeforeInvalidBridge = requestReadInputs.length;
    (requestBridge as unknown as { requestApi: unknown }).requestApi = {};
    const invalidRequest = await runtime.requestItem.GET(
      new Request(`${allowedOrigin}/api/projects/project-a/requests/request-bridge`, {
        headers: sessionHeaders(runtime, "member-material"),
      }),
      requestItemContext("project-a", "request-bridge"),
    );
    assert.equal(invalidRequest.status, 503);
    assert.equal(authenticateInputs.length, authCallsBeforeInvalidBridge);
    assert.equal(requestReadInputs.length, requestCallsBeforeInvalidBridge);

    const auditAuthCallsBeforeInvalidBridge = authenticateInputs.length;
    const auditSearchCallsBeforeInvalidBridge = auditSearchInputs.length;
    const auditReadCallsBeforeInvalidBridge = auditReadInputs.length;
    const invalidAuditBridge = auditBridge as unknown as {
      search: unknown;
      read: unknown;
    };
    invalidAuditBridge.search = {};
    invalidAuditBridge.read = {};
    const invalidAuditSearch = await runtime.auditCollection.GET(
      new Request(`${allowedOrigin}/api/projects/project-a/audit`),
      auditProjectContext("project-a"),
    );
    assert.equal(invalidAuditSearch.status, 503);
    const invalidAuditRead = await runtime.auditItem.GET(
      new Request(`${allowedOrigin}/api/projects/project-a/audit/audit-bridge`),
      auditItemContext("project-a", "audit-bridge"),
    );
    assert.equal(invalidAuditRead.status, 503);
    assert.equal(authenticateInputs.length, auditAuthCallsBeforeInvalidBridge);
    assert.equal(auditSearchInputs.length, auditSearchCallsBeforeInvalidBridge);
    assert.equal(auditReadInputs.length, auditReadCallsBeforeInvalidBridge);
  } finally {
    await owner.stop();
  }
});
