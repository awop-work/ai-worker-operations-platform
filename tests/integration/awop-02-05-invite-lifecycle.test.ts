import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { after, before, test } from "node:test";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient, type Prisma } from "@prisma/client";

import type { HmacKeyResolver } from "@/src/auth/application-session-store.js";
import type {
  AuthServerInviteRouteDependencies,
} from "@/src/auth/server-bootstrap.js";
import type {
  ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization.js";
import type {
  ConfirmationCodeAuditAppendInput,
  ConfirmationCodeAuditAppendPort,
} from "@/src/control-server/confirmation-code/confirmation-code-verification-port.js";
import type {
  InviteAuditAppendInput,
  InviteAuditAppendPort,
} from "@/src/control-server/audit/audit-event-contract.js";
import type {
  InviteAcceptanceMembershipPort,
} from "@/src/control-server/invite/invite-acceptance.js";
import type {
  InviteLifecycleIssueInput,
  InviteLifecycleTokenReadInput,
  InviteMailPayload,
} from "@/src/control-server/invite/invite-lifecycle.js";
import type {
  MembershipAuditAppendInput,
  MembershipAuditAppendPort,
  MembershipCreateInput,
  MembershipRecord,
} from "@/src/control-server/persistence/membership-repository.js";
import type { ProjectCreateInput } from "@/src/control-server/persistence/project-repository.js";

type InviteRuntime = Readonly<{
  serverRuntimeOwner: typeof import("@/src/auth/server-runtime-owner.js");
  instrumentation: typeof import("@/src/instrumentation.js");
  csrf: typeof import("@/src/auth/csrf.js");
  sessionCookie: typeof import("@/src/auth/session-cookie.js");
  context: typeof import("@/src/control-server/persistence/project-context.js");
  project: typeof import("@/src/control-server/persistence/project-repository.js");
  authorization: typeof import("@/src/control-server/authorization/project-authorization.js");
  inviteContract: typeof import("@/src/control-server/invite/invite-contract.js");
  inviteLifecycle: typeof import("@/src/control-server/invite/invite-lifecycle.js");
  inviteRepository: typeof import("@/src/control-server/persistence/invite-repository.js");
  confirmationLifecycle: typeof import("@/src/control-server/confirmation-code/confirmation-code-lifecycle.js");
  confirmationRepository: typeof import("@/src/control-server/persistence/confirmation-code-repository.js");
  verification: typeof import("@/src/control-server/confirmation-code/confirmation-code-verification-port.js");
  acceptance: typeof import("@/src/control-server/invite/invite-acceptance.js");
  collection: typeof import("@/src/app/api/projects/[projectId]/invites/route.js");
  item: typeof import("@/src/app/api/projects/[projectId]/invites/[inviteId]/route.js");
  token: typeof import("@/src/app/api/invites/[token]/route.js");
  accept: typeof import("@/src/app/api/invites/[token]/accept/route.js");
  decline: typeof import("@/src/app/api/invites/[token]/decline/route.js");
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
const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const allowedOrigin = "http://localhost:3000";
const fixedNow = new Date("2026-08-31T00:00:00.000Z");
const futureIdleExpiry = new Date("2026-09-01T00:00:00.000Z");
const futureAbsoluteExpiry = new Date("2026-09-02T00:00:00.000Z");
const confirmationKey = Buffer.from(
  "awop-02-05-d3-confirmation-code-test-key",
  "utf8",
);

const keyResolver: HmacKeyResolver = Object.freeze({
  currentVersion: () => 1,
  versions: () => [1],
  resolve: () => confirmationKey,
});

function isDedicatedTestDatabaseUrl(
  value: string | undefined,
): value is string {
  if (value === undefined || value.length === 0) return false;

  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.replace(/^\[|\]$/gu, "");
    const databaseName = decodeURIComponent(parsed.pathname.slice(1));
    return (
      ["postgres:", "postgresql:"].includes(parsed.protocol) &&
      localHosts.has(hostname) &&
      databaseName === "awop_test"
    );
  } catch {
    return false;
  }
}

const databaseConfigurationValid = isDedicatedTestDatabaseUrl(testDatabaseUrl);
const databaseIntegrationAvailable =
  integrationOptIn && databaseConfigurationValid;

class DatabaseConfigurationError extends Error {
  constructor() {
    super("AWOP-02-05 dedicated database configuration is invalid.");
    this.name = "DatabaseConfigurationError";
  }
}

class DatabaseConnectionError extends Error {
  constructor() {
    super("AWOP-02-05 dedicated database is unavailable.");
    this.name = "DatabaseConnectionError";
  }
}

let prisma: PrismaClient | undefined;
let runtime: InviteRuntime | undefined;
let fixtureSequence = 0;
let createdRestoreGeneration: bigint | undefined;
const fixtureUsers = new Set<string>();
const fixtureProjects = new Set<string>();
const fixtureSessions = new Set<string>();

function loadedRuntime(): InviteRuntime {
  if (runtime === undefined) {
    throw new Error("Invite integration runtime is unavailable.");
  }
  return runtime;
}

function loadRuntime(): InviteRuntime {
  const runtimeSourceRoot = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../../src",
  );
  const { createJiti } = testRequire("jiti") as JitiPackage;
  const load = createJiti(import.meta.url, {
    alias: { "@/src": runtimeSourceRoot },
    tryNative: false,
  });
  const loadModule = <T>(modulePath: string): T =>
    load(resolve(runtimeSourceRoot, modulePath)) as T;

  return Object.freeze({
    serverRuntimeOwner: loadModule<InviteRuntime["serverRuntimeOwner"]>(
      "auth/server-runtime-owner",
    ),
    instrumentation: loadModule<InviteRuntime["instrumentation"]>(
      "instrumentation",
    ),
    csrf: loadModule<InviteRuntime["csrf"]>("auth/csrf"),
    sessionCookie: loadModule<InviteRuntime["sessionCookie"]>(
      "auth/session-cookie",
    ),
    context: loadModule<InviteRuntime["context"]>(
      "control-server/persistence/project-context",
    ),
    project: loadModule<InviteRuntime["project"]>(
      "control-server/persistence/project-repository",
    ),
    authorization: loadModule<InviteRuntime["authorization"]>(
      "control-server/authorization/project-authorization",
    ),
    inviteContract: loadModule<InviteRuntime["inviteContract"]>(
      "control-server/invite/invite-contract",
    ),
    inviteLifecycle: loadModule<InviteRuntime["inviteLifecycle"]>(
      "control-server/invite/invite-lifecycle",
    ),
    inviteRepository: loadModule<InviteRuntime["inviteRepository"]>(
      "control-server/persistence/invite-repository",
    ),
    confirmationLifecycle: loadModule<InviteRuntime["confirmationLifecycle"]>(
      "control-server/confirmation-code/confirmation-code-lifecycle",
    ),
    confirmationRepository: loadModule<InviteRuntime["confirmationRepository"]>(
      "control-server/persistence/confirmation-code-repository",
    ),
    verification: loadModule<InviteRuntime["verification"]>(
      "control-server/confirmation-code/confirmation-code-verification-port",
    ),
    acceptance: loadModule<InviteRuntime["acceptance"]>(
      "control-server/invite/invite-acceptance",
    ),
    collection: loadModule<InviteRuntime["collection"]>(
      "app/api/projects/[projectId]/invites/route",
    ),
    item: loadModule<InviteRuntime["item"]>(
      "app/api/projects/[projectId]/invites/[inviteId]/route",
    ),
    token: loadModule<InviteRuntime["token"]>(
      "app/api/invites/[token]/route",
    ),
    accept: loadModule<InviteRuntime["accept"]>(
      "app/api/invites/[token]/accept/route",
    ),
    decline: loadModule<InviteRuntime["decline"]>(
      "app/api/invites/[token]/decline/route",
    ),
  });
}

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new Error("Database integration is disabled.");
  }
  return prisma;
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function now(): Date {
  return cloneDate(fixedNow);
}

