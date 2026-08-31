import type { PrismaClient } from "@prisma/client";

import {
  authorizeProjectScope,
  createProjectScopePrincipal,
  PROJECT_SCOPE_DENIED_OUTCOME,
  type ProjectScopeDecision,
} from "./project-scope.js";
import {
  assertProjectRolePermissionProjectScope,
  parseProjectOperation,
  parseProjectRole,
  type ProjectOperation,
  type ProjectRolePermissionRecord,
} from "./role-permissions-contract.js";
import {
  createRepositoryRunnerBindingRepository,
  type RepositoryRunnerBindingReadPort,
  type RepositoryRunnerBindingRecord,
} from "@/src/control-server/persistence/repository-runner-binding.js";
import {
  createProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  parseProjectId,
  parseRestoreGeneration,
  parseRunnerId,
  type ProjectId,
  type RestoreGeneration,
  type RunnerId,
} from "@/src/shared/contracts.js";
import {
  createRolePermissionRepository,
  type RolePermissionReadPort,
} from "@/src/control-server/persistence/role-permission-repository.js";

/**
 * The 05-side verifier hands this adapter an opaque, already-authenticated
 * projection.  It deliberately has no credential field: credential material,
 * Keychain state, and transport details never cross this boundary.
 */
export type RunnerProjectScopePrincipal = Readonly<{
  runnerId: RunnerId;
  ownerUserId: string;
  runnerSessionId: string;
  restoreGeneration: bigint;
}>;

export type RunnerProjectScopeRequest = Readonly<{
  principal: unknown;
  projectId: unknown;
  repositoryId: unknown;
  operationKey: unknown;
  record: unknown;
}>;

export type RunnerProjectScopeAuthorizationOptions = Readonly<{
  client: PrismaClient;
  rolePermissionRepository?: RolePermissionReadPort;
  repositoryRunnerBindingRepository?: RepositoryRunnerBindingReadPort;
}>;

export type RunnerProjectScopeAuthorizationPort = Readonly<{
  authorize(value: unknown): Promise<ProjectScopeDecision>;
}>;

const DENIED_DECISION: ProjectScopeDecision = Object.freeze({
  outcome: PROJECT_SCOPE_DENIED_OUTCOME,
});

const runnerPrincipalTokens = new WeakSet<object>();

const REQUEST_FIELDS = [
  "principal",
  "projectId",
  "repositoryId",
  "operationKey",
  "record",
] as const;

const PRINCIPAL_FIELDS = [
  "runnerId",
  "ownerUserId",
  "runnerSessionId",
  "restoreGeneration",
] as const;

const RUNNER_SELECT = {
  runnerId: true,
  ownerUserId: true,
  status: true,
} as const;

const RUNNER_SESSION_SELECT = {
  runnerSessionId: true,
  runnerId: true,
  restoreGeneration: true,
  status: true,
  closedAt: true,
} as const;

const MEMBERSHIP_SELECT = {
  projectId: true,
  userId: true,
  roleKey: true,
  status: true,
  leftAt: true,
} as const;

type PreparedRequest = Readonly<{
  principal: RunnerProjectScopePrincipal;
  projectId: ProjectId;
  repositoryId: string;
  operationKey: ProjectOperation;
  record: unknown;
  projectContext: ProjectContext;
}>;

type RunnerRow = Readonly<{
  runnerId: string;
  ownerUserId: string;
  status: string;
}>;

type RunnerSessionRow = Readonly<{
  runnerSessionId: string;
  runnerId: string;
  restoreGeneration: bigint;
  status: string;
  closedAt: Date | null;
}>;

type MembershipRow = Readonly<{
  projectId: string;
  userId: string;
  roleKey: string;
  status: string;
  leftAt: Date | null;
}>;

function invalidPrincipal(): never {
  throw new TypeError("Invalid Runner Project Scope principal.");
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function hasExactDataProperties(
  value: Record<string, unknown>,
  fields: readonly string[],
): boolean {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return false;
  }
  if (
    keys.length !== fields.length ||
    keys.some((key) => typeof key !== "string" || !fields.includes(key))
  ) {
    return false;
  }
  return fields.every((field) => {
    try {
      const descriptor = Object.getOwnPropertyDescriptor(value, field);
      return descriptor !== undefined && "value" in descriptor;
    } catch {
      return false;
    }
  });
}

function hasDataProperty(
  value: Record<string, unknown>,
  field: string,
): boolean {
  try {
    if (!Object.prototype.hasOwnProperty.call(value, field)) return false;
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor;
  } catch {
    return false;
  }
}

