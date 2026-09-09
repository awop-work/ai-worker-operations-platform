import assert from "node:assert/strict";
import test from "node:test";

import type { AuthenticatedApplicationSession } from "@/src/auth/application-session.js";
import { serializeApplicationSessionCookie } from "@/src/auth/session-cookie.js";
import {
  authorizeProjectScope,
  createProjectScopePrincipal,
  type ProjectScopeAllowed,
  type ProjectScopeDecision,
} from "@/src/control-server/authorization/project-scope.js";
import type { RunnerProjectScopeAuthorizationPort } from "@/src/control-server/authorization/project-scope-runner.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  INTERNAL_API_PAYLOAD_TOO_LARGE_CODE,
  INTERNAL_API_UNSUPPORTED_SCHEMA_VERSION_CODE,
} from "@/src/awop-protocol/internal-api-contract";
import {
  InternalApiAuthMiddleware,
  type BrowserInternalApiAuthRequest,
  type BrowserInternalApiScopePort,
  type BrowserSessionAuthenticationPort,
  type RunnerInternalApiAuthRequest,
} from "@/src/control-server/api/internal-api-auth.js";

const LIMIT_PROFILE = Object.freeze({ maxPayloadBytes: 256 });
const SESSION_MATERIAL = "integration-session-material";
const RUNNER_CREDENTIAL = "integration-runner-credential";
const PAYLOAD_DIGEST = `sha256:${"b".repeat(64)}`;
const NOW = new Date("2026-09-01T00:00:00.000Z");
const IDLE_EXPIRES_AT = new Date("2026-09-01T01:00:00.000Z");
const ABSOLUTE_EXPIRES_AT = new Date("2026-09-02T00:00:00.000Z");

const SESSION: AuthenticatedApplicationSession = Object.freeze({
  applicationSessionId: "integration-session",
  userId: "integration-user",
  restoreGeneration: 0n,
  issuedAt: NOW,
  lastActivityAt: NOW,
  idleExpiresAt: IDLE_EXPIRES_AT,
  absoluteExpiresAt: ABSOLUTE_EXPIRES_AT,
  version: 0,
});

const SESSION_COOKIE = serializeApplicationSessionCookie(SESSION_MATERIAL, {
  secure: false,
  idleExpiresAt: IDLE_EXPIRES_AT,
  absoluteExpiresAt: ABSOLUTE_EXPIRES_AT,
});

class IntegrationSessionAuthenticator implements BrowserSessionAuthenticationPort {
  readonly materials: unknown[] = [];
  session: AuthenticatedApplicationSession | null = SESSION;

  authenticate(material: unknown): AuthenticatedApplicationSession | null {
    this.materials.push(material);
    return this.session;
  }
}

function makeAllowedScope(
  projectId: string,
  actorId: string,
  operationKey: string,
): ProjectScopeAllowed {
  const principal = createProjectScopePrincipal({
    actorKind: "USER",
    actorId,
  });
  const projectContext = createProjectContext(projectId);
  const decision = authorizeProjectScope({
    principal,
    projectContext,
    operationKey,
    record: { projectId },
    restoreGeneration: 0,
    currentRestoreGeneration: 0,
  });
  assert.equal(decision.outcome, "ALLOWED");
  if (decision.outcome !== "ALLOWED") {
    throw new Error("Integration scope fixture should be allowed.");
  }
  return decision;
}

class IntegrationBrowserScope implements BrowserInternalApiScopePort {
  readonly inputs: unknown[] = [];
  readonly joinedProjects: ReadonlySet<string>;

  constructor(joinedProjects: ReadonlySet<string>) {
    this.joinedProjects = joinedProjects;
  }

  authorize(input: unknown): Promise<ProjectScopeDecision> {
    this.inputs.push(input);
    const request = input as {
      session: AuthenticatedApplicationSession;
      projectId: string;
      operationKey: string;
      record: { projectId: string };
    };
    if (
      !this.joinedProjects.has(request.projectId) ||
      request.record.projectId !== request.projectId
    ) {
      return Promise.resolve({ outcome: "DENIED" });
    }
    return Promise.resolve(
      makeAllowedScope(
        request.projectId,
        request.session.userId,
        request.operationKey,
      ),
    );
  }
}

class IntegrationRunnerScope implements RunnerProjectScopeAuthorizationPort {
  readonly inputs: unknown[] = [];
  revoked = false;

  authorize(input: unknown): Promise<ProjectScopeDecision> {
    this.inputs.push(input);
    const request = input as {
      projectId: string;
      operationKey: string;
      record: { projectId: string };
    };
    if (
      this.revoked ||
      request.projectId !== "project-a" ||
      request.record.projectId !== request.projectId
    ) {
      return Promise.resolve({ outcome: "DENIED" });
    }
    return Promise.resolve(
      makeAllowedScope(request.projectId, "integration-owner", request.operationKey),
    );
  }
}

function envelope(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schemaVersion: 1,
    operationId: "integration-operation",
    payloadDigest: PAYLOAD_DIGEST,
    restoreGeneration: 0,
    payload: { kind: "scope-check" },
    projectId: "project-a",
    ...overrides,
  };
}