function safeJson(value: unknown): string {
  return JSON.stringify(value, (_key, nested) =>
    typeof nested === "bigint" ? nested.toString() : nested,
  );
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-02-05-d3-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return (
    BigInt(Date.now()) * 1_000_000n +
    BigInt(process.pid % 100_000) * 1_000n +
    BigInt(fixtureSequence)
  );
}

function hashInviteToken(token: string): string {
  return createHash("sha256")
    .update("awop-02-05-d3-invite-token\u0000", "utf8")
    .update(token, "utf8")
    .digest("hex");
}

class NoopMembershipAuditPort implements MembershipAuditAppendPort {
  readonly inputs: MembershipAuditAppendInput[] = [];

  async append(
    _transaction: Prisma.TransactionClient,
    input: MembershipAuditAppendInput,
  ): Promise<void> {
    this.inputs.push(input);
  }
}

class RecordingInviteAuditPort implements InviteAuditAppendPort {
  readonly inputs: InviteAuditAppendInput[] = [];
  readonly statusesObservedInsideTransaction: string[] = [];

  constructor(
    private readonly projectScopeWhere: (
      value: unknown,
    ) => Readonly<{ projectId: string }>,
  ) {}

  async append(
    transaction: Prisma.TransactionClient,
    input: InviteAuditAppendInput,
  ): Promise<never> {
    assert.equal(typeof input.inviteId, "string");
    const projectId = this.projectScopeWhere(input.projectContext).projectId;
    const row = await transaction.invite.findUnique({
      where: { inviteId: input.inviteId as string },
      select: { projectId: true, status: true },
    });
    assert.ok(row);
    assert.equal(row.projectId, projectId);
    this.statusesObservedInsideTransaction.push(row.status);
    this.inputs.push(input);
    return undefined as never;
  }
}

class FailingInviteAuditPort implements InviteAuditAppendPort {
  async append(): Promise<never> {
    throw new Error("injected Invite audit failure contains secret-code");
  }
}

class RecordingConfirmationAuditPort
  implements ConfirmationCodeAuditAppendPort
{
  readonly inputs: ConfirmationCodeAuditAppendInput[] = [];

  async append(
    _transaction: Prisma.TransactionClient,
    input: ConfirmationCodeAuditAppendInput,
  ): Promise<void> {
    this.inputs.push(input);
  }
}

class TransactionBoundMembershipPort implements InviteAcceptanceMembershipPort {
  constructor(
    private readonly projectScopeWhere: (
      value: unknown,
    ) => Readonly<{ projectId: string }>,
  ) {}

  async create(
    transaction: Prisma.TransactionClient,
    input: MembershipCreateInput,
  ): Promise<MembershipRecord> {
    const projectId = this.projectScopeWhere(input.projectContext).projectId;
    if (
      typeof input.userId !== "string" ||
      typeof input.roleKey !== "string" ||
      !(input.createdAt instanceof Date) ||
      !Number.isFinite(input.createdAt.getTime())
    ) {
      throw new Error("membership fixture input is invalid");
    }
    const actorId =
      input.actorKind === "USER" && typeof input.actorId === "string"
        ? input.actorId
        : null;
    const row = await transaction.membership.create({
      data: {
        projectId,
        userId: input.userId,
        roleKey: input.roleKey,
        status: "ACTIVE",
        joinedAt: cloneDate(input.createdAt),
        leftAt: null,
        changedByUserId: actorId,
        version: 0,
        createdAt: cloneDate(input.createdAt),
        updatedAt: cloneDate(input.createdAt),
      },
    });
    return Object.freeze({
      projectId: row.projectId,
      userId: row.userId,
      roleKey: row.roleKey as MembershipRecord["roleKey"],
      status: row.status as MembershipRecord["status"],
      joinedAt: cloneDate(row.joinedAt),
      leftAt: row.leftAt === null ? null : cloneDate(row.leftAt),
      changedByUserId: row.changedByUserId,
      version: row.version,
      createdAt: cloneDate(row.createdAt),
      updatedAt: cloneDate(row.updatedAt),
    });
  }
}