function readDataProperty(
  value: Record<string, unknown>,
  field: string,
): unknown | undefined {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function isSafeIdentifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f\\/]/u.test(value)
  );
}

function parseIdentifier(value: unknown): string | null {
  return isSafeIdentifier(value) ? value : null;
}

function readPrincipal(value: unknown): RunnerProjectScopePrincipal | null {
  if (!isPlainRecord(value) || !hasExactDataProperties(value, PRINCIPAL_FIELDS)) {
    return null;
  }

  try {
    if (!runnerPrincipalTokens.has(value) || !Object.isFrozen(value)) {
      return null;
    }
  } catch {
    return null;
  }

  const runnerIdValue = readDataProperty(value, "runnerId");
  const ownerUserId = parseIdentifier(readDataProperty(value, "ownerUserId"));
  const runnerSessionId = parseIdentifier(
    readDataProperty(value, "runnerSessionId"),
  );
  const restoreGenerationValue = readDataProperty(value, "restoreGeneration");
  if (ownerUserId === null || runnerSessionId === null) return null;

  let runnerId: RunnerId;
  let restoreGeneration: bigint;
  try {
    runnerId = parseRunnerId(runnerIdValue);
    if (
      typeof restoreGenerationValue !== "bigint" ||
      restoreGenerationValue < 0n
    ) {
      return null;
    }
    restoreGeneration = restoreGenerationValue;
  } catch {
    return null;
  }

  return Object.freeze({
    runnerId,
    ownerUserId,
    runnerSessionId,
    restoreGeneration,
  });
}

/** Establish the 05-side verified Principal boundary without accepting a credential. */
export function createRunnerProjectScopePrincipal(
  value: unknown,
): RunnerProjectScopePrincipal {
  if (!isPlainRecord(value) || !hasExactDataProperties(value, PRINCIPAL_FIELDS)) {
    return invalidPrincipal();
  }

  const runnerIdValue = readDataProperty(value, "runnerId");
  const ownerUserId = parseIdentifier(readDataProperty(value, "ownerUserId"));
  const runnerSessionId = parseIdentifier(
    readDataProperty(value, "runnerSessionId"),
  );
  const restoreGenerationValue = readDataProperty(value, "restoreGeneration");
  if (ownerUserId === null || runnerSessionId === null) return invalidPrincipal();

  let runnerId: RunnerId;
  if (!isSafeIdentifier(runnerIdValue)) return invalidPrincipal();
  try {
    runnerId = parseRunnerId(runnerIdValue);
  } catch {
    return invalidPrincipal();
  }
  if (
    typeof restoreGenerationValue !== "bigint" ||
    restoreGenerationValue < 0n
  ) {
    return invalidPrincipal();
  }

  const principal = Object.freeze({
    runnerId,
    ownerUserId,
    runnerSessionId,
    restoreGeneration: restoreGenerationValue,
  });
  runnerPrincipalTokens.add(principal);
  return principal;
}

function readRecordProjectId(value: unknown): ProjectId | null {
  if (!isPlainRecord(value) || !hasDataProperty(value, "projectId")) {
    return null;
  }
  try {
    return parseProjectId(readDataProperty(value, "projectId"));
  } catch {
    return null;
  }
}

function readRequest(value: unknown): PreparedRequest | null {
  if (!isPlainRecord(value) || !hasExactDataProperties(value, REQUEST_FIELDS)) {
    return null;
  }

  const principal = readPrincipal(readDataProperty(value, "principal"));
  const repositoryId = parseIdentifier(readDataProperty(value, "repositoryId"));
  if (principal === null || repositoryId === null) return null;

  let projectId: ProjectId;
  let operationKey: ProjectOperation;
  let projectContext: ProjectContext;
  try {
    projectId = parseProjectId(readDataProperty(value, "projectId"));
    operationKey = parseProjectOperation(
      readDataProperty(value, "operationKey"),
    );
    projectContext = createProjectContext(projectId);
  } catch {
    return null;
  }

  if (readRecordProjectId(readDataProperty(value, "record")) !== projectId) {
    return null;
  }

  return Object.freeze({
    principal,
    projectId,
    repositoryId,
    operationKey,
    record: readDataProperty(value, "record"),
    projectContext,
  });
}

function readRunnerRow(value: unknown): RunnerRow | null {
  if (
    !isPlainRecord(value) ||
    !hasExactDataProperties(value, ["runnerId", "ownerUserId", "status"])
  ) {
    return null;
  }
  const runnerId = parseIdentifier(readDataProperty(value, "runnerId"));
  const ownerUserId = parseIdentifier(readDataProperty(value, "ownerUserId"));
  const status = readDataProperty(value, "status");
  return runnerId === null || ownerUserId === null || typeof status !== "string"
    ? null
    : Object.freeze({ runnerId, ownerUserId, status });
}

