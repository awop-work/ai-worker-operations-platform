import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED_CODE,
  CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE,
  ChangeSetDraftIngress,
  ChangeSetDraftIngressError,
  type CurrentMapVersionReadInput,
} from "@/src/control-server/analysis/change-set-draft-ingress.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  InMemoryMapChangeSetDraftRepository,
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
} from "@/src/shared/contracts.js";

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
    status: "CURRENT",
    repository: { projectId: PROJECT_ID, repositoryId: REPOSITORY_ID },
    version: 0,
    ...overrides,
  };
}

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