type SessionFixture = Readonly<{
  material: string;
  applicationSessionId: string;
  session: ProjectAuthorizationSession;
}>;

type ProjectFixture = Readonly<{
  projectId: string;
  projectName: string;
  projectContext: ReturnType<InviteRuntime["context"]["createProjectContext"]>;
  restoreGeneration: bigint;
  adminUserId: string;
  adminSession: SessionFixture;
  inviteeUserId: string;
  inviteeSession: SessionFixture;
}>;

async function currentRestoreGeneration(): Promise<bigint> {
  const current = await database().restoreGeneration.findFirst({
    where: { isCurrent: true },
    select: { generation: true },
  });
  if (current !== null) return current.generation;

  const generation = 0n;
  await database().restoreGeneration.create({
    data: {
      generation,
      isCurrent: true,
      activatedAt: now(),
      reasonCode: "AWOP_02_05_D3_TEST_FIXTURE",
    },
  });
  createdRestoreGeneration = generation;
  return generation;
}

async function insertUser(userId: string): Promise<void> {
  fixtureUsers.add(userId);
  await database().user.create({
    data: {
      userId,
      githubNumericId: nextGithubId(),
      githubAccountName: nextId("github-account"),
    },
  });
}

async function createSession(
  userId: string,
  restoreGeneration: bigint,
): Promise<SessionFixture> {
  const material = nextId("session-material");
  const applicationSessionId = nextId("application-session");
  fixtureSessions.add(applicationSessionId);
  await database().applicationSession.create({
    data: {
      applicationSessionId,
      materialDigest: material,
      hmacEnvironment: "test",
      hmacPurpose: "application-session",
      digestVersion: 1,
      userId,
      restoreGeneration,
      status: "ACTIVE",
      issuedAt: now(),
      lastActivityAt: now(),
      idleExpiresAt: cloneDate(futureIdleExpiry),
      absoluteExpiresAt: cloneDate(futureAbsoluteExpiry),
      version: 0,
    },
  });
  return Object.freeze({
    material,
    applicationSessionId,
    session: Object.freeze({
      applicationSessionId,
      userId,
      restoreGeneration,
      idleExpiresAt: cloneDate(futureIdleExpiry),
      absoluteExpiresAt: cloneDate(futureAbsoluteExpiry),
    }),
  });
}

function projectCreateInput(
  projectId: string,
  projectName: string,
  adminUserId: string,
  restoreGeneration: bigint,
): ProjectCreateInput {
  return {
    projectContext: loadedRuntime().context.createProjectContext(projectId),
    actorKind: "USER",
    actorId: adminUserId,
    restoreGeneration: Number(restoreGeneration),
    safeMetadata: { source: "awop-02-05-d3-invite-integration" },
    createdAt: now(),
    name: projectName,
  };
}

async function createProjectFixture(): Promise<ProjectFixture> {
  const restoreGeneration = await currentRestoreGeneration();
  const adminUserId = nextId("admin");
  const inviteeUserId = nextId("invitee");
  const projectId = nextId("project");
  const projectName = nextId("private-project-name");
  fixtureProjects.add(projectId);
  await insertUser(adminUserId);
  await insertUser(inviteeUserId);

  const currentRuntime = loadedRuntime();
  const projectRepository = new currentRuntime.project.ProjectRepository(
    database(),
    new NoopMembershipAuditPort(),
  );
  await projectRepository.create(
    projectCreateInput(projectId, projectName, adminUserId, restoreGeneration),
  );
  const adminSession = await createSession(adminUserId, restoreGeneration);
  const inviteeSession = await createSession(inviteeUserId, restoreGeneration);

  return Object.freeze({
    projectId,
    projectName,
    projectContext: loadedRuntime().context.createProjectContext(projectId),
    restoreGeneration,
    adminUserId,
    adminSession,
    inviteeUserId,
    inviteeSession,
  });
}

function sessionHeaders(material: string, withCsrf = false): Headers {
  const currentRuntime = loadedRuntime();
  const sessionCookie =
    currentRuntime.sessionCookie.serializeApplicationSessionCookie(material, {
      secure: false,
      idleExpiresAt: futureIdleExpiry,
      absoluteExpiresAt: futureAbsoluteExpiry,
    });
  const csrfToken = currentRuntime.csrf.generateCsrfToken();
  const csrfCookie = currentRuntime.csrf.serializeCsrfCookie(csrfToken, {
    secure: false,
  });
  const headers = new Headers({ cookie: `${sessionCookie}; ${csrfCookie}` });
  if (withCsrf) {
    headers.set(currentRuntime.csrf.CSRF_TOKEN_HEADER_NAME, csrfToken);
    headers.set("origin", allowedOrigin);
  }
  return headers;
}

function authenticateFor(
  materialToSession: ReadonlyMap<string, string>,
): (
  material: string,
  ) => Promise<ProjectAuthorizationSession | null> {
  return async (material: string): Promise<ProjectAuthorizationSession | null> => {
    const applicationSessionId = materialToSession.get(material);
    if (applicationSessionId === undefined) return null;
    const row = await database().applicationSession.findUnique({
      where: { applicationSessionId },
      select: {
        applicationSessionId: true,
        userId: true,
        restoreGeneration: true,
        idleExpiresAt: true,
        absoluteExpiresAt: true,
        status: true,
      },
    });
    if (row === null || row.status !== "ACTIVE") return null;
    return Object.freeze({
      applicationSessionId: row.applicationSessionId,
      userId: row.userId,
      restoreGeneration: row.restoreGeneration,
      idleExpiresAt: cloneDate(row.idleExpiresAt),
      absoluteExpiresAt: cloneDate(row.absoluteExpiresAt),
    });
  };
}

type HarnessOptions = Readonly<{
  materialToSession: ReadonlyMap<string, string>;
  acceptanceAuditAppendPort?: InviteAuditAppendPort;
}>;

