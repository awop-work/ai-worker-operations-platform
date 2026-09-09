import type { AuthenticatedApplicationSession } from "@/src/auth/application-session.js";
import { parseApplicationSessionCookie } from "@/src/auth/session-cookie.js";
import {
  createInternalApiError,
  createInternalApiErrorResponse,
  INTERNAL_API_INVALID_REQUEST_CODE,
  type InternalApiErrorPayload,
  type InternalApiErrorResponse,
  type InternalApiLimitProfile,
  type InternalApiRequest,
  deserializeInternalApiRequest,
  serializeInternalApiRequest,
  toInternalApiErrorPayload,
} from "@/src/awop-protocol/internal-api-contract";
import {
  authorizeProjectScope,
  PROJECT_SCOPE_ALLOWED_OUTCOME,
  type ProjectScopeAllowed,
  type ProjectScopeDecision,
} from "@/src/control-server/authorization/project-scope.js";
import type {
  RunnerProjectScopeAuthorizationPort,
} from "@/src/control-server/authorization/project-scope-runner.js";
import { isProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  parseProjectId,
  parseRestoreGeneration,
  type ProjectId,
  type RestoreGeneration,
} from "@/src/awop-protocol/contracts";
import {
  parseProjectOperation,
  type ProjectOperation,
} from "@/src/control-server/authorization/role-permissions-contract.js";

export const INTERNAL_API_AUTH_ALLOWED_OUTCOME = "ALLOWED" as const;
export const INTERNAL_API_AUTH_DENIED_OUTCOME = "DENIED" as const;
export const INTERNAL_API_AUTH_TRANSPORT_BROWSER = "BROWSER" as const;
export const INTERNAL_API_AUTH_TRANSPORT_RUNNER = "RUNNER" as const;

/**
 * Authentication failures and Project Scope failures intentionally use the
 * existing C0 invalid-request shape. Callers cannot distinguish a missing
 * session, a revoked Runner, a non-member Project, or a missing target.
 */
export const INTERNAL_API_AUTH_REJECTED_CODE =
  INTERNAL_API_INVALID_REQUEST_CODE;

export type BrowserSessionAuthenticationPort = Readonly<{
  authenticate(
    material: unknown,
  ): AuthenticatedApplicationSession | null | Promise<AuthenticatedApplicationSession | null>;
}>;

export type BrowserInternalApiAuthRequest = Readonly<{
  /** A C0 versioned request Envelope. */
  envelope: unknown;
  /** The raw HTTP Cookie header; the session material never leaves this boundary. */
  cookieHeader: unknown;
  /** A route selector only; membership and permissions are server-side. */
  projectId: unknown;
  operationKey: unknown;
  /** The server-resolved target record, including its Project ID. */
  record: unknown;
}>;

export type RunnerInternalApiAuthRequest = Readonly<{
  /** A C0 versioned request Envelope. */
  envelope: unknown;
  /** An opaque Runner credential/capability consumed by the 05-side verifier. */
  credential: unknown;
  /** A route selector only; binding and membership are server-side. */
  projectId: unknown;
  repositoryId: unknown;
  operationKey: unknown;
  /** The server-resolved target record, including its Project ID. */
  record: unknown;
}>;

export type InternalApiAuthContext<TPayload = unknown> = Readonly<{
  transport:
    | typeof INTERNAL_API_AUTH_TRANSPORT_BROWSER
    | typeof INTERNAL_API_AUTH_TRANSPORT_RUNNER;
  request: InternalApiRequest<TPayload>;
  scope: ProjectScopeAllowed;
}>;

export type InternalApiAuthAllowed<TPayload = unknown> = Readonly<{
  outcome: typeof INTERNAL_API_AUTH_ALLOWED_OUTCOME;
  context: InternalApiAuthContext<TPayload>;
}>;

export type InternalApiAuthDenied = Readonly<{
  outcome: typeof INTERNAL_API_AUTH_DENIED_OUTCOME;
  error: InternalApiErrorPayload;
  /** Present only when the C0 request Envelope was valid enough to echo safely. */
  response?: InternalApiErrorResponse;
}>;

export type InternalApiAuthResult<TPayload = unknown> =
  | InternalApiAuthAllowed<TPayload>
  | InternalApiAuthDenied;

