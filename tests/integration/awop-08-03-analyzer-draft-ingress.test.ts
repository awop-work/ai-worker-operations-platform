import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import {
  CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED_CODE,
  CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE,
  CHANGE_SET_DRAFT_INGRESS_TASK_REPOSITORY_CONFLICT_CODE,
  ChangeSetDraftIngress,
  ChangeSetDraftIngressError,
  type CurrentMapVersionReadInput,
  type CurrentMapVersionReadPort,
} from "@/src/control-server/analysis/change-set-draft-ingress.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  InMemoryMapChangeSetDraftRepository,
  PrismaCurrentMapVersionReader,
  PrismaMapChangeSetDraftRepository,
} from "@/src/control-server/persistence/map-change-set-draft.js";
import {
  createAnalyzerDraftTransportPayload,
  sendAnalyzerDraft,
} from "@/src/local-runner/analysis-draft-transport.js";
import {
  RunnerTransportSession,
  type RunnerTransportChannel,
  type RunnerTransportConnectRequest,
  type RunnerTransportConnectResponse,
  type RunnerTransportConnector,
  type RunnerTransportCredentialGate,
  type RunnerTransportMessage,
  type RunnerTransportProjectScopeAuthorizationPort,
} from "@/src/local-runner/transport-session.js";
import {
  parseRestoreGeneration,
  parseRunnerId,
  type RunnerId,
} from "@/src/awop-protocol/contracts";

const PROJECT_ID = "project-a";
const OTHER_PROJECT_ID = "project-b";
const REPOSITORY_ID = "repository-a";
const OTHER_REPOSITORY_ID = "repository-b";
const TASK_ID = "task-a";
const MAP_VERSION_ID = "map-version-current";
const STALE_MAP_VERSION_ID = "map-version-stale";
const RUNNER_ID = parseRunnerId("runner-c1");
const RESTORE_GENERATION = parseRestoreGeneration(7);
const PRINCIPAL = Symbol("authenticated-runner-principal");
const BASE_COMMIT_SHA = "a".repeat(40);
const OTHER_COMMIT_SHA = "d".repeat(40);

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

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

const databaseIntegrationAvailable =
  integrationOptIn && isDedicatedTestDatabaseUrl(testDatabaseUrl);

type DatabaseFixture = Readonly<{
  userId: string;
  projectId: string;
  repositoryAId: string;
  repositoryBId: string;
  repositoryCId: string;
  requestId: string;
  contractRootId: string;
  contractVersionId: string;
  taskPlanId: string;
  taskId: string;
  mapVersionAId: string;
  mapVersionBId: string;
  mapVersionCId: string;
  restoreGeneration: bigint;
}>;

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;
let databaseFixture: DatabaseFixture | undefined;

function database(): PrismaClient {
  assert.ok(prisma, "Database integration is disabled.");
  return prisma;
}