type ApiHarness = Readonly<{
  collection: ReturnType<InviteRuntime["collection"]["createInviteCollectionRoute"]>;
  item: ReturnType<InviteRuntime["item"]["createInviteItemRoute"]>;
  token: ReturnType<InviteRuntime["token"]["createInviteTokenReadRoute"]>;
  accept: ReturnType<InviteRuntime["accept"]["createInviteAcceptRoute"]>;
  decline: ReturnType<InviteRuntime["decline"]["createInviteDeclineRoute"]>;
  inviteLifecycle: InstanceType<InviteRuntime["inviteLifecycle"]["InviteLifecycle"]>;
  mails: InviteMailPayload[];
  tokenMaterials: Array<Readonly<{ token: string; tokenHash: string }>>;
  inviteAudits: RecordingInviteAuditPort;
  confirmationAudits: RecordingConfirmationAuditPort;
}>;

function createHarness(options: HarnessOptions): ApiHarness {
  const currentRuntime = loadedRuntime();
  const projectScopeWhere = currentRuntime.context.projectScopeWhere;
  const inviteAudits = new RecordingInviteAuditPort(projectScopeWhere);
  const confirmationAudits = new RecordingConfirmationAuditPort();
  const mails: InviteMailPayload[] = [];
  const tokenMaterials: Array<Readonly<{ token: string; tokenHash: string }>> = [];
  const authorization = currentRuntime.authorization.createProjectAuthorization(
    database(),
    undefined,
    { now },
  );
  const tokenIssuer = {
    issue: () => {
      const token = nextId("invite-token");
      const tokenHash = hashInviteToken(token);
      const material = Object.freeze({ token, tokenHash });
      tokenMaterials.push(material);
      return material;
    },
  };
  const inviteLifecycle = new currentRuntime.inviteLifecycle.InviteLifecycle(
    database(),
    {
      authorization,
      auditAppendPort: inviteAudits,
      inviteRepository: currentRuntime.inviteRepository.createInviteRepository(
        database(),
        { now },
      ),
      mailAdapter: {
        send: async (input: InviteMailPayload): Promise<void> => {
          mails.push(input);
        },
      },
      mailDeliveryRecorder: {
        record: async (): Promise<void> => undefined,
      },
      now,
      tokenIssuer,
    },
  );
  const verification =
    new currentRuntime.verification.ConfirmationCodeVerificationPort({
      environment: "test",
      keyResolver,
      auditAppendPort: confirmationAudits,
      now,
    });
  const acceptance = new currentRuntime.acceptance.InviteAcceptance(
    database(),
    {
      confirmationCodeVerificationPort: verification,
      membershipPort: new TransactionBoundMembershipPort(projectScopeWhere),
      auditAppendPort:
        options.acceptanceAuditAppendPort ?? inviteAudits,
      now,
    },
  );
  const authenticate = authenticateFor(options.materialToSession);
  const resolveTarget = async ({ tokenHash }: Readonly<{ tokenHash: string }>) => {
    const row = await database().invite.findUnique({
      where: { tokenHash },
      select: { inviteId: true, projectId: true, version: true },
    });
    return row === null
      ? null
      : Object.freeze({
          projectContext: currentRuntime.context.createProjectContext(
            row.projectId,
          ),
          inviteId: row.inviteId,
          expectedVersion: row.version,
        });
  };
  const readAdmin = async ({
    projectContext,
    inviteId,
  }: Readonly<{ projectContext: unknown; inviteId: string }>) => {
    const projectId = projectScopeWhere(projectContext).projectId;
    const row = await database().invite.findUnique({
      where: {
        projectId_inviteId: { projectId, inviteId },
      },
    });
    if (row === null) return null;
    return Object.freeze({
      projectId: row.projectId,
      inviteId: row.inviteId,
      recipientEmail: row.recipientEmail,
      roleKey: row.roleKey,
      status: row.status,
      expiresAt: cloneDate(row.expiresAt),
      version: row.version,
    }) as never;
  };

  return Object.freeze({
    collection: currentRuntime.collection.createInviteCollectionRoute({
      authenticate,
      authorize: (input) => authorization.authorize(input),
      issue: (input: InviteLifecycleIssueInput) => inviteLifecycle.issue(input),
      reissue: (input: InviteLifecycleIssueInput) =>
        inviteLifecycle.reissue(input),
      allowedOrigin,
    }),
    item: currentRuntime.item.createInviteItemRoute({
      authenticate,
      authorize: (input) => authorization.authorize(input),
      read: readAdmin,
      revoke: (input) => inviteLifecycle.revoke(input),
      allowedOrigin,
    }),
    token: currentRuntime.token.createInviteTokenReadRoute({
      hashToken: hashInviteToken,
      readByTokenHash: (input: InviteLifecycleTokenReadInput) =>
        inviteLifecycle.readByTokenHash(input),
      now,
    }),
    accept: currentRuntime.accept.createInviteAcceptRoute({
      authenticate,
      hashToken: hashInviteToken,
      resolveTarget,
      accept: (input) => acceptance.accept(input),
      allowedOrigin,
    }),
    decline: currentRuntime.decline.createInviteDeclineRoute({
      authenticate,
      hashToken: hashInviteToken,
      resolveTarget,
      decline: (input) => inviteLifecycle.decline(input),
      allowedOrigin,
    }),
    inviteLifecycle,
    mails,
    tokenMaterials,
    inviteAudits,
    confirmationAudits,
  });
}

function projectRouteContext(projectId: string): {
  params: Promise<{ projectId: string }>;
} {
  return { params: Promise.resolve({ projectId }) };
}

function itemRouteContext(projectId: string, inviteId: string): {
  params: Promise<{ projectId: string; inviteId: string }>;
} {
  return { params: Promise.resolve({ projectId, inviteId }) };
}

function tokenRouteContext(token: string): {
  params: Promise<{ token: string }>;
} {
  return { params: Promise.resolve({ token }) };
}

function issueRequest(
  projectId: string,
  material: string,
  input: Readonly<Record<string, unknown>>,
): Request {
  return new Request(
    `http://localhost/api/projects/${encodeURIComponent(projectId)}/invites`,
    {
      method: "POST",
      headers: sessionHeaders(material, true),
      body: JSON.stringify(input),
    },
  );
}