export type InternalApiHandledResult<TPayload, TResult> =
  | InternalApiAuthDenied
  | Readonly<{
      outcome: "HANDLED";
      context: InternalApiAuthContext<TPayload>;
      value: TResult;
    }>;

export type BrowserInternalApiAuthOptions = Readonly<{
  sessionAuthenticator: BrowserSessionAuthenticationPort;
  scope: BrowserInternalApiScopePort;
  limitProfile: InternalApiLimitProfile;
}>;

export type RunnerInternalApiAuthOptions = Readonly<{
  scope: RunnerProjectScopeAuthorizationPort;
  limitProfile: InternalApiLimitProfile;
}>;

export type InternalApiAuthOptions = Readonly<{
  browser: BrowserInternalApiAuthOptions;
  runner: RunnerInternalApiAuthOptions;
}>;

export type BrowserInternalApiScopePort = Readonly<{
  authorize(value: unknown): Promise<ProjectScopeDecision>;
}>;

const BROWSER_REQUEST_FIELDS = [
  "envelope",
  "cookieHeader",
  "projectId",
  "operationKey",
  "record",
] as const;

const RUNNER_REQUEST_FIELDS = [
  "envelope",
  "credential",
  "projectId",
  "repositoryId",
  "operationKey",
  "record",
] as const;

const SCOPE_ALLOWED_FIELDS = [
  "outcome",
  "principal",
  "projectContext",
  "operationKey",
  "recordProjectId",
  "restoreGeneration",
] as const;

type PreparedScopeRequest = Readonly<{
  projectId: ProjectId;
  operationKey: ProjectOperation;
  record: unknown;
  recordProjectId: ProjectId;
}>;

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

function readRecordProjectId(value: unknown): ProjectId | null {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return null;
  }

  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, "projectId");
    if (descriptor === undefined || !("value" in descriptor)) return null;
    return parseProjectId(descriptor.value);
  } catch {
    return null;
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

function readSafeIdentifier(value: unknown): string | null {
  return isSafeIdentifier(value) ? value : null;
}

function readBrowserRequest(value: unknown): BrowserInternalApiAuthRequest | null {
  if (!isPlainRecord(value) || !hasExactDataProperties(value, BROWSER_REQUEST_FIELDS)) {
    return null;
  }

  return Object.freeze({
    envelope: readDataProperty(value, "envelope"),
    cookieHeader: readDataProperty(value, "cookieHeader"),
    projectId: readDataProperty(value, "projectId"),
    operationKey: readDataProperty(value, "operationKey"),
    record: readDataProperty(value, "record"),
  });
}

function readRunnerRequest(value: unknown): RunnerInternalApiAuthRequest | null {
  if (!isPlainRecord(value) || !hasExactDataProperties(value, RUNNER_REQUEST_FIELDS)) {
    return null;
  }

  return Object.freeze({
    envelope: readDataProperty(value, "envelope"),
    credential: readDataProperty(value, "credential"),
    projectId: readDataProperty(value, "projectId"),
    repositoryId: readDataProperty(value, "repositoryId"),
    operationKey: readDataProperty(value, "operationKey"),
    record: readDataProperty(value, "record"),
  });
}

function envelopeProjectMatches(
  envelope: InternalApiRequest<unknown>,
  projectId: ProjectId,
): boolean {
  const value = readDataProperty(
    envelope as unknown as Record<string, unknown>,
    "projectId",
  );
  if (value === undefined) return true;

  try {
    return parseProjectId(value) === projectId;
  } catch {
    return false;
  }
}

/**
 * Normalize through the C0 wire representation before authentication. This
 * keeps the exact, size-checked payload representation that an endpoint will
 * receive; a stateful `toJSON` value cannot change after authorization.
 */
function validateAndNormalizeRequest<TPayload>(
  value: unknown,
  limitProfile: InternalApiLimitProfile,
): InternalApiRequest<TPayload> {
  const serialized = serializeInternalApiRequest(value, limitProfile);
  return deserializeInternalApiRequest<TPayload>(serialized, limitProfile);
}

function prepareScopeRequest(
  envelope: InternalApiRequest<unknown>,
  projectIdInput: unknown,
  operationKeyInput: unknown,
  record: unknown,
): PreparedScopeRequest | null {
  let projectId: ProjectId;
  let operationKey: ProjectOperation;
  try {
    projectId = parseProjectId(projectIdInput);
    operationKey = parseProjectOperation(operationKeyInput);
  } catch {
    return null;
  }

  if (!envelopeProjectMatches(envelope, projectId)) return null;

  const recordProjectId = readRecordProjectId(record);
  if (recordProjectId === null || recordProjectId !== projectId) return null;

  return Object.freeze({ projectId, operationKey, record, recordProjectId });
}

function restoreGenerationMatches(
  envelope: InternalApiRequest<unknown>,
  value: unknown,
): boolean {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, "restoreGeneration");
    if (descriptor === undefined || !("value" in descriptor)) return false;
    return (
      typeof descriptor.value === "bigint" &&
      descriptor.value >= 0n &&
      BigInt(envelope.restoreGeneration) === descriptor.value
    );
  } catch {
    return false;
  }
}

