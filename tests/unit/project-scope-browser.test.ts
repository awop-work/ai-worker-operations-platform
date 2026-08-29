import assert from "node:assert/strict";
import test from "node:test";

import {
  BrowserProjectScopeAuthorization,
  type BrowserProjectScopeRequest,
} from "@/src/control-server/authorization/project-scope-browser.js";
import type {
  ProjectAuthorizationAllowed,
  ProjectAuthorizationDecision,
  ProjectAuthorizationRequest,
} from "@/src/control-server/authorization/project-authorization.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import { createProjectId } from "@/src/shared/contracts.js";
import { parseProjectOperation } from "@/src/control-server/authorization/role-permissions-contract.js";

const SESSION = Object.freeze({
  applicationSessionId: "session-1",
  userId: "user-a",
  restoreGeneration: 3n,
  idleExpiresAt: new Date("2026-08-30T01:00:00.000Z"),
  absoluteExpiresAt: new Date("2026-08-31T00:00:00.000Z"),
});

function request(
  overrides: Partial<BrowserProjectScopeRequest> = {},
): BrowserProjectScopeRequest {
  return {
    session: SESSION,
    projectId: "project-a",
    operationKey: "TASK_VIEW",
    record: { projectId: "project-a", taskId: "task-a" },
    ...overrides,
  };
}

function allowed(
  projectId: string,
  userId = "user-a",
  operationKey = "TASK_VIEW",
): ProjectAuthorizationAllowed {
  return {
    outcome: "ALLOWED",
    projectContext: createProjectContext(projectId),
    projectId: createProjectId(projectId),
    userId,
    roleKey: "MEMBER",
    operationKey: parseProjectOperation(operationKey),
    permissionVersion: 0,
  };
}

class FakeAuthorization {
  readonly calls: ProjectAuthorizationRequest[] = [];
  decision: ProjectAuthorizationDecision = allowed("project-a");

  async authorize(
    input: ProjectAuthorizationRequest,
  ): Promise<ProjectAuthorizationDecision> {
    this.calls.push(input);
    if (input.session.restoreGeneration !== SESSION.restoreGeneration) {
      return { outcome: "DENIED" };
    }
    return this.decision;
  }
}

test("connects the server-verified Browser User and Project result to D0", async () => {
  const authorization = new FakeAuthorization();
  const scope = new BrowserProjectScopeAuthorization(authorization);

  const decision = await scope.authorize(request());

  assert.equal(decision.outcome, "ALLOWED");
  if (decision.outcome !== "ALLOWED") return;
  assert.equal(decision.principal.actorKind, "USER");
  assert.equal(decision.principal.actorId, "user-a");
  assert.equal(decision.projectContext.projectId, "project-a");
  assert.equal(decision.operationKey, "TASK_VIEW");
  assert.equal(decision.recordProjectId, "project-a");
  assert.equal(decision.restoreGeneration, 3);
  assert.deepEqual(authorization.calls, [
    {
      session: SESSION,
      projectId: "project-a",
      operationKey: "TASK_VIEW",
    },
  ]);
});

test("keeps Project A and B authorization independent and returns D0's denied shape", async () => {
  const authorization = new FakeAuthorization();
  const scope = new BrowserProjectScopeAuthorization(authorization);

  const projectA = await scope.authorize(request());
  authorization.decision = { outcome: "DENIED" };
  const projectB = await scope.authorize(
    request({
      projectId: "project-b",
      record: { projectId: "project-b", taskId: "task-b" },
    }),
  );

  assert.equal(projectA.outcome, "ALLOWED");
  assert.deepEqual(projectB, { outcome: "DENIED" });
});

test("rejects record crossing, unknown operation, stale generation, and invalid session without disclosure", async () => {
  const authorization = new FakeAuthorization();
  const scope = new BrowserProjectScopeAuthorization(authorization);

  const denied = [
    await scope.authorize(
      request({ record: { projectId: "project-b", taskId: "task-b" } }),
    ),
    await scope.authorize(request({ operationKey: "UNKNOWN_OPERATION" })),
    await scope.authorize(
      request({ session: { ...SESSION, restoreGeneration: 2n } }),
    ),
    await scope.authorize(
      request({ session: { ...SESSION, userId: " user-a" } }),
    ),
  ];

  for (const decision of denied) {
    assert.deepEqual(decision, { outcome: "DENIED" });
  }
});

test("does not trust a mismatched authorization result or client-created Project Context", async () => {
  const authorization = new FakeAuthorization();
  const scope = new BrowserProjectScopeAuthorization(authorization);

  authorization.decision = allowed("project-b");
  assert.deepEqual(await scope.authorize(request()), { outcome: "DENIED" });

  authorization.decision = {
    ...allowed("project-a"),
    projectContext: { projectId: "project-a" },
  } as ProjectAuthorizationDecision;
  assert.deepEqual(await scope.authorize(request()), { outcome: "DENIED" });
});

test("requires the exact Browser request shape and never sends a client role to authorization", async () => {
  const authorization = new FakeAuthorization();
  const scope = new BrowserProjectScopeAuthorization(authorization);

  assert.deepEqual(
    await scope.authorize({ ...request(), roleKey: "PROJECT_ADMIN" }),
    { outcome: "DENIED" },
  );
  assert.equal(authorization.calls.length, 0);
});