function revokeRequest(
  projectId: string,
  inviteId: string,
  material: string,
  expectedVersion: number,
): Request {
  return new Request(
    `http://localhost/api/projects/${encodeURIComponent(projectId)}/invites/${encodeURIComponent(inviteId)}`,
    {
      method: "DELETE",
      headers: sessionHeaders(material, true),
      body: JSON.stringify({ expectedVersion }),
    },
  );
}

function acceptRequest(token: string, material: string, code: string): Request {
  return new Request(
    `http://localhost/api/invites/${encodeURIComponent(token)}/accept`,
    {
      method: "POST",
      headers: sessionHeaders(material, true),
      body: JSON.stringify({ code }),
    },
  );
}

function declineRequest(token: string, material: string): Request {
  return new Request(
    `http://localhost/api/invites/${encodeURIComponent(token)}/decline`,
    {
      method: "POST",
      headers: sessionHeaders(material, true),
    },
  );
}

async function bodyOf(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>;
}

async function issueInvite(
  harness: ApiHarness,
  fixture: ProjectFixture,
  recipientEmail: string,
  roleKey: "MEMBER" | "VIEWER",
  reissue = false,
): Promise<Readonly<{ inviteId: string; token: string; body: Record<string, unknown> }>> {
  const response = await harness.collection.POST(
    issueRequest(fixture.projectId, fixture.adminSession.material, {
      recipientEmail,
      roleKey,
      ...(reissue ? { reissue: true } : {}),
    }),
    projectRouteContext(fixture.projectId),
  );
  assert.equal(response.status, 201);
  const body = await bodyOf(response);
  assert.equal(typeof body.inviteId, "string");
  assert.equal(body.token, undefined);
  const mail = harness.mails.at(-1);
  assert.ok(mail);
  assert.equal(mail.recipientEmail, recipientEmail.toLowerCase());
  return Object.freeze({
    inviteId: body.inviteId as string,
    token: mail.token,
    body,
  });
}

async function issueConfirmationCode(
  fixture: ProjectFixture,
  inviteId: string,
): Promise<string> {
  const row = await database().invite.findUnique({
    where: { inviteId },
  });
  assert.ok(row);
  const currentRuntime = loadedRuntime();
  const lifecycle = new currentRuntime.confirmationLifecycle.ConfirmationCodeLifecycle(
    currentRuntime.confirmationRepository.createConfirmationCodeRepository(
      database(),
      { now, environment: "test" },
    ),
    { now },
  );
  const issued = await lifecycle.issue({
    projectContext: fixture.projectContext,
    inviteId,
    canonicalEmail: row.recipientEmail,
    userId: fixture.inviteeUserId,
    hmacEnvironment: "test",
    restoreGeneration: fixture.restoreGeneration,
    keyResolver,
  });
  assert.equal(issued.outcome, "ISSUED");
  if (issued.outcome !== "ISSUED") {
    throw new Error("confirmation fixture issuance failed");
  }
  return issued.code;
}

async function cleanupFixtures(): Promise<void> {
  if (prisma === undefined) return;
  const client = prisma;
  const projectIds = [...fixtureProjects];
  const userIds = [...fixtureUsers];
  const sessionIds = [...fixtureSessions];

  if (sessionIds.length > 0) {
    await client.applicationSession.deleteMany({
      where: { applicationSessionId: { in: sessionIds } },
    });
    assert.equal(
      await client.applicationSession.count({
        where: { applicationSessionId: { in: sessionIds } },
      }),
      0,
    );
  }
  if (projectIds.length > 0) {
    await client.confirmationCode.deleteMany({
      where: { projectId: { in: projectIds } },
    });
    await client.invite.deleteMany({
      where: { projectId: { in: projectIds } },
    });
    await client.membership.deleteMany({
      where: { projectId: { in: projectIds } },
    });
    await client.projectRolePermission.deleteMany({
      where: { projectId: { in: projectIds } },
    });
    await client.projectRole.deleteMany({
      where: { projectId: { in: projectIds } },
    });
    await client.project.deleteMany({
      where: { projectId: { in: projectIds } },
    });
    assert.equal(
      await client.confirmationCode.count({
        where: { projectId: { in: projectIds } },
      }),
      0,
    );
    assert.equal(
      await client.invite.count({ where: { projectId: { in: projectIds } } }),
      0,
    );
    assert.equal(
      await client.membership.count({
        where: { projectId: { in: projectIds } },
      }),
      0,
    );
    assert.equal(
      await client.project.count({ where: { projectId: { in: projectIds } } }),
      0,
    );
  }
  if (userIds.length > 0) {
    await client.user.deleteMany({ where: { userId: { in: userIds } } });
    assert.equal(
      await client.user.count({ where: { userId: { in: userIds } } }),
      0,
    );
  }
  if (createdRestoreGeneration !== undefined) {
    await client.restoreGeneration.delete({
      where: { generation: createdRestoreGeneration },
    });
    createdRestoreGeneration = undefined;
  }
}

before(async () => {
  if (integrationOptIn && !databaseConfigurationValid) {
    throw new DatabaseConfigurationError();
  }
  if (!databaseIntegrationAvailable) return;
  assert.ok(testDatabaseUrl);
  runtime = loadRuntime();
  try {
    prisma = new PrismaClient({
      datasources: { db: { url: testDatabaseUrl } },
    });
    await prisma.$connect();
  } catch {
    if (prisma !== undefined) {
      await prisma.$disconnect().catch(() => undefined);
      prisma = undefined;
    }
    throw new DatabaseConnectionError();
  }
});

after(async () => {
  if (prisma === undefined) return;
  try {
    await cleanupFixtures();
  } finally {
    await prisma.$disconnect();
    prisma = undefined;
    runtime = undefined;
  }
});

test(
  "dedicated integration requires the loopback awop_test database",
  { skip: !integrationOptIn },
  () => {
    assert.equal(databaseConfigurationValid, true);
  },
);