function readAllowedScope(
  value: unknown,
  expected: Readonly<{
    projectId: ProjectId;
    operationKey: ProjectOperation;
    recordProjectId: ProjectId;
    restoreGeneration: RestoreGeneration;
    actorId?: string;
  }>,
): ProjectScopeAllowed | null {
  if (
    !isPlainRecord(value) ||
    !hasExactDataProperties(value, SCOPE_ALLOWED_FIELDS) ||
    readDataProperty(value, "outcome") !== PROJECT_SCOPE_ALLOWED_OUTCOME
  ) {
    return null;
  }

  const principal = readDataProperty(value, "principal");
  const projectContext = readDataProperty(value, "projectContext");
  const principalRecord = isPlainRecord(principal) ? principal : null;
  if (
    principalRecord === null ||
    !hasExactDataProperties(principalRecord, ["actorKind", "actorId"]) ||
    readDataProperty(principalRecord, "actorKind") !== "USER" ||
    !isProjectContext(projectContext)
  ) {
    return null;
  }

  const actorId = readSafeIdentifier(readDataProperty(principalRecord, "actorId"));
  if (actorId === null || (expected.actorId !== undefined && actorId !== expected.actorId)) {
    return null;
  }

  let projectId: ProjectId;
  let operationKey: ProjectOperation;
  let recordProjectId: ProjectId;
  let restoreGeneration: RestoreGeneration;
  try {
    projectId = parseProjectId(
      readDataProperty(projectContext as unknown as Record<string, unknown>, "projectId"),
    );
    operationKey = parseProjectOperation(readDataProperty(value, "operationKey"));
    recordProjectId = parseProjectId(readDataProperty(value, "recordProjectId"));
    restoreGeneration = parseRestoreGeneration(
      readDataProperty(value, "restoreGeneration"),
    );
  } catch {
    return null;
  }

  if (
    projectId !== expected.projectId ||
    operationKey !== expected.operationKey ||
    recordProjectId !== expected.recordProjectId ||
    restoreGeneration !== expected.restoreGeneration
  ) {
    return null;
  }

  try {
    const rechecked = authorizeProjectScope({
      principal,
      projectContext,
      operationKey,
      record: { projectId: recordProjectId },
      restoreGeneration,
      currentRestoreGeneration: restoreGeneration,
    });
    if (rechecked.outcome !== PROJECT_SCOPE_ALLOWED_OUTCOME) return null;
    return rechecked;
  } catch {
    return null;
  }
}

function createSafeErrorResponse(
  request: InternalApiRequest<unknown>,
  error: InternalApiErrorPayload,
  limitProfile: InternalApiLimitProfile,
): InternalApiErrorResponse | undefined {
  try {
    return createInternalApiErrorResponse(
      {
        schemaVersion: request.schemaVersion,
        operationId: request.operationId,
        payloadDigest: request.payloadDigest,
        restoreGeneration: request.restoreGeneration,
        payload: error,
      },
      limitProfile,
    );
  } catch {
    return undefined;
  }
}

function denied(
  limitProfile: InternalApiLimitProfile,
  error: InternalApiErrorPayload = createInternalApiError(
    INTERNAL_API_AUTH_REJECTED_CODE,
  ),
  request?: InternalApiRequest<unknown>,
): InternalApiAuthDenied {
  const response =
    request === undefined
      ? undefined
      : createSafeErrorResponse(request, error, limitProfile);
  return Object.freeze({
    outcome: INTERNAL_API_AUTH_DENIED_OUTCOME,
    error,
    ...(response === undefined ? {} : { response }),
  });
}