function browserInput(
  overrides: Partial<BrowserInternalApiAuthRequest> = {},
): BrowserInternalApiAuthRequest {
  return {
    envelope: envelope(),
    cookieHeader: SESSION_COOKIE,
    projectId: "project-a",
    operationKey: "PROJECT_VIEW",
    record: { projectId: "project-a", taskId: "task-a" },
    ...overrides,
  };
}

function runnerInput(
  overrides: Partial<RunnerInternalApiAuthRequest> = {},
): RunnerInternalApiAuthRequest {
  return {
    envelope: envelope({ runnerId: "runner-a" }),
    credential: RUNNER_CREDENTIAL,
    projectId: "project-a",
    repositoryId: "repository-a",
    operationKey: "TASK_EXECUTE",
    record: { projectId: "project-a", executionId: "execution-a" },
    ...overrides,
  };
}

function assertDenied(value: { outcome: string }): void {
  assert.equal(value.outcome, "DENIED");
}

test("the shared middleware authorizes Browser and Runner through one C0 envelope contract", async () => {
  const sessionAuthenticator = new IntegrationSessionAuthenticator();
  const browserScope = new IntegrationBrowserScope(new Set(["project-a"]));
  const runnerScope = new IntegrationRunnerScope();
  const middleware = new InternalApiAuthMiddleware({
    browser: {
      sessionAuthenticator,
      scope: browserScope,
      limitProfile: LIMIT_PROFILE,
    },
    runner: {
      scope: runnerScope,
      limitProfile: LIMIT_PROFILE,
    },
  });

  const browser = await middleware.authorizeBrowser(browserInput());
  const runner = await middleware.authorizeRunner(runnerInput());

  assert.equal(browser.outcome, "ALLOWED");
  assert.equal(runner.outcome, "ALLOWED");
  if (browser.outcome === "ALLOWED" && runner.outcome === "ALLOWED") {
    assert.equal(browser.context.request.schemaVersion, runner.context.request.schemaVersion);
    assert.equal(browser.context.request.operationId, runner.context.request.operationId);
    assert.equal(browser.context.request.restoreGeneration, runner.context.request.restoreGeneration);
    assert.equal(browser.context.transport, "BROWSER");
    assert.equal(runner.context.transport, "RUNNER");
  }
  assert.deepEqual(sessionAuthenticator.materials, [SESSION_MATERIAL]);
  assert.equal(browserScope.inputs.length, 1);
  assert.equal(runnerScope.inputs.length, 1);
});

test("Project A/B target records and unjoined users fail closed without a state-changing callback", async () => {
  const sessionAuthenticator = new IntegrationSessionAuthenticator();
  const browserScope = new IntegrationBrowserScope(new Set(["project-a"]));
  const runnerScope = new IntegrationRunnerScope();
  const middleware = new InternalApiAuthMiddleware({
    browser: {
      sessionAuthenticator,
      scope: browserScope,
      limitProfile: LIMIT_PROFILE,
    },
    runner: {
      scope: runnerScope,
      limitProfile: LIMIT_PROFILE,
    },
  });
  let mutations = 0;

  const projectATask = await middleware.handleBrowser(
    browserInput({ record: { projectId: "project-a", taskId: "task-a" } }),
    () => {
      mutations += 1;
      return "task-read";
    },
  );
  const projectBTask = await middleware.handleBrowser(
    browserInput({
      projectId: "project-b",
      envelope: envelope({ projectId: "project-b" }),
      record: { projectId: "project-b", taskId: "task-b" },
    }),
    () => {
      mutations += 1;
      return "must-not-run";
    },
  );

  assert.equal(projectATask.outcome, "HANDLED");
  assertDenied(projectBTask);
  assert.equal(mutations, 1);

  const unjoinedBrowserScope = new IntegrationBrowserScope(new Set());
  const unjoinedMiddleware = new InternalApiAuthMiddleware({
    browser: {
      sessionAuthenticator: new IntegrationSessionAuthenticator(),
      scope: unjoinedBrowserScope,
      limitProfile: LIMIT_PROFILE,
    },
    runner: {
      scope: new IntegrationRunnerScope(),
      limitProfile: LIMIT_PROFILE,
    },
  });
  const unjoined = await unjoinedMiddleware.authorizeBrowser(browserInput());
  assertDenied(unjoined);
  assert.equal(unjoinedBrowserScope.inputs.length, 1);
});