test("process-owned runtime forwards Invite bridge to exported Token Read", async () => {
  const currentRuntime = runtime ?? loadRuntime();
  const inviteView = Object.freeze({
    inviteId: "composition-invite",
    recipientEmail: "recipient@example.test",
    roleKey: "MEMBER" as const,
    status: "PENDING" as const,
    expiresAt: cloneDate(futureAbsoluteExpiry),
  });
  const denied = Object.freeze({ outcome: "DENIED" as const });
  let readCalls = 0;
  const invite: AuthServerInviteRouteDependencies = Object.freeze({
    admin: Object.freeze({
      authenticate: async () => null,
      authorize: async () => denied,
      issue: async () => denied,
      reissue: async () => denied,
      read: async () => null,
      revoke: async () => denied,
      allowedOrigin,
    }),
    token: Object.freeze({
      authenticate: async () => null,
      hashToken: () => "composition-token-hash",
      readByTokenHash: async (input: Readonly<{ tokenHash: string }>) => {
        readCalls += 1;
        assert.deepEqual(input, { tokenHash: "composition-token-hash" });
        return inviteView;
      },
      now,
      resolveTarget: async () => null,
      accept: async () => denied,
      decline: async () => denied,
      allowedOrigin,
    }),
  });
  const ownerClient = {
    $disconnect: async () => undefined,
  } as PrismaClient;
  const owner = currentRuntime.serverRuntimeOwner.createAuthServerRuntimeOwner({
    createPrismaClient: () => ownerClient,
    hmacEnvironment: "test",
    keyResolver,
    appBaseUrl: allowedOrigin,
    secure: false,
    now,
    invite,
  });

  currentRuntime.instrumentation.configureAuthServerRuntimeOwner(owner);

  try {
    const route = await owner.start();
    assert.equal(route.invite, invite);

    const response = await currentRuntime.token.GET(
      new Request("http://localhost/api/invites/composition-token"),
      tokenRouteContext("composition-token"),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      status: "PENDING",
      expiresAt: futureAbsoluteExpiry.toISOString(),
    });
    assert.equal(readCalls, 1);
  } finally {
    await owner.stop();
  }
});

test(
  "the dedicated migration keeps Invite token material opaque",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const migrations = await database().$queryRaw<
      Array<{ migration_name: string }>
    >`
      SELECT migration_name
      FROM "_prisma_migrations"
      WHERE migration_name IN (
        '00000000000007_awop_02_05_invite_persistence',
        '00000000000011_awop_02_06_confirmation_code'
      )
        AND finished_at IS NOT NULL
        AND rolled_back_at IS NULL
    `;
    assert.deepEqual(
      migrations.map(({ migration_name: migrationName }) => migrationName).sort(),
      [
        "00000000000007_awop_02_05_invite_persistence",
        "00000000000011_awop_02_06_confirmation_code",
      ],
    );
    const columns = await database().$queryRaw<
      Array<{ column_name: string }>
    >`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'invites'
      ORDER BY ordinal_position
    `;
    const names = columns.map(({ column_name: columnName }) => columnName);
    assert.equal(names.includes("token"), false);
    assert.equal(names.includes("token_hash"), true);
    assert.equal(names.includes("expires_at"), true);
  },
);

test(
  "Admin issue accepts an unregistered recipient and Token Read stays minimal",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createProjectFixture();
    const recipientEmail = "unregistered@example.test";
    const harness = createHarness({
      materialToSession: new Map([
        [fixture.adminSession.material, fixture.adminSession.applicationSessionId],
      ]),
    });
    const issued = await issueInvite(
      harness,
      fixture,
      recipientEmail,
      "MEMBER",
    );

    const responseJson = safeJson(issued.body);
    assert.equal(responseJson.includes(fixture.projectId), false);
    assert.equal(responseJson.includes(fixture.projectName), false);
    assert.equal(responseJson.includes(issued.token), false);
    const mail = harness.mails.at(-1);
    assert.ok(mail);
    const mailJson = safeJson(mail);
    assert.equal(mailJson.includes(fixture.projectId), false);
    assert.equal(mailJson.includes(fixture.projectName), false);
    assert.equal(mailJson.includes("MEMBER"), false);
    assert.equal(typeof mail.token, "string");

    const stored = await database().invite.findUnique({
      where: { inviteId: issued.inviteId },
    });
    assert.ok(stored);
    assert.equal(stored.tokenHash, hashInviteToken(mail.token));
    assert.equal(stored.tokenHash.includes(mail.token), false);

    const readResponse = await harness.token.GET(
      new Request(`http://localhost/api/invites/${encodeURIComponent(issued.token)}`),
      tokenRouteContext(issued.token),
    );
    assert.equal(readResponse.status, 200);
    const readBody = await bodyOf(readResponse);
    assert.deepEqual(Object.keys(readBody).sort(), ["expiresAt", "status"]);
    assert.equal(readBody.status, "PENDING");
    const readJson = safeJson(readBody);
    assert.equal(readJson.includes(fixture.projectId), false);
    assert.equal(readJson.includes(fixture.projectName), false);
    assert.equal(readJson.includes(recipientEmail), false);
    assert.equal(readJson.includes("MEMBER"), false);
    assert.equal(readJson.includes(issued.token), false);
  },
);