function deniedForValidation(
  limitProfile: InternalApiLimitProfile,
  error: unknown,
): InternalApiAuthDenied {
  return denied(limitProfile, toInternalApiErrorPayload(error));
}

function allowed<TPayload>(
  transport:
    | typeof INTERNAL_API_AUTH_TRANSPORT_BROWSER
    | typeof INTERNAL_API_AUTH_TRANSPORT_RUNNER,
  request: InternalApiRequest<TPayload>,
  scope: ProjectScopeAllowed,
): InternalApiAuthAllowed<TPayload> {
  return Object.freeze({
    outcome: INTERNAL_API_AUTH_ALLOWED_OUTCOME,
    context: Object.freeze({ transport, request, scope }),
  });
}

export class BrowserInternalApiAuthMiddleware {
  private readonly sessionAuthenticator: BrowserSessionAuthenticationPort;
  private readonly scope: BrowserInternalApiScopePort;
  private readonly limitProfile: InternalApiLimitProfile;

  constructor(options: BrowserInternalApiAuthOptions) {
    this.sessionAuthenticator = options.sessionAuthenticator;
    this.scope = options.scope;
    this.limitProfile = options.limitProfile;
  }

  async authorize<TPayload = unknown>(
    value: unknown,
  ): Promise<InternalApiAuthResult<TPayload>> {
    const input = readBrowserRequest(value);
    if (input === null) return denied(this.limitProfile);

    let request: InternalApiRequest<TPayload>;
    try {
      request = validateAndNormalizeRequest<TPayload>(
        input.envelope,
        this.limitProfile,
      );
    } catch (error: unknown) {
      return deniedForValidation(this.limitProfile, error);
    }

    const prepared = prepareScopeRequest(
      request,
      input.projectId,
      input.operationKey,
      input.record,
    );
    if (prepared === null) return denied(this.limitProfile, undefined, request);

    let material: string | null;
    try {
      material = parseApplicationSessionCookie(input.cookieHeader);
    } catch {
      material = null;
    }
    if (material === null) return denied(this.limitProfile, undefined, request);

    let session: AuthenticatedApplicationSession | null;
    try {
      session = await this.sessionAuthenticator.authenticate(material);
    } catch {
      session = null;
    }
    if (
      session === null ||
      !restoreGenerationMatches(request, session)
    ) {
      return denied(this.limitProfile, undefined, request);
    }

    const actorId = readSafeIdentifier(
      readDataProperty(
        session as unknown as Record<string, unknown>,
        "userId",
      ),
    );
    if (actorId === null) return denied(this.limitProfile, undefined, request);

    let decision: ProjectScopeDecision;
    try {
      decision = await this.scope.authorize({
        session,
        projectId: prepared.projectId,
        operationKey: prepared.operationKey,
        record: prepared.record,
      });
    } catch {
      return denied(this.limitProfile, undefined, request);
    }

    const scope = readAllowedScope(decision, {
      projectId: prepared.projectId,
      operationKey: prepared.operationKey,
      recordProjectId: prepared.recordProjectId,
      restoreGeneration: request.restoreGeneration,
      actorId,
    });
    return scope === null
      ? denied(this.limitProfile, undefined, request)
      : allowed(INTERNAL_API_AUTH_TRANSPORT_BROWSER, request, scope);
  }

  async handle<TPayload, TResult>(
    value: unknown,
    handler: (context: InternalApiAuthContext<TPayload>) => TResult | Promise<TResult>,
  ): Promise<InternalApiHandledResult<TPayload, TResult>> {
    const result = await this.authorize<TPayload>(value);
    if (result.outcome === INTERNAL_API_AUTH_DENIED_OUTCOME) return result;
    return Object.freeze({
      outcome: "HANDLED",
      context: result.context,
      value: await handler(result.context),
    });
  }
}

export class RunnerInternalApiAuthMiddleware {
  private readonly scope: RunnerProjectScopeAuthorizationPort;
  private readonly limitProfile: InternalApiLimitProfile;

  constructor(options: RunnerInternalApiAuthOptions) {
    this.scope = options.scope;
    this.limitProfile = options.limitProfile;
  }