function nextDatabaseId(kind: string): string {
  fixtureSequence += 1;
  return `awop-08-03-c1-r1-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return (
    BigInt(Date.now()) * 1_000_000n +
    BigInt(process.pid % 100_000) * 1_000n +
    BigInt(fixtureSequence)
  );
}

function analyzerResult(): Record<string, unknown> {
  return {
    analyzerId: "generic",
    interfaceVersion: 1,
    analyzerVersion: "1.0.0",
    analysisMode: "INCREMENTAL",
    analysisScope: {
      mode: "INCREMENTAL",
      kind: "CHANGED_PATHS",
      paths: ["src", "src/index.ts"],
    },
    baseCommitSha: "a".repeat(40),
    targetCommitSha: "b".repeat(40),
    gitTreeSha: "c".repeat(40),
    gitTree: { commitSha: "b".repeat(40), treeSha: "c".repeat(40), entries: [] },
    directories: [],
    files: [],
    unsupportedFormats: [],
    unconfirmedItems: [],
    changeProposals: [
      {
        path: "src",
        changeKind: "DIRECTORY",
        operation: "MODIFY",
        entryKind: "DIRECTORY",
        mode: "040000",
        objectId: "d".repeat(40),
      },
      {
        path: "src/index.ts",
        changeKind: "FILE",
        operation: "MODIFY",
        entryKind: "FILE",
        mode: "100644",
        objectId: "e".repeat(40),
      },
    ],
  };
}

function draftFor(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return createAnalyzerDraftTransportPayload(analyzerResult(), {
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    taskId: TASK_ID,
    baseMapVersionId: MAP_VERSION_ID,
    ...overrides,
  }) as unknown as Record<string, unknown>;
}

function currentMapVersion(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    mapVersionId: MAP_VERSION_ID,
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    versionNumber: 3,
    mapKind: "REPOSITORY_CODE_GRAPH",
    baseCommitSha: BASE_COMMIT_SHA,
    status: "CURRENT",
    repository: { projectId: PROJECT_ID, repositoryId: REPOSITORY_ID },
    version: 0,
    ...overrides,
  };
}

before(async () => {
  if (!databaseIntegrationAvailable) return;

  assert.ok(testDatabaseUrl);
  prisma = new PrismaClient({ datasources: { db: { url: testDatabaseUrl } } });
  await prisma.$connect();

  const userId = nextDatabaseId("user");
  const projectId = nextDatabaseId("project");
  const repositoryAId = nextDatabaseId("repository-a");
  const repositoryBId = nextDatabaseId("repository-b");
  const repositoryCId = nextDatabaseId("repository-c");
  const requestId = nextDatabaseId("request");
  const contractRootId = nextDatabaseId("contract-root");
  const contractVersionId = nextDatabaseId("contract-version");
  const taskPlanId = nextDatabaseId("task-plan");
  const taskId = nextDatabaseId("task");
  const mapVersionAId = nextDatabaseId("map-version-a");
  const mapVersionBId = nextDatabaseId("map-version-b");
  const mapVersionCId = nextDatabaseId("map-version-c");
  fixtureSequence += 1;
  const restoreGeneration =
    BigInt(Date.now()) * 1_000n +
    BigInt(process.pid % 1_000) +
    BigInt(fixtureSequence);
  const now = new Date("2026-09-03T00:00:00.000Z");
  databaseFixture = {
    userId,
    projectId,
    repositoryAId,
    repositoryBId,
    repositoryCId,
    requestId,
    contractRootId,
    contractVersionId,
    taskPlanId,
    taskId,
    mapVersionAId,
    mapVersionBId,
    mapVersionCId,
    restoreGeneration,
  };

  await database().$transaction(async (transaction) => {
    await transaction.user.create({
      data: {
        userId,
        githubNumericId: nextGithubId(),
        githubAccountName: userId,
      },
    });
    await transaction.project.create({
      data: {
        projectId,
        name: "Analyzer draft ingress integration",
        createdByUserId: userId,
      },
    });
    for (const [repositoryId, normalizedIdentifier] of [
      [repositoryAId, "repository-a"],
      [repositoryBId, "repository-b"],
      [repositoryCId, "repository-c"],
    ] as const) {
      await transaction.repository.create({
        data: {
          repositoryId,
          projectId,
          normalizedIdentifier,
          baseBranch: "main",
          currentCommitSha: BASE_COMMIT_SHA,
          status: "ACTIVE",
          createdByUserId: userId,
        },
      });
    }
    await transaction.request.create({
      data: {
        requestId,
        projectId,
        requesterUserId: userId,
        status: "APPROVED",
      },
    });
    await transaction.contractRoot.create({
      data: {
        contractRootId,
        projectId,
        requestId,
        requesterUserId: userId,
      },
    });
    await transaction.contractVersion.create({
      data: {
        contractVersionId,
        projectId,
        contractRootId,
        versionNumber: 1,
        goal: "Analyzer draft ingress",
        acceptanceCriteria: [],
        scope: [{ repositoryId: repositoryAId, path: "src" }],
        forbiddenScope: [],
        constraints: [],
        nonGoals: [],
        validationRequirements: [],
        knownRisks: [],
        humanGateConditions: [],
        evidenceRefs: [],
        contentDigest: `sha256:${"1".repeat(64)}`,
        createdByUserId: userId,
      },
    });
    await transaction.taskPlan.create({
      data: {
        taskPlanId,
        projectId,
        requestId,
        approvedContractVersionId: contractVersionId,
        revisionNumber: 1,
        status: "READY",
        scope: [{ repositoryId: repositoryAId, path: "src" }],
        createdByUserId: userId,
      },
    });
    await transaction.task.create({
      data: {
        taskId,
        projectId,
        taskPlanId,
        title: "Analyzer draft ingress task",
        taskKind: "IMPLEMENT",
        displayState: "READY",
        scope: [{ repositoryId: repositoryAId, path: "src" }],
        createdByUserId: userId,
      },
    });
    await transaction.taskRepository.create({
      data: {
        projectId,
        taskId,
        repositoryId: repositoryAId,
        baseBranch: "main",
        baseCommitSha: BASE_COMMIT_SHA,
        scope: [{ repositoryId: repositoryAId, path: "src" }],
        scopeDigest: `sha256:${"2".repeat(64)}`,
      },
    });
    await transaction.restoreGeneration.create({
      data: {
        generation: restoreGeneration,
        isCurrent: false,
        activatedAt: now,
        reasonCode: "awop-08-03-c1-r1-test",
      },
    });
    for (const [mapVersionId, repositoryId, baseCommitSha] of [
      [mapVersionAId, repositoryAId, BASE_COMMIT_SHA],
      [mapVersionBId, repositoryBId, BASE_COMMIT_SHA],
      [mapVersionCId, repositoryCId, OTHER_COMMIT_SHA],
    ] as const) {
      await transaction.mapVersion.create({
        data: {
          mapVersionId,
          projectId,
          repositoryId,
          versionNumber: 3,
          mapKind: "REPOSITORY_CODE_GRAPH",
          baseCommitSha,
          sourceDigest: `sha256:${"3".repeat(64)}`,
          status: "CURRENT",
          restoreGeneration,
        },
      });
    }
  });
});

after(async () => {
  if (prisma === undefined) return;
  const current = databaseFixture;
  try {
    if (current !== undefined) {
      await prisma.$transaction(async (transaction) => {
        await transaction.mapChangeSet.deleteMany({
          where: { projectId: current.projectId },
        });
        await transaction.mapVersion.deleteMany({
          where: { projectId: current.projectId },
        });
        await transaction.taskRepository.deleteMany({
          where: { projectId: current.projectId, taskId: current.taskId },
        });
        await transaction.task.deleteMany({
          where: { projectId: current.projectId, taskId: current.taskId },
        });
        await transaction.taskPlan.deleteMany({
          where: { projectId: current.projectId, taskPlanId: current.taskPlanId },
        });
        await transaction.contractVersion.deleteMany({
          where: {
            projectId: current.projectId,
            contractVersionId: current.contractVersionId,
          },
        });
        await transaction.contractRoot.deleteMany({
          where: { projectId: current.projectId, contractRootId: current.contractRootId },
        });
        await transaction.request.deleteMany({
          where: { projectId: current.projectId, requestId: current.requestId },
        });
        await transaction.repository.deleteMany({
          where: { projectId: current.projectId },
        });
        await transaction.project.deleteMany({
          where: { projectId: current.projectId },
        });
        await transaction.restoreGeneration.deleteMany({
          where: { generation: current.restoreGeneration },
        });
        await transaction.user.deleteMany({
          where: { userId: current.userId },
        });
      });
    }
  } finally {
    await prisma.$disconnect();
    prisma = undefined;
    databaseFixture = undefined;
  }
});

class IntegrationCredentialGate implements RunnerTransportCredentialGate {
  readonly runnerId: RunnerId = RUNNER_ID;

  async inspect(restoreGeneration: unknown): Promise<unknown> {
    assert.equal(restoreGeneration, RESTORE_GENERATION);
    return {
      status: "AVAILABLE",
      runnerId: RUNNER_ID,
      reauthenticationRequired: false,
    };
  }

  async authorizeOperation(
    _operation: unknown,
    restoreGeneration: unknown,
  ): Promise<unknown> {
    assert.equal(restoreGeneration, RESTORE_GENERATION);
    return {
      accepted: true,
      status: "AVAILABLE",
      runnerId: RUNNER_ID,
      reauthenticationRequired: false,
    };
  }
}

class IntegrationScopeAuthorization
  implements RunnerTransportProjectScopeAuthorizationPort
{
  readonly calls: unknown[] = [];

  async authorize(value: unknown): Promise<unknown> {
    this.calls.push(value);
    return {
      outcome: "ALLOWED",
      recordProjectId: PROJECT_ID,
      operationKey: "TASK_EXECUTE",
      restoreGeneration: RESTORE_GENERATION,
    };
  }
}

class IntegrationChannel implements RunnerTransportChannel {
  readonly sent: RunnerTransportMessage[] = [];

  send(message: RunnerTransportMessage): void {
    this.sent.push(message);
  }

  close(): void {}
}

class IntegrationConnector implements RunnerTransportConnector {
  readonly channel = new IntegrationChannel();

  async connect(
    input: RunnerTransportConnectRequest,
  ): Promise<RunnerTransportConnectResponse> {
    assert.equal(input.protocol, "https");
    return { channel: this.channel, schemaVersion: 1, principal: PRINCIPAL };
  }
}

class IntegrationCurrentMapVersion {
  readonly calls: CurrentMapVersionReadInput[] = [];

  constructor(public current: unknown) {}

  async readCurrent(input: CurrentMapVersionReadInput): Promise<unknown> {
    this.calls.push(input);
    return this.current;
  }
}

class IntegrationAuthorization {
  readonly calls: unknown[] = [];

  async authorize(value: unknown): Promise<unknown> {
    this.calls.push(value);
    return {
      outcome: "ALLOWED",
      recordProjectId: PROJECT_ID,
      operationKey: "TASK_EXECUTE",
    };
  }
}

function createRunner(): {
  runner: RunnerTransportSession;
  connector: IntegrationConnector;
} {
  const connector = new IntegrationConnector();
  const runner = new RunnerTransportSession({
    controlServerOrigin: "https://control.example.test",
    protocol: "https",
    restoreGeneration: RESTORE_GENERATION,
    credentialLifecycle: new IntegrationCredentialGate(),
    projectScopeAuthorization: new IntegrationScopeAuthorization(),
    connector,
    createSessionId: () => "session-c1",
  });
  return { runner, connector };
}

function createIngress(current: unknown = currentMapVersion()): {
  ingress: ChangeSetDraftIngress;
  repository: InMemoryMapChangeSetDraftRepository;
  authorization: IntegrationAuthorization;
  currentMap: IntegrationCurrentMapVersion;
} {
  const repository = new InMemoryMapChangeSetDraftRepository({
    now: () => new Date("2026-01-01T00:00:00.000Z"),
  });
  const authorization = new IntegrationAuthorization();
  const currentMap = new IntegrationCurrentMapVersion(current);
  const ingress = new ChangeSetDraftIngress({
    projectScopeAuthorization: authorization,
    currentMapVersion: currentMap,
    draftRepository: repository,
  });
  return { ingress, repository, authorization, currentMap };
}

async function sendWireDraft(): Promise<{
  message: RunnerTransportMessage;
  draft: Record<string, unknown>;
}> {
  const fixture = createRunner();
  await fixture.runner.connect();
  const sent = await sendAnalyzerDraft(fixture.runner, analyzerResult(), {
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    taskId: TASK_ID,
    baseMapVersionId: MAP_VERSION_ID,
  });
  const message = fixture.connector.channel.sent[0];
  assert.ok(message);
  return {
    message,
    draft: sent.payload as unknown as Record<string, unknown>,
  };
}

function requireDatabaseFixture(): DatabaseFixture {
  assert.ok(databaseFixture);
  return databaseFixture;
}

function databaseDraftFor(
  current: DatabaseFixture,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return createAnalyzerDraftTransportPayload(analyzerResult(), {
    projectId: current.projectId,
    repositoryId: current.repositoryAId,
    taskId: current.taskId,
    baseMapVersionId: current.mapVersionAId,
    ...overrides,
  }) as unknown as Record<string, unknown>;
}

function createDatabaseIngress(
  current: DatabaseFixture,
  currentMapVersion: CurrentMapVersionReadPort = new PrismaCurrentMapVersionReader(
    database(),
  ),
): ChangeSetDraftIngress {
  const authorization = {
    async authorize(): Promise<unknown> {
      return {
        outcome: "ALLOWED",
        recordProjectId: current.projectId,
        operationKey: "TASK_EXECUTE",
      };
    },
  };
  return new ChangeSetDraftIngress({
    projectScopeAuthorization: authorization,
    currentMapVersion,
    draftRepository: new PrismaMapChangeSetDraftRepository(database()),
  });
}

test("integrates Runner Draft send, server validation, and MapChangeSet persistence", async () => {
  const wire = await sendWireDraft();
  const fixture = createIngress();
  const stored = await fixture.ingress.ingest({
    projectContext: createProjectContext(PROJECT_ID),
    principal: PRINCIPAL,
    message: wire.message,
    mapChangeSetId: "change-set-c1",
  });

  assert.equal(stored.mapChangeSetId, "change-set-c1");
  assert.equal(stored.projectId, PROJECT_ID);
  assert.equal(stored.baseMapVersionId, MAP_VERSION_ID);
  assert.equal(stored.taskId, TASK_ID);
  assert.deepEqual(stored.proposal, wire.draft);
  assert.equal(fixture.authorization.calls.length, 1);
  assert.equal(fixture.currentMap.calls.length, 1);
  const read = await fixture.repository.read({
    projectContext: createProjectContext(PROJECT_ID),
    mapChangeSetId: "change-set-c1",
  });
  assert.deepEqual(read, stored);
});

test("rejects a cross-Project Draft before saving", async () => {
  const fixture = createIngress();
  const draft = createAnalyzerDraftTransportPayload(analyzerResult(), {
    projectId: OTHER_PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    taskId: TASK_ID,
    baseMapVersionId: MAP_VERSION_ID,
  });

  await assert.rejects(
    () =>
      fixture.ingress.ingest({
        projectContext: createProjectContext(PROJECT_ID),
        principal: PRINCIPAL,
        draft,
        mapChangeSetId: "cross-project-change-set",
      }),
    (error: unknown) => {
      assert.ok(error instanceof ChangeSetDraftIngressError);
      assert.equal(error.code, "PROJECT_SCOPE_DENIED");
      return true;
    },
  );
  assert.equal(fixture.authorization.calls.length, 0);
  assert.equal(
    await fixture.repository.read({
      projectContext: createProjectContext(PROJECT_ID),
      mapChangeSetId: "cross-project-change-set",
    }),
    null,
  );
});

test("rejects a cross-Repository current MapVersion", async () => {
  const fixture = createIngress(
    currentMapVersion({
      repositoryId: OTHER_REPOSITORY_ID,
      repository: { projectId: PROJECT_ID, repositoryId: OTHER_REPOSITORY_ID },
    }),
  );
  await assert.rejects(
    () =>
      fixture.ingress.ingest({
        projectContext: createProjectContext(PROJECT_ID),
        principal: PRINCIPAL,
        draft: draftFor(),
        mapChangeSetId: "cross-repository-change-set",
      }),
    (error: unknown) => {
      assert.ok(error instanceof ChangeSetDraftIngressError);
      assert.equal(error.code, CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE);
      return true;
    },
  );
  assert.equal(await fixture.repository.read({
    projectContext: createProjectContext(PROJECT_ID),
    mapChangeSetId: "cross-repository-change-set",
  }), null);
});

test("rejects a stale base MapVersion and does not save", async () => {
  const fixture = createIngress();
  const staleDraft = createAnalyzerDraftTransportPayload(analyzerResult(), {
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    taskId: TASK_ID,
    baseMapVersionId: STALE_MAP_VERSION_ID,
  });

  await assert.rejects(
    () =>
      fixture.ingress.ingest({
        projectContext: createProjectContext(PROJECT_ID),
        principal: PRINCIPAL,
        draft: staleDraft,
        mapChangeSetId: "stale-change-set",
      }),
    (error: unknown) => {
      assert.ok(error instanceof ChangeSetDraftIngressError);
      assert.equal(error.code, CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE);
      return true;
    },
  );
  assert.equal(await fixture.repository.read({
    projectContext: createProjectContext(PROJECT_ID),
    mapChangeSetId: "stale-change-set",
  }), null);
});

test("rejects source fields and absolute paths at the server boundary", async () => {
  const fixture = createIngress();
  const safeDraft = draftFor();
  await assert.rejects(
    () =>
      fixture.ingress.ingest({
        projectContext: createProjectContext(PROJECT_ID),
        principal: PRINCIPAL,
        draft: { ...safeDraft, source: "source body" },
        mapChangeSetId: "unsafe-source-change-set",
      }),
    (error: unknown) => {
      assert.ok(error instanceof ChangeSetDraftIngressError);
      assert.equal(error.code, "CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION");
      assert.equal(error.message.includes("source body"), false);
      return true;
    },
  );

  const scope = safeDraft.analysisScope as Record<string, unknown>;
  await assert.rejects(
    () =>
      fixture.ingress.ingest({
        projectContext: createProjectContext(PROJECT_ID),
        principal: PRINCIPAL,
        draft: {
          ...safeDraft,
          analysisScope: { ...scope, paths: ["/private/source.ts"] },
        },
        mapChangeSetId: "absolute-path-change-set",
      }),
    (error: unknown) => {
      assert.ok(error instanceof ChangeSetDraftIngressError);
      assert.equal(error.code, "CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION");
      return true;
    },
  );
  assert.equal(fixture.authorization.calls.length, 0);
});

test("rejects a denied Runner Project authorization before MapVersion read", async () => {
  const repository = new InMemoryMapChangeSetDraftRepository();
  const currentMap = new IntegrationCurrentMapVersion(currentMapVersion());
  const authorization = {
    async authorize(): Promise<unknown> {
      return { outcome: "DENIED" };
    },
  };
  const ingress = new ChangeSetDraftIngress({
    projectScopeAuthorization: authorization,
    currentMapVersion: currentMap,
    draftRepository: repository,
  });

  await assert.rejects(
    () =>
      ingress.ingest({
        projectContext: createProjectContext(PROJECT_ID),
        principal: PRINCIPAL,
        draft: draftFor(),
        mapChangeSetId: "denied-change-set",
      }),
    (error: unknown) => {
      assert.ok(error instanceof ChangeSetDraftIngressError);
      assert.equal(error.code, CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED_CODE);
      return true;
    },
  );
  assert.equal(currentMap.calls.length, 0);
});

test("persists a valid Draft through the atomic Prisma boundary", {
  skip: !databaseIntegrationAvailable,
}, async () => {
  const current = requireDatabaseFixture();
  const ingress = createDatabaseIngress(current);
  const mapChangeSetId = nextDatabaseId("valid-change-set");
  const draft = databaseDraftFor(current);
  const stored = await ingress.ingest({
    projectContext: createProjectContext(current.projectId),
    principal: PRINCIPAL,
    draft,
    mapChangeSetId,
  });

  assert.equal(stored.mapChangeSetId, mapChangeSetId);
  assert.equal(stored.projectId, current.projectId);
  assert.equal(stored.baseMapVersionId, current.mapVersionAId);
  assert.equal(stored.taskId, current.taskId);
  const persisted = await database().mapChangeSet.findUnique({
    where: { mapChangeSetId },
  });
  assert.ok(persisted);
  assert.equal(persisted.projectId, current.projectId);
  assert.deepEqual(persisted.proposal, draft);
});

test("rejects a same-Project Draft without the canonical TaskRepository", {
  skip: !databaseIntegrationAvailable,
}, async () => {
  const current = requireDatabaseFixture();
  const ingress = createDatabaseIngress(current);
  const mapChangeSetId = nextDatabaseId("wrong-task-repository-change-set");
  const draft = databaseDraftFor(current, {
    repositoryId: current.repositoryBId,
    baseMapVersionId: current.mapVersionBId,
  });

  await assert.rejects(
    () =>
      ingress.ingest({
        projectContext: createProjectContext(current.projectId),
        principal: PRINCIPAL,
        draft,
        mapChangeSetId,
      }),
    (error: unknown) => {
      assert.ok(error instanceof ChangeSetDraftIngressError);
      assert.equal(
        error.code,
        CHANGE_SET_DRAFT_INGRESS_TASK_REPOSITORY_CONFLICT_CODE,
      );
      return true;
    },
  );
  assert.equal(
    await database().mapChangeSet.findUnique({ where: { mapChangeSetId } }),
    null,
  );
});

test("rejects a Draft whose base commit differs from the current MapVersion", {
  skip: !databaseIntegrationAvailable,
}, async () => {
  const current = requireDatabaseFixture();
  const ingress = createDatabaseIngress(current);
  const mapChangeSetId = nextDatabaseId("base-commit-mismatch-change-set");
  const draft = databaseDraftFor(current, {
    repositoryId: current.repositoryCId,
    baseMapVersionId: current.mapVersionCId,
  });

  await assert.rejects(
    () =>
      ingress.ingest({
        projectContext: createProjectContext(current.projectId),
        principal: PRINCIPAL,
        draft,
        mapChangeSetId,
      }),
    (error: unknown) => {
      assert.ok(error instanceof ChangeSetDraftIngressError);
      assert.equal(error.code, CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE);
      return true;
    },
  );
  assert.equal(
    await database().mapChangeSet.findUnique({ where: { mapChangeSetId } }),
    null,
  );
});

test("does not save after a current MapVersion changes after the read", {
  skip: !databaseIntegrationAvailable,
}, async () => {
  const current = requireDatabaseFixture();
  const reader = new PrismaCurrentMapVersionReader(database());
  const transitioningReader: CurrentMapVersionReadPort = {
    async readCurrent(input: CurrentMapVersionReadInput): Promise<unknown> {
      const currentValue = await reader.readCurrent(input);
      await database().mapVersion.update({
        where: { mapVersionId: current.mapVersionAId },
        data: { status: "SUPERSEDED", version: { increment: 1 } },
      });
      return currentValue;
    },
  };
  const ingress = createDatabaseIngress(current, transitioningReader);
  const mapChangeSetId = nextDatabaseId("version-race-change-set");

  try {
    await assert.rejects(
      () =>
        ingress.ingest({
          projectContext: createProjectContext(current.projectId),
          principal: PRINCIPAL,
          draft: databaseDraftFor(current),
          mapChangeSetId,
        }),
      (error: unknown) => {
        assert.ok(error instanceof ChangeSetDraftIngressError);
        assert.equal(error.code, CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE);
        return true;
      },
    );
    assert.equal(
      await database().mapChangeSet.findUnique({ where: { mapChangeSetId } }),
      null,
    );
  } finally {
    await database().mapVersion.update({
      where: { mapVersionId: current.mapVersionAId },
      data: { status: "CURRENT", version: { increment: 1 } },
    });
  }
});