test(
  "reissue revokes the old Token and item DELETE revokes only the current Invite",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createProjectFixture();
    const harness = createHarness({
      materialToSession: new Map([
        [fixture.adminSession.material, fixture.adminSession.applicationSessionId],
      ]),
    });
    const first = await issueInvite(
      harness,
      fixture,
      "reissue@example.test",
      "MEMBER",
    );
    const replacement = await issueInvite(
      harness,
      fixture,
      "REISSUE@example.test",
      "VIEWER",
      true,
    );

    const oldRow = await database().invite.findUnique({
      where: { inviteId: first.inviteId },
    });
    const replacementRow = await database().invite.findUnique({
      where: { inviteId: replacement.inviteId },
    });
    assert.equal(oldRow?.status, "REVOKED");
    assert.equal(replacementRow?.status, "PENDING");
    assert.equal(replacementRow?.version, 0);

    const oldRead = await harness.token.GET(
      new Request(`http://localhost/api/invites/${encodeURIComponent(first.token)}`),
      tokenRouteContext(first.token),
    );
    assert.equal(oldRead.status, 404);
    const itemRead = await harness.item.GET(
      new Request("http://localhost/api/projects/item", {
        headers: sessionHeaders(fixture.adminSession.material),
      }),
      itemRouteContext(fixture.projectId, replacement.inviteId),
    );
    assert.equal(itemRead.status, 200);
    assert.deepEqual(await bodyOf(itemRead), {
      inviteId: replacement.inviteId,
      recipientEmail: "reissue@example.test",
      roleKey: "VIEWER",
      status: "PENDING",
      expiresAt: replacement.body.expiresAt,
      version: 0,
    });

    const revoked = await harness.item.DELETE(
      revokeRequest(
        fixture.projectId,
        replacement.inviteId,
        fixture.adminSession.material,
        0,
      ),
      itemRouteContext(fixture.projectId, replacement.inviteId),
    );
    assert.equal(revoked.status, 200);
    assert.equal((await bodyOf(revoked)).status, "REVOKED");
    const replacementRead = await harness.token.GET(
      new Request(
        `http://localhost/api/invites/${encodeURIComponent(replacement.token)}`,
      ),
      tokenRouteContext(replacement.token),
    );
    assert.equal(replacementRead.status, 404);
    assert.deepEqual(
      harness.inviteAudits.inputs.map((input) => input.eventKind),
      ["INVITE_ISSUED", "INVITE_REISSUED", "INVITE_REVOKED"],
    );
  },
);

test(
  "Decline transitions a matching Invite once and does not expose Project data",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createProjectFixture();
    const materialToSession = new Map([
      [fixture.adminSession.material, fixture.adminSession.applicationSessionId],
      [fixture.inviteeSession.material, fixture.inviteeSession.applicationSessionId],
    ]);
    const harness = createHarness({ materialToSession });
    const issued = await issueInvite(
      harness,
      fixture,
      "decline@example.test",
      "MEMBER",
    );

    const response = await harness.decline.POST(
      declineRequest(issued.token, fixture.inviteeSession.material),
      tokenRouteContext(issued.token),
    );
    assert.equal(response.status, 200);
    const responseBody = await bodyOf(response);
    assert.deepEqual(responseBody, { status: "DECLINED" });
    const responseText = safeJson(responseBody);
    assert.equal(responseText.includes(fixture.projectId), false);
    const row = await database().invite.findUnique({
      where: { inviteId: issued.inviteId },
    });
    assert.equal(row?.status, "DECLINED");

    const replay = await harness.decline.POST(
      declineRequest(issued.token, fixture.inviteeSession.material),
      tokenRouteContext(issued.token),
    );
    assert.equal(replay.status, 404);
    assert.equal(
      harness.inviteAudits.inputs.filter(
        (input) => input.eventKind === "INVITE_DECLINED",
      ).length,
      1,
    );
  },
);

test(
  "Accept consumes the Code, creates one Membership, and returns a minimal result",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createProjectFixture();
    const materialToSession = new Map([
      [fixture.adminSession.material, fixture.adminSession.applicationSessionId],
      [fixture.inviteeSession.material, fixture.inviteeSession.applicationSessionId],
    ]);
    const harness = createHarness({ materialToSession });
    const issued = await issueInvite(
      harness,
      fixture,
      "accept@example.test",
      "MEMBER",
    );
    const code = await issueConfirmationCode(fixture, issued.inviteId);

    const response = await harness.accept.POST(
      acceptRequest(issued.token, fixture.inviteeSession.material, code),
      tokenRouteContext(issued.token),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(await bodyOf(response), { status: "ACCEPTED" });
    const row = await database().invite.findUnique({
      where: { inviteId: issued.inviteId },
    });
    assert.equal(row?.status, "ACCEPTED");
    const membership = await database().membership.findUnique({
      where: {
        projectId_userId: {
          projectId: fixture.projectId,
          userId: fixture.inviteeUserId,
        },
      },
    });
    assert.equal(membership?.roleKey, "MEMBER");
    assert.equal(membership?.status, "ACTIVE");
    assert.equal(
      await database().membership.count({
        where: { projectId: fixture.projectId, userId: fixture.inviteeUserId },
      }),
      1,
    );
    const codeRow = await database().confirmationCode.findFirst({
      where: { projectId: fixture.projectId, inviteId: issued.inviteId },
      orderBy: { generation: "desc" },
    });
    assert.equal(codeRow?.status, "CONSUMED");
    const responseText = safeJson({ status: "ACCEPTED" });
    assert.equal(responseText.includes(fixture.projectId), false);
    assert.equal(responseText.includes(issued.token), false);
    assert.equal(responseText.includes(code), false);

    const replay = await harness.accept.POST(
      acceptRequest(issued.token, fixture.inviteeSession.material, code),
      tokenRouteContext(issued.token),
    );
    assert.equal(replay.status, 404);
    assert.deepEqual(
      harness.inviteAudits.inputs.map((input) => input.eventKind),
      ["INVITE_ISSUED", "INVITE_ACCEPTED"],
    );
  },
);

test(
  "Accept denies when the issuing Admin is no longer an Admin before verification",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createProjectFixture();
    const materialToSession = new Map([
      [fixture.adminSession.material, fixture.adminSession.applicationSessionId],
      [fixture.inviteeSession.material, fixture.inviteeSession.applicationSessionId],
    ]);
    const harness = createHarness({ materialToSession });
    const issued = await issueInvite(
      harness,
      fixture,
      "issuer-demoted@example.test",
      "MEMBER",
    );
    const code = await issueConfirmationCode(fixture, issued.inviteId);
    await database().membership.update({
      where: {
        projectId_userId: {
          projectId: fixture.projectId,
          userId: fixture.adminUserId,
        },
      },
      data: { roleKey: "MEMBER" },
    });

    const response = await harness.accept.POST(
      acceptRequest(issued.token, fixture.inviteeSession.material, code),
      tokenRouteContext(issued.token),
    );
    assert.equal(response.status, 404);
    const invite = await database().invite.findUnique({
      where: { inviteId: issued.inviteId },
    });
    assert.equal(invite?.status, "PENDING");
    const confirmation = await database().confirmationCode.findFirst({
      where: { projectId: fixture.projectId, inviteId: issued.inviteId },
    });
    assert.equal(confirmation?.status, "PENDING");
    assert.equal(
      await database().membership.count({
        where: { projectId: fixture.projectId, userId: fixture.inviteeUserId },
      }),
      0,
    );
    assert.equal(
      harness.inviteAudits.inputs.some(
        (input) => input.eventKind === "INVITE_ACCEPTED",
      ),
      false,
    );
  },
);