  async authorize<TPayload = unknown>(
    value: unknown,
  ): Promise<InternalApiAuthResult<TPayload>> {
    const input = readRunnerRequest(value);
    if (input === null) return denied(this.limitProfile);

    let request: InternalApiRequest<TPayload>;
    try {
      request = validateAndNormalizeRequest<TPayload>(
        input.envelope,
        this.limitProfile,
      );
    } catch (error: unknown) {
      return deniedForValidation(this.limitProfile, error);
    }

    const prepared = prepareScopeRequest(
      request,
      input.projectId,
      input.operationKey,
      input.record,
    );
    const repositoryId = readSafeIdentifier(input.repositoryId);
    if (
      prepared === null ||
      repositoryId === null ||
      input.credential === undefined
    ) {
      return denied(this.limitProfile, undefined, request);
    }

    let decision: ProjectScopeDecision;
    try {
      // The existing Runner Scope owns credential verification. This module
      // never parses, stores, mints, or returns the opaque credential.
      decision = await this.scope.authorize({
        principal: input.credential,
        projectId: prepared.projectId,
        repositoryId,
        operationKey: prepared.operationKey,
        record: prepared.record,
      });
    } catch {
      return denied(this.limitProfile, undefined, request);
    }

    const scope = readAllowedScope(decision, {
      projectId: prepared.projectId,
      operationKey: prepared.operationKey,
      recordProjectId: prepared.recordProjectId,
      restoreGeneration: request.restoreGeneration,
    });
    return scope === null
      ? denied(this.limitProfile, undefined, request)
      : allowed(INTERNAL_API_AUTH_TRANSPORT_RUNNER, request, scope);
  }

  async handle<TPayload, TResult>(
    value: unknown,
    handler: (context: InternalApiAuthContext<TPayload>) => TResult | Promise<TResult>,
  ): Promise<InternalApiHandledResult<TPayload, TResult>> {
    const result = await this.authorize<TPayload>(value);
    if (result.outcome === INTERNAL_API_AUTH_DENIED_OUTCOME) return result;
    return Object.freeze({
      outcome: "HANDLED",
      context: result.context,
      value: await handler(result.context),
    });
  }
}

export class InternalApiAuthMiddleware {
  readonly browser: BrowserInternalApiAuthMiddleware;
  readonly runner: RunnerInternalApiAuthMiddleware;

  constructor(options: InternalApiAuthOptions) {
    this.browser = new BrowserInternalApiAuthMiddleware(options.browser);
    this.runner = new RunnerInternalApiAuthMiddleware(options.runner);
  }

  authorizeBrowser<TPayload = unknown>(
    value: unknown,
  ): Promise<InternalApiAuthResult<TPayload>> {
    return this.browser.authorize<TPayload>(value);
  }

  authorizeRunner<TPayload = unknown>(
    value: unknown,
  ): Promise<InternalApiAuthResult<TPayload>> {
    return this.runner.authorize<TPayload>(value);
  }

  handleBrowser<TPayload, TResult>(
    value: unknown,
    handler: (context: InternalApiAuthContext<TPayload>) => TResult | Promise<TResult>,
  ): Promise<InternalApiHandledResult<TPayload, TResult>> {
    return this.browser.handle<TPayload, TResult>(value, handler);
  }

  handleRunner<TPayload, TResult>(
    value: unknown,
    handler: (context: InternalApiAuthContext<TPayload>) => TResult | Promise<TResult>,
  ): Promise<InternalApiHandledResult<TPayload, TResult>> {
    return this.runner.handle<TPayload, TResult>(value, handler);
  }
}

export function createBrowserInternalApiAuthMiddleware(
  options: BrowserInternalApiAuthOptions,
): BrowserInternalApiAuthMiddleware {
  return new BrowserInternalApiAuthMiddleware(options);
}

export function createRunnerInternalApiAuthMiddleware(
  options: RunnerInternalApiAuthOptions,
): RunnerInternalApiAuthMiddleware {
  return new RunnerInternalApiAuthMiddleware(options);
}

export function createInternalApiAuthMiddleware(
  options: InternalApiAuthOptions,
): InternalApiAuthMiddleware {
  return new InternalApiAuthMiddleware(options);
}

export const createBrowserInternalApiAuth =
  createBrowserInternalApiAuthMiddleware;
export const createRunnerInternalApiAuth =
  createRunnerInternalApiAuthMiddleware;
export const createInternalApiAuth = createInternalApiAuthMiddleware;