function readRunnerSessionRow(value: unknown): RunnerSessionRow | null {
  if (
    !isPlainRecord(value) ||
    !hasExactDataProperties(value, [
      "runnerSessionId",
      "runnerId",
      "restoreGeneration",
      "status",
      "closedAt",
    ])
  ) {
    return null;
  }
  const runnerSessionId = parseIdentifier(
    readDataProperty(value, "runnerSessionId"),
  );
  const runnerId = parseIdentifier(readDataProperty(value, "runnerId"));
  const restoreGeneration = readDataProperty(value, "restoreGeneration");
  const status = readDataProperty(value, "status");
  const closedAt = readDataProperty(value, "closedAt");
  return runnerSessionId === null ||
    runnerId === null ||
    typeof restoreGeneration !== "bigint" ||
    restoreGeneration < 0n ||
    typeof status !== "string" ||
    (closedAt !== null && !(closedAt instanceof Date))
    ? null
    : Object.freeze({
        runnerSessionId,
        runnerId,
        restoreGeneration,
        status,
        closedAt,
      });
}

function readMembershipRow(value: unknown): MembershipRow | null {
  if (
    !isPlainRecord(value) ||
    !hasExactDataProperties(value, [
      "projectId",
      "userId",
      "roleKey",
      "status",
      "leftAt",
    ])
  ) {
    return null;
  }
  const projectId = parseIdentifier(readDataProperty(value, "projectId"));
  const userId = parseIdentifier(readDataProperty(value, "userId"));
  const roleKey = readDataProperty(value, "roleKey");
  const status = readDataProperty(value, "status");
  const leftAt = readDataProperty(value, "leftAt");
  return projectId === null ||
    userId === null ||
    typeof roleKey !== "string" ||
    typeof status !== "string" ||
    (leftAt !== null && !(leftAt instanceof Date))
    ? null
    : Object.freeze({ projectId, userId, roleKey, status, leftAt });
}

function readCurrentGeneration(value: unknown): bigint | null {
  if (!isPlainRecord(value) || !hasExactDataProperties(value, ["generation"])) {
    return null;
  }
  const generation = readDataProperty(value, "generation");
  return typeof generation === "bigint" && generation >= 0n
    ? generation
    : null;
}

function validD0Generation(value: bigint): RestoreGeneration | null {
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  try {
    return parseRestoreGeneration(Number(value));
  } catch {
    return null;
  }
}

function readBinding(
  value: RepositoryRunnerBindingRecord | null,
  request: PreparedRequest,
): RepositoryRunnerBindingRecord | null {
  if (!isPlainRecord(value)) return null;
  const projectId = parseIdentifier(readDataProperty(value, "projectId"));
  const repositoryId = parseIdentifier(readDataProperty(value, "repositoryId"));
  const runnerId = parseIdentifier(readDataProperty(value, "runnerId"));
  const ownerUserId = parseIdentifier(readDataProperty(value, "ownerUserId"));
  const status = readDataProperty(value, "status");
  const repositoryStatus = readDataProperty(value, "repositoryStatus");
  const runnerStatus = readDataProperty(value, "runnerStatus");
  const runnerBindingStatus = readDataProperty(value, "runnerBindingStatus");
  if (
    projectId === null ||
    repositoryId === null ||
    runnerId === null ||
    ownerUserId === null ||
    projectId !== request.projectId ||
    repositoryId !== request.repositoryId ||
    runnerId !== request.principal.runnerId ||
    ownerUserId !== request.principal.ownerUserId ||
    status !== "ALLOWED" ||
    repositoryStatus !== "ACTIVE" ||
    runnerStatus === "REVOKED" ||
    runnerBindingStatus !== "ACTIVE"
  ) {
    return null;
  }
  return value as RepositoryRunnerBindingRecord;
}

function readPermission(
  value: unknown,
  request: PreparedRequest,
  roleKey: string,
): ProjectRolePermissionRecord | null {
  try {
    const permission = assertProjectRolePermissionProjectScope(
      request.projectId,
      value,
    );
    return permission.roleKey === parseProjectRole(roleKey) &&
      permission.operationKey === request.operationKey &&
      permission.enabled
      ? permission
      : null;
  } catch {
    return null;
  }
}