test(
  "Invite acceptance Audit failure rolls back Invite, Code, and Membership",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createProjectFixture();
    const materialToSession = new Map([
      [fixture.adminSession.material, fixture.adminSession.applicationSessionId],
      [fixture.inviteeSession.material, fixture.inviteeSession.applicationSessionId],
    ]);
    const issueHarness = createHarness({ materialToSession });
    const issued = await issueInvite(
      issueHarness,
      fixture,
      "rollback@example.test",
      "MEMBER",
    );
    const code = await issueConfirmationCode(fixture, issued.inviteId);
    const rollbackHarness = createHarness({
      materialToSession,
      acceptanceAuditAppendPort: new FailingInviteAuditPort(),
    });

    const response = await rollbackHarness.accept.POST(
      acceptRequest(issued.token, fixture.inviteeSession.material, code),
      tokenRouteContext(issued.token),
    );
    assert.equal(response.status, 503);
    const errorBody = await bodyOf(response);
    assert.deepEqual(errorBody, { error: "INVITE_UNAVAILABLE" });
    const errorText = safeJson(errorBody);
    assert.equal(errorText.includes(fixture.projectId), false);
    assert.equal(errorText.includes(issued.token), false);
    assert.equal(errorText.includes(code), false);
    const invite = await database().invite.findUnique({
      where: { inviteId: issued.inviteId },
    });
    assert.equal(invite?.status, "PENDING");
    const confirmation = await database().confirmationCode.findFirst({
      where: { projectId: fixture.projectId, inviteId: issued.inviteId },
    });
    assert.equal(confirmation?.status, "PENDING");
    assert.equal(
      await database().membership.count({
        where: { projectId: fixture.projectId, userId: fixture.inviteeUserId },
      }),
      0,
    );
  },
);

test(
  "concurrent Accept requests create exactly one Membership",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createProjectFixture();
    const materialToSession = new Map([
      [fixture.adminSession.material, fixture.adminSession.applicationSessionId],
      [fixture.inviteeSession.material, fixture.inviteeSession.applicationSessionId],
    ]);
    const firstHarness = createHarness({ materialToSession });
    const secondHarness = createHarness({ materialToSession });
    const issued = await issueInvite(
      firstHarness,
      fixture,
      "concurrent@example.test",
      "MEMBER",
    );
    const code = await issueConfirmationCode(fixture, issued.inviteId);

    const responses = await Promise.all([
      firstHarness.accept.POST(
        acceptRequest(issued.token, fixture.inviteeSession.material, code),
        tokenRouteContext(issued.token),
      ),
      secondHarness.accept.POST(
        acceptRequest(issued.token, fixture.inviteeSession.material, code),
        tokenRouteContext(issued.token),
      ),
    ]);
    const statuses = responses.map(({ status }) => status);
    assert.equal(statuses.filter((status) => status === 200).length, 1);
    assert.equal(
      statuses.filter((status) => status === 404 || status === 409).length,
      1,
    );
    assert.equal(
      await database().membership.count({
        where: { projectId: fixture.projectId, userId: fixture.inviteeUserId },
      }),
      1,
    );
    assert.equal(
      (
        await database().invite.findUnique({
          where: { inviteId: issued.inviteId },
        })
      )?.status,
      "ACCEPTED",
    );
    assert.equal(
      (
        await database().confirmationCode.findFirst({
          where: { projectId: fixture.projectId, inviteId: issued.inviteId },
        })
      )?.status,
      "CONSUMED",
    );
  },
);

test(
  "expiry equality and cross-Project selectors fail closed",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createProjectFixture();
    const materialToSession = new Map([
      [fixture.adminSession.material, fixture.adminSession.applicationSessionId],
      [fixture.inviteeSession.material, fixture.inviteeSession.applicationSessionId],
    ]);
    const harness = createHarness({ materialToSession });
    const issued = await issueInvite(
      harness,
      fixture,
      "boundary@example.test",
      "MEMBER",
    );
    const row = await database().invite.findUnique({
      where: { inviteId: issued.inviteId },
      select: { expiresAt: true },
    });
    assert.ok(row);
    const expiryRoute = loadedRuntime().token.createInviteTokenReadRoute({
      hashToken: hashInviteToken,
      readByTokenHash: (input) => harness.inviteLifecycle.readByTokenHash(input),
      now: () => cloneDate(row.expiresAt),
    });
    const expired = await expiryRoute.GET(
      new Request(`http://localhost/api/invites/${encodeURIComponent(issued.token)}`),
      tokenRouteContext(issued.token),
    );
    assert.equal(expired.status, 404);

    const foreignFixture = await createProjectFixture();
    const foreignResponse = await harness.collection.POST(
      issueRequest(foreignFixture.projectId, fixture.adminSession.material, {
        recipientEmail: "foreign@example.test",
        roleKey: "MEMBER",
      }),
      projectRouteContext(foreignFixture.projectId),
    );
    assert.equal(foreignResponse.status, 403);
    const foreignText = safeJson(await bodyOf(foreignResponse));
    assert.equal(foreignText.includes(foreignFixture.projectId), false);
    assert.equal(foreignText.includes(foreignFixture.projectName), false);

    const unknownToken = "unknown-token";
    const unknown = await harness.token.GET(
      new Request(`http://localhost/api/invites/${unknownToken}`),
      tokenRouteContext(unknownToken),
    );
    assert.equal(unknown.status, 404);
  },
);