test("missing Session, unjoined Project, and revoked Runner return the same public denial", async () => {
  const missingAuthenticator = new IntegrationSessionAuthenticator();
  missingAuthenticator.session = null;
  const missingMiddleware = new InternalApiAuthMiddleware({
    browser: {
      sessionAuthenticator: missingAuthenticator,
      scope: new IntegrationBrowserScope(new Set(["project-a"])),
      limitProfile: LIMIT_PROFILE,
    },
    runner: {
      scope: new IntegrationRunnerScope(),
      limitProfile: LIMIT_PROFILE,
    },
  });
  const missing = await missingMiddleware.authorizeBrowser(browserInput());

  const unjoinedMiddleware = new InternalApiAuthMiddleware({
    browser: {
      sessionAuthenticator: new IntegrationSessionAuthenticator(),
      scope: new IntegrationBrowserScope(new Set()),
      limitProfile: LIMIT_PROFILE,
    },
    runner: {
      scope: new IntegrationRunnerScope(),
      limitProfile: LIMIT_PROFILE,
    },
  });
  const unjoined = await unjoinedMiddleware.authorizeBrowser(browserInput());

  const revokedScope = new IntegrationRunnerScope();
  revokedScope.revoked = true;
  const revokedMiddleware = new InternalApiAuthMiddleware({
    browser: {
      sessionAuthenticator: new IntegrationSessionAuthenticator(),
      scope: new IntegrationBrowserScope(new Set(["project-a"])),
      limitProfile: LIMIT_PROFILE,
    },
    runner: {
      scope: revokedScope,
      limitProfile: LIMIT_PROFILE,
    },
  });
  const revoked = await revokedMiddleware.authorizeRunner(runnerInput());

  assertDenied(missing);
  assertDenied(unjoined);
  assertDenied(revoked);
  if (
    missing.outcome === "DENIED" &&
    unjoined.outcome === "DENIED" &&
    revoked.outcome === "DENIED"
  ) {
    assert.deepEqual(missing.error, unjoined.error);
    assert.deepEqual(unjoined.error, revoked.error);
    assert.deepEqual(missing.response, unjoined.response);
    assert.deepEqual(unjoined.response, revoked.response);
  }
  assert.equal(JSON.stringify(revoked).includes(RUNNER_CREDENTIAL), false);
});

test("C0 Version and Payload validation precede Browser Session and Runner Credential verification", async () => {
  const sessionAuthenticator = new IntegrationSessionAuthenticator();
  const browserScope = new IntegrationBrowserScope(new Set(["project-a"]));
  const runnerScope = new IntegrationRunnerScope();
  const middleware = new InternalApiAuthMiddleware({
    browser: {
      sessionAuthenticator,
      scope: browserScope,
      limitProfile: LIMIT_PROFILE,
    },
    runner: {
      scope: runnerScope,
      limitProfile: Object.freeze({ maxPayloadBytes: 32 }),
    },
  });
  let payloadRead = false;
  const hostilePayload = {
    toJSON() {
      payloadRead = true;
      return { shouldNotBeSerialized: true };
    },
  };

  const unsupported = await middleware.authorizeBrowser(
    browserInput({ envelope: envelope({ schemaVersion: 2, payload: hostilePayload }) }),
  );
  assertDenied(unsupported);
  if (unsupported.outcome === "DENIED") {
    assert.equal(unsupported.error.code, INTERNAL_API_UNSUPPORTED_SCHEMA_VERSION_CODE);
  }
  assert.equal(payloadRead, false);
  assert.equal(sessionAuthenticator.materials.length, 0);
  assert.equal(browserScope.inputs.length, 0);

  const oversized = await middleware.authorizeRunner(
    runnerInput({ envelope: envelope({ runnerId: "runner-a", payload: "x".repeat(128) }) }),
  );
  assertDenied(oversized);
  if (oversized.outcome === "DENIED") {
    assert.equal(oversized.error.code, INTERNAL_API_PAYLOAD_TOO_LARGE_CODE);
  }
  assert.equal(runnerScope.inputs.length, 0);
});

test("generation mismatch and forged scope results cannot reach an endpoint callback", async () => {
  const sessionAuthenticator = new IntegrationSessionAuthenticator();
  const browserScope = new IntegrationBrowserScope(new Set(["project-a"]));
  const middleware = new InternalApiAuthMiddleware({
    browser: {
      sessionAuthenticator,
      scope: browserScope,
      limitProfile: LIMIT_PROFILE,
    },
    runner: {
      scope: new IntegrationRunnerScope(),
      limitProfile: LIMIT_PROFILE,
    },
  });
  let mutations = 0;
  const stale = await middleware.handleBrowser(
    browserInput({ envelope: envelope({ restoreGeneration: 1 }) }),
    () => {
      mutations += 1;
      return "must-not-run";
    },
  );
  assertDenied(stale);
  assert.equal(mutations, 0);
  assert.equal(browserScope.inputs.length, 0);

  const genuine = makeAllowedScope("project-a", "integration-user", "PROJECT_VIEW");
  const forgedScope: BrowserInternalApiScopePort = {
    authorize: async () => ({ ...genuine, principal: { ...genuine.principal } }),
  };
  const forgedMiddleware = new InternalApiAuthMiddleware({
    browser: {
      sessionAuthenticator: new IntegrationSessionAuthenticator(),
      scope: forgedScope,
      limitProfile: LIMIT_PROFILE,
    },
    runner: {
      scope: new IntegrationRunnerScope(),
      limitProfile: LIMIT_PROFILE,
    },
  });
  const forged = await forgedMiddleware.handleBrowser(browserInput(), () => {
    mutations += 1;
    return "must-not-run";
  });
  assertDenied(forged);
  assert.equal(mutations, 0);
});