function matchesPrincipal(
  principal: RunnerProjectScopePrincipal,
  runner: RunnerRow,
  session: RunnerSessionRow,
  currentGeneration: bigint,
): boolean {
  return (
    runner.runnerId === principal.runnerId &&
    runner.ownerUserId === principal.ownerUserId &&
    runner.status !== "REVOKED" &&
    session.runnerSessionId === principal.runnerSessionId &&
    session.runnerId === principal.runnerId &&
    session.status === "ACTIVE" &&
    session.closedAt === null &&
    session.restoreGeneration === principal.restoreGeneration &&
    session.restoreGeneration === currentGeneration
  );
}

/**
 * Runner Project Scope entrypoint. Every authorization attempt re-reads the
 * current Runner, RunnerSession, generation, Membership, permission, and
 * Repository Runner Binding. All malformed, stale, revoked, or cross-Project
 * inputs converge on the Browser/D0 external denial shape.
 */
export class RunnerProjectScopeAuthorization
  implements RunnerProjectScopeAuthorizationPort
{
  private readonly client: PrismaClient;
  private readonly rolePermissionRepository: RolePermissionReadPort;
  private readonly repositoryRunnerBindingRepository: RepositoryRunnerBindingReadPort;

  constructor(options: RunnerProjectScopeAuthorizationOptions) {
    this.client = options.client;
    this.rolePermissionRepository =
      options.rolePermissionRepository ??
      createRolePermissionRepository(options.client);
    this.repositoryRunnerBindingRepository =
      options.repositoryRunnerBindingRepository ??
      createRepositoryRunnerBindingRepository({ client: options.client });
  }

  async authorize(value: unknown): Promise<ProjectScopeDecision> {
    const request = readRequest(value);
    if (request === null) return DENIED_DECISION;

    try {
      const [runnerValue, sessionValue, generationValue] = await Promise.all([
        this.client.runner.findUnique({
          where: { runnerId: request.principal.runnerId },
          select: RUNNER_SELECT,
        }),
        this.client.runnerSession.findUnique({
          where: { runnerSessionId: request.principal.runnerSessionId },
          select: RUNNER_SESSION_SELECT,
        }),
        this.client.restoreGeneration.findFirst({
          where: { isCurrent: true },
          select: { generation: true },
        }),
      ]);
      const runner = readRunnerRow(runnerValue);
      const session = readRunnerSessionRow(sessionValue);
      const currentGeneration = readCurrentGeneration(generationValue);
      if (
        runner === null ||
        session === null ||
        currentGeneration === null ||
        !matchesPrincipal(request.principal, runner, session, currentGeneration)
      ) {
        return DENIED_DECISION;
      }

      const membershipValue = await this.client.membership.findUnique({
        where: {
          projectId_userId: {
            projectId: request.projectId,
            userId: request.principal.ownerUserId,
          },
        },
        select: MEMBERSHIP_SELECT,
      });
      const membership = readMembershipRow(membershipValue);
      if (
        membership === null ||
        membership.projectId !== request.projectId ||
        membership.userId !== request.principal.ownerUserId ||
        membership.status !== "ACTIVE" ||
        membership.leftAt !== null
      ) {
        return DENIED_DECISION;
      }

      const bindingValue = await this.repositoryRunnerBindingRepository.read({
        projectContext: request.projectContext,
        repositoryId: request.repositoryId,
        runnerId: request.principal.runnerId,
        ownerUserId: request.principal.ownerUserId,
      });
      if (readBinding(bindingValue, request) === null) return DENIED_DECISION;

      const permissionValue = await this.rolePermissionRepository.read({
        projectContext: request.projectContext,
        roleKey: membership.roleKey,
        operationKey: request.operationKey,
      });
      if (readPermission(permissionValue, request, membership.roleKey) === null) {
        return DENIED_DECISION;
      }

      const restoreGeneration = validD0Generation(currentGeneration);
      if (restoreGeneration === null) return DENIED_DECISION;

      const principal = createProjectScopePrincipal({
        actorKind: "USER",
        actorId: request.principal.ownerUserId,
      });
      return authorizeProjectScope({
        principal,
        projectContext: request.projectContext,
        operationKey: request.operationKey,
        record: request.record,
        restoreGeneration,
        currentRestoreGeneration: restoreGeneration,
      });
    } catch {
      return DENIED_DECISION;
    }
  }
}

export function createRunnerProjectScopeAuthorization(
  options: RunnerProjectScopeAuthorizationOptions,
): RunnerProjectScopeAuthorization {
  return new RunnerProjectScopeAuthorization(options);
}

export const RunnerProjectScope = RunnerProjectScopeAuthorization;
export const createRunnerProjectScope = createRunnerProjectScopeAuthorization;
