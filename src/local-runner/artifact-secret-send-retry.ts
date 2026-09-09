import {
  ARTIFACT_SECRET_FORMATS,
  ArtifactSecretScannerError,
  type ArtifactSecretFinding,
  type ArtifactSecretPassedScanInput,
  type ArtifactSecretScanBlocked,
  type ArtifactSecretScanFailureCode,
  type ArtifactSecretScanOutcome,
  type ArtifactSecretScanPassed,
  type ArtifactSecretScannerBoundary,
  type ArtifactSecretSendable,
  type ArtifactSecretSendResult,
} from "./artifact-secret-scanner.js";
import type { ArtifactSecretRedactionBoundary } from "./artifact-secret-redaction.js";
import type { RunnerExecutionScopeInput } from "./execution-slots-queue.js";
import { parseArtifactId, type ArtifactId } from "@/src/awop-protocol/contracts";

/** C2 retries are bounded so a failed local boundary can never loop forever. */
export const ARTIFACT_SECRET_SEND_RETRY_MAX_ATTEMPTS = 3 as const;
export const ARTIFACT_SECRET_SEND_RETRY_DEFAULT_SCAN_ATTEMPTS =
  ARTIFACT_SECRET_SEND_RETRY_MAX_ATTEMPTS;
export const ARTIFACT_SECRET_SEND_RETRY_DEFAULT_SEND_ATTEMPTS =
  ARTIFACT_SECRET_SEND_RETRY_MAX_ATTEMPTS;

export const ARTIFACT_SECRET_SEND_RETRY_ERROR_CODES = [
  "ARTIFACT_SECRET_SEND_RETRY_INPUT_INVALID",
  "ARTIFACT_SECRET_SEND_RETRY_CONFIGURATION_INVALID",
  "ARTIFACT_SECRET_SEND_RETRY_RESCAN_REQUIRED",
] as const;

export type ArtifactSecretSendRetryErrorCode =
  (typeof ARTIFACT_SECRET_SEND_RETRY_ERROR_CODES)[number];

export type ArtifactSecretSendRetryField =
  | "scanner"
  | "redaction"
  | "scope"
  | "input"
  | "send"
  | "candidate"
  | "maxAttempts";

const ERROR_MESSAGES: Readonly<
  Record<ArtifactSecretSendRetryErrorCode, string>
> = {
  ARTIFACT_SECRET_SEND_RETRY_INPUT_INVALID:
    "Artifact Secret send retry input is invalid.",
  ARTIFACT_SECRET_SEND_RETRY_CONFIGURATION_INVALID:
    "Artifact Secret send retry is not configured.",
  ARTIFACT_SECRET_SEND_RETRY_RESCAN_REQUIRED:
    "The Artifact must pass a new local Secret scan before sending.",
};

/** Errors expose stable codes and safe field names only. */
export class ArtifactSecretSendRetryError extends Error {
  constructor(
    readonly code: ArtifactSecretSendRetryErrorCode,
    readonly field?: ArtifactSecretSendRetryField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ArtifactSecretSendRetryError";
  }
}

export type ArtifactSecretSendRetrySender = (
  value: ArtifactSecretSendable,
) => unknown | PromiseLike<unknown>;

/** The C0 scanner methods used by this boundary. */
export type ArtifactSecretSendRetryScanner = Pick<
  ArtifactSecretScannerBoundary,
  "scanBeforeSend" | "sendScanned"
>;

/** The only C1 operation needed by the C2 send composition. */
export type ArtifactSecretSendRetryRedaction = Pick<
  ArtifactSecretRedactionBoundary,
  "rescan"
>;

export type ArtifactSecretSendRetryOptions = Readonly<{
  scanner: unknown;
  redaction?: unknown;
  /** Applies to scanner and C1 rescan failures when the specific value is absent. */
  maxAttempts?: unknown;
  maxScanAttempts?: unknown;
  maxSendAttempts?: unknown;
}>;

export type ArtifactSecretSendRetryFailureCode =
  | ArtifactSecretScanFailureCode
  | "SCANNER_FAILED"
  | "SEND_FAILED"
  | "REDACTION_REQUIRED";

export type ArtifactSecretSendRetryResult = Readonly<{
  status: "SENT" | "BLOCKED";
  sent: boolean;
  /** False for every scan, queue, rescan, and send failure. */
  requiredArtifactComplete: boolean;
  artifactComplete: boolean;
  completionAllowed: boolean;
  artifactId?: ArtifactId;
  candidateId?: string;
  scan?: ArtifactSecretScanOutcome;
  response: unknown;
  scanAttempts: number;
  sendAttempts: number;
  failureCode?: ArtifactSecretSendRetryFailureCode;
}>;

type ScannerPort = Readonly<{
  scanAndSend?: (
    scope: RunnerExecutionScopeInput,
    input: unknown,
    send: ArtifactSecretSendRetrySender,
  ) => unknown | PromiseLike<unknown>;
  scanBeforeSend: (
    scope: RunnerExecutionScopeInput,
    input: unknown,
  ) => unknown | PromiseLike<unknown>;
  sendScanned: (
    scope: RunnerExecutionScopeInput,
    scanned: ArtifactSecretPassedScanInput,
    send: ArtifactSecretSendRetrySender,
  ) => unknown | PromiseLike<unknown>;
}>;

type RedactionPort = Readonly<{
  rescan: (
    scope: RunnerExecutionScopeInput,
    candidate: unknown,
  ) => unknown | PromiseLike<unknown>;
}>;

type ParsedCandidate = Readonly<{
  candidateId: string;
  artifactId: ArtifactId;
  status: "UNSCANNED" | "PASSED" | "DETECTED" | "FAILED";
  sendableArtifact?: ArtifactSecretSendable;
  failureCode?: ArtifactSecretScanFailureCode;
}>;

type ParsedScan = Readonly<{
  outcome: ArtifactSecretScanOutcome;
  passed: ArtifactSecretScanPassed | undefined;
}>;

type CompletedArtifact = Readonly<{
  artifactId: ArtifactId;
  scan: ArtifactSecretScanOutcome;
  response: unknown;
  scanAttempts: number;
  sendAttempts: number;
}>;

const OPTION_FIELDS = new Set([
  "scanner",
  "redaction",
  "maxAttempts",
  "maxScanAttempts",
  "maxSendAttempts",
]);
const FORMAT_SET = new Set<string>(ARTIFACT_SECRET_FORMATS);

function fail(
  code: ArtifactSecretSendRetryErrorCode,
  field?: ArtifactSecretSendRetryField,
): never {
  throw new ArtifactSecretSendRetryError(code, field);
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

function hasOwn(value: Record<string, unknown>, field: string): boolean {
  try {
    return Object.prototype.hasOwnProperty.call(value, field);
  } catch {
    return false;
  }
}

function readOwn(value: Record<string, unknown>, field: string): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail("ARTIFACT_SECRET_SEND_RETRY_INPUT_INVALID", "candidate");
    }
    return descriptor.value;
  } catch {
    return fail("ARTIFACT_SECRET_SEND_RETRY_INPUT_INVALID", "candidate");
  }
}

function assertKnownFields(
  value: Record<string, unknown>,
  allowed: ReadonlySet<string>,
): void {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return fail("ARTIFACT_SECRET_SEND_RETRY_INPUT_INVALID", "candidate");
  }
  for (const key of keys) {
    if (typeof key !== "string" || !allowed.has(key)) {
      return fail("ARTIFACT_SECRET_SEND_RETRY_INPUT_INVALID", "candidate");
    }
    readOwn(value, key);
  }
}

function safeIdentifier(value: unknown): string | undefined {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value)
  ) {
    return undefined;
  }
  return value;
}

function parseAttempts(value: unknown, field: "maxAttempts"): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > ARTIFACT_SECRET_SEND_RETRY_MAX_ATTEMPTS
  ) {
    return fail("ARTIFACT_SECRET_SEND_RETRY_CONFIGURATION_INVALID", field);
  }
  return value;
}

function readMethod(
  value: unknown,
  field: "scanner" | "redaction",
  name: string,
): (...args: never[]) => unknown {
  if (typeof value !== "object" || value === null) {
    return fail("ARTIFACT_SECRET_SEND_RETRY_CONFIGURATION_INVALID", field);
  }
  let method: unknown;
  try {
    method = Reflect.get(value, name);
  } catch {
    return fail("ARTIFACT_SECRET_SEND_RETRY_CONFIGURATION_INVALID", field);
  }
  if (typeof method !== "function") {
    return fail("ARTIFACT_SECRET_SEND_RETRY_CONFIGURATION_INVALID", field);
  }
  return method as (...args: never[]) => unknown;
}

function readOptionalMethod(
  value: unknown,
  field: "scanner",
  name: string,
): ((...args: never[]) => unknown) | undefined {
  if (typeof value !== "object" || value === null) {
    return fail("ARTIFACT_SECRET_SEND_RETRY_CONFIGURATION_INVALID", field);
  }
  let method: unknown;
  try {
    method = Reflect.get(value, name);
  } catch {
    return fail("ARTIFACT_SECRET_SEND_RETRY_CONFIGURATION_INVALID", field);
  }
  if (method === undefined) return undefined;
  if (typeof method !== "function") {
    return fail("ARTIFACT_SECRET_SEND_RETRY_CONFIGURATION_INVALID", field);
  }
  return method as (...args: never[]) => unknown;
}

function safeScanner(value: unknown): ScannerPort {
  const scanAndSend = readOptionalMethod(value, "scanner", "scanAndSend");
  const scan = readMethod(value, "scanner", "scanBeforeSend");
  const sendScanned = readMethod(value, "scanner", "sendScanned");
  return {
    ...(scanAndSend === undefined
      ? {}
      : {
          scanAndSend: (scope, input, send) =>
            Reflect.apply(scanAndSend, value, [scope, input, send]),
        }),
    scanBeforeSend: (scope, input) => Reflect.apply(scan, value, [scope, input]),
    sendScanned: (scope, scanned, send) =>
      Reflect.apply(sendScanned, value, [scope, scanned, send]),
  };
}

function safeRedaction(value: unknown): RedactionPort | undefined {
  if (value === undefined) return undefined;
  const rescan = readMethod(value, "redaction", "rescan");
  return {
    rescan: (scope, candidate) =>
      Reflect.apply(rescan, value, [scope, candidate]),
  };
}

function parseArtifact(value: unknown): ArtifactId | undefined {
  try {
    return parseArtifactId(value);
  } catch {
    return undefined;
  }
}

function artifactIdFromInput(value: unknown): ArtifactId | undefined {
  if (!isPlainRecord(value) || !hasOwn(value, "artifactId")) return undefined;
  try {
    return parseArtifact(readOwn(value, "artifactId"));
  } catch {
    return undefined;
  }
}

function candidateIdFromInput(value: unknown): string | undefined {
  try {
    if (isPlainRecord(value) && hasOwn(value, "candidateId")) {
      return safeIdentifier(readOwn(value, "candidateId"));
    }
    return safeIdentifier(value);
  } catch {
    return undefined;
  }
}

function artifactOwnershipKey(artifactId: ArtifactId): string {
  return `artifact:${artifactId}`;
}

function candidateOwnershipKey(candidateId: string): string {
  return `candidate:${candidateId}`;
}

function parseSendable(value: unknown): ArtifactSecretSendable | undefined {
  if (!isPlainRecord(value)) return undefined;
  if (
    !hasOwn(value, "artifactId") ||
    !hasOwn(value, "body") ||
    !hasOwn(value, "scanStatus")
  ) {
    return undefined;
  }
  const artifactId = parseArtifact(readOwn(value, "artifactId"));
  const bodyValue = readOwn(value, "body");
  const scanStatus = readOwn(value, "scanStatus");
  const metadata = hasOwn(value, "metadata")
    ? readOwn(value, "metadata")
    : undefined;
  if (
    artifactId === undefined ||
    !(bodyValue instanceof Uint8Array) ||
    scanStatus !== "PASSED" ||
    (metadata !== undefined && typeof metadata !== "string")
  ) {
    return undefined;
  }
  // Keep module-private Scanner proof properties intact. C0 validates the
  // proof and exact bytes again before any callback can observe the payload.
  return value as ArtifactSecretSendable;
}

function cloneSendable(
  sendable: ArtifactSecretSendable,
): ArtifactSecretSendable {
  const clone = {
    artifactId: sendable.artifactId,
    body: new Uint8Array(sendable.body),
    metadata: sendable.metadata,
    scanStatus: "PASSED" as const,
  };
  try {
    for (const symbol of Object.getOwnPropertySymbols(sendable)) {
      const descriptor = Object.getOwnPropertyDescriptor(sendable, symbol);
      if (descriptor === undefined || !("value" in descriptor)) continue;
      if (!descriptor.enumerable) continue;
      Object.defineProperty(clone, symbol, {
        configurable: true,
        enumerable: true,
        value: descriptor.value,
        writable: true,
      });
    }
  } catch {
    return fail("ARTIFACT_SECRET_SEND_RETRY_RESCAN_REQUIRED", "candidate");
  }
  return Object.freeze(clone);
}

function cloneFinding(value: unknown): ArtifactSecretFinding | undefined {
  if (!isPlainRecord(value)) return undefined;
  const format = readOwn(value, "format");
  const location = readOwn(value, "location");
  if (
    typeof format !== "string" ||
    !FORMAT_SET.has(format) ||
    (location !== "body" && location !== "metadata")
  ) {
    return undefined;
  }
  return Object.freeze({
    format: format as ArtifactSecretFinding["format"],
    location,
  });
}

function safeFindings(value: unknown): readonly ArtifactSecretFinding[] {
  if (!Array.isArray(value)) return Object.freeze([]);
  const findings: ArtifactSecretFinding[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    const finding = cloneFinding(item);
    if (finding === undefined) continue;
    const key = `${finding.format}:${finding.location}`;
    if (seen.has(key)) continue;
    seen.add(key);
    findings.push(finding);
  }
  return Object.freeze(findings);
}

function safeFailureCode(value: unknown): ArtifactSecretScanFailureCode | undefined {
  if (
    value === "QUEUE_FAILED" ||
    value === "DETECTOR_FAILED" ||
    value === "QUARANTINE_FAILED"
  ) {
    return value;
  }
  return undefined;
}

function parseScan(value: unknown): ParsedScan | undefined {
  if (!isPlainRecord(value)) return undefined;
  const artifactId = parseArtifact(readOwn(value, "artifactId"));
  const status = readOwn(value, "status");
  if (artifactId === undefined) return undefined;

  if (status === "PASSED") {
    if (
      readOwn(value, "sendable") !== true ||
      readOwn(value, "quarantined") !== false
    ) {
      return undefined;
    }
    const sendable = parseSendable(readOwn(value, "sendableArtifact"));
    const findings = readOwn(value, "findings");
    if (
      sendable === undefined ||
      sendable.artifactId !== artifactId ||
      !Array.isArray(findings) ||
      findings.length !== 0
    ) {
      return undefined;
    }
    const passed = Object.freeze({
      artifactId,
      status: "PASSED" as const,
      sendable: true as const,
      quarantined: false as const,
      findings: Object.freeze([]) as readonly [],
      sendableArtifact: sendable,
    });
    return Object.freeze({ outcome: passed, passed });
  }

  if (status !== "DETECTED" && status !== "FAILED") return undefined;
  if (readOwn(value, "sendable") !== false) return undefined;
  const quarantineId = hasOwn(value, "quarantineId")
    ? safeIdentifier(readOwn(value, "quarantineId"))
    : undefined;
  const failureCode = hasOwn(value, "failureCode")
    ? safeFailureCode(readOwn(value, "failureCode"))
    : undefined;
  const blocked: ArtifactSecretScanBlocked = Object.freeze({
    artifactId,
    status,
    sendable: false,
    quarantined:
      hasOwn(value, "quarantined") && readOwn(value, "quarantined") === true,
    ...(quarantineId === undefined ? {} : { quarantineId }),
    findings: safeFindings(
      hasOwn(value, "findings") ? readOwn(value, "findings") : undefined,
    ),
    ...(failureCode === undefined ? {} : { failureCode }),
  });
  return Object.freeze({ outcome: blocked, passed: undefined });
}

function parseScannerResult(value: unknown): ParsedScan | undefined {
  if (isPlainRecord(value) && hasOwn(value, "scan")) {
    return parseScan(readOwn(value, "scan"));
  }
  return parseScan(value);
}

function parseCandidate(value: unknown): ParsedCandidate | undefined {
  if (!isPlainRecord(value)) return undefined;
  const candidateId = safeIdentifier(readOwn(value, "candidateId"));
  const artifactId = parseArtifact(readOwn(value, "artifactId"));
  const status = readOwn(value, "scanStatus");
  if (
    candidateId === undefined ||
    artifactId === undefined ||
    (status !== "UNSCANNED" &&
      status !== "PASSED" &&
      status !== "DETECTED" &&
      status !== "FAILED")
  ) {
    return undefined;
  }

  const failureCode = hasOwn(value, "failureCode")
    ? safeFailureCode(readOwn(value, "failureCode"))
    : undefined;
  if (status !== "PASSED") {
    return Object.freeze({ candidateId, artifactId, status, failureCode });
  }
  if (readOwn(value, "sendable") !== true) return undefined;
  const sendableArtifact = parseSendable(readOwn(value, "sendableArtifact"));
  if (
    sendableArtifact === undefined ||
    sendableArtifact.artifactId !== artifactId
  ) {
    return undefined;
  }
  return Object.freeze({
    candidateId,
    artifactId,
    status: "PASSED" as const,
    sendableArtifact,
  });
}

function passedScanFromCandidate(
  candidate: ParsedCandidate,
): ArtifactSecretScanPassed {
  if (candidate.status !== "PASSED" || candidate.sendableArtifact === undefined) {
    return fail("ARTIFACT_SECRET_SEND_RETRY_RESCAN_REQUIRED", "candidate");
  }
  return Object.freeze({
    artifactId: candidate.artifactId,
    status: "PASSED" as const,
    sendable: true as const,
    quarantined: false as const,
    findings: Object.freeze([]) as readonly [],
    sendableArtifact: cloneSendable(candidate.sendableArtifact),
  });
}

function passedScanFromSendable(
  sendable: ArtifactSecretSendable,
): ArtifactSecretScanPassed {
  return Object.freeze({
    artifactId: sendable.artifactId,
    status: "PASSED" as const,
    sendable: true as const,
    quarantined: false as const,
    findings: Object.freeze([]) as readonly [],
    sendableArtifact: cloneSendable(sendable),
  });
}

class SendRetryExhausted extends Error {
  constructor() {
    super("Artifact Secret send retry exhausted.");
    this.name = "SendRetryExhausted";
  }
}

function blockedResult(input: {
  artifactId?: ArtifactId;
  candidateId?: string;
  scan?: ArtifactSecretScanOutcome;
  scanAttempts: number;
  sendAttempts: number;
  failureCode: ArtifactSecretSendRetryFailureCode;
}): ArtifactSecretSendRetryResult {
  return Object.freeze({
    status: "BLOCKED" as const,
    sent: false,
    requiredArtifactComplete: false,
    artifactComplete: false,
    completionAllowed: false,
    ...(input.artifactId === undefined ? {} : { artifactId: input.artifactId }),
    ...(input.candidateId === undefined
      ? {}
      : { candidateId: input.candidateId }),
    ...(input.scan === undefined ? {} : { scan: input.scan }),
    response: undefined,
    scanAttempts: input.scanAttempts,
    sendAttempts: input.sendAttempts,
    failureCode: input.failureCode,
  });
}

function sentResult(input: {
  artifactId: ArtifactId;
  candidateId?: string;
  scan: ArtifactSecretScanOutcome;
  response: unknown;
  scanAttempts: number;
  sendAttempts: number;
}): ArtifactSecretSendRetryResult {
  return Object.freeze({
    status: "SENT" as const,
    sent: true,
    requiredArtifactComplete: true,
    artifactComplete: true,
    completionAllowed: true,
    artifactId: input.artifactId,
    ...(input.candidateId === undefined
      ? {}
      : { candidateId: input.candidateId }),
    scan: input.scan,
    response: input.response,
    scanAttempts: input.scanAttempts,
    sendAttempts: input.sendAttempts,
  });
}

function completedResult(
  completion: CompletedArtifact,
  candidateId?: string,
): ArtifactSecretSendRetryResult {
  return sentResult({
    artifactId: completion.artifactId,
    ...(candidateId === undefined ? {} : { candidateId }),
    scan: completion.scan,
    response: completion.response,
    scanAttempts: completion.scanAttempts,
    sendAttempts: completion.sendAttempts,
  });
}

function isScannerInputError(error: unknown): boolean {
  return (
    error instanceof ArtifactSecretScannerError &&
    (error.code === "ARTIFACT_SECRET_SCANNER_INPUT_INVALID" ||
      error.code === "ARTIFACT_SECRET_SCANNER_CONFIGURATION_INVALID")
  );
}

function isSuccessfulSendResult(value: unknown): value is ArtifactSecretSendResult {
  return isPlainRecord(value) && value.sent === true;
}

function responseFromSendResult(value: ArtifactSecretSendResult): unknown {
  return value.response;
}

/**
 * C2 composes C0 scanning, C1 rescanning, and the Local send callback. Every
 * send uses a passed C0 proof and the Scanner's dedicated queue; no fallback
 * path can send an unscanned body.
 */
export class ArtifactSecretSendRetryBoundary {
  readonly #scanner!: ScannerPort;
  readonly #redaction: RedactionPort | undefined;
  readonly #maxScanAttempts!: number;
  readonly #maxSendAttempts!: number;
  readonly #completedArtifacts = new Map<ArtifactId, CompletedArtifact>();
  readonly #artifactOwnership = new Map<string, Promise<void>>();

  constructor(options: ArtifactSecretSendRetryOptions) {
    if (!isPlainRecord(options)) {
      return fail("ARTIFACT_SECRET_SEND_RETRY_CONFIGURATION_INVALID");
    }
    assertKnownFields(options, OPTION_FIELDS);
    if (!hasOwn(options, "scanner")) {
      return fail("ARTIFACT_SECRET_SEND_RETRY_CONFIGURATION_INVALID", "scanner");
    }
    this.#scanner = safeScanner(readOwn(options, "scanner"));
    this.#redaction = safeRedaction(
      hasOwn(options, "redaction") ? readOwn(options, "redaction") : undefined,
    );

    const shared = hasOwn(options, "maxAttempts")
      ? parseAttempts(readOwn(options, "maxAttempts"), "maxAttempts")
      : undefined;
    this.#maxScanAttempts = hasOwn(options, "maxScanAttempts")
      ? parseAttempts(readOwn(options, "maxScanAttempts"), "maxAttempts")
      : shared ?? ARTIFACT_SECRET_SEND_RETRY_DEFAULT_SCAN_ATTEMPTS;
    this.#maxSendAttempts = hasOwn(options, "maxSendAttempts")
      ? parseAttempts(readOwn(options, "maxSendAttempts"), "maxAttempts")
      : shared ?? ARTIFACT_SECRET_SEND_RETRY_DEFAULT_SEND_ATTEMPTS;
  }

  get maxScanAttempts(): number {
    return this.#maxScanAttempts;
  }

  get maxSendAttempts(): number {
    return this.#maxSendAttempts;
  }

  /** Query the only completion state this boundary can grant. */
  isArtifactComplete(value: unknown): boolean {
    const artifactId = parseArtifact(value);
    return artifactId !== undefined && this.#completedArtifacts.has(artifactId);
  }

  canCompleteArtifact(value: unknown): boolean {
    return this.isArtifactComplete(value);
  }

  private completedResultFor(
    artifactId: ArtifactId,
    candidateId?: string,
  ): ArtifactSecretSendRetryResult | undefined {
    const completion = this.#completedArtifacts.get(artifactId);
    return completion === undefined
      ? undefined
      : completedResult(completion, candidateId);
  }

  private rememberCompletion(result: ArtifactSecretSendRetryResult): void {
    if (
      result.status !== "SENT" ||
      result.artifactId === undefined ||
      result.scan === undefined
    ) {
      return;
    }
    this.#completedArtifacts.set(
      result.artifactId,
      Object.freeze({
        artifactId: result.artifactId,
        scan: result.scan,
        response: result.response,
        scanAttempts: result.scanAttempts,
        sendAttempts: result.sendAttempts,
      }),
    );
  }

  private async withArtifactOwnership<Result>(
    key: string,
    operation: () => Promise<Result>,
  ): Promise<Result> {
    const predecessor = this.#artifactOwnership.get(key);
    let release!: () => void;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.#artifactOwnership.set(key, current);

    try {
      if (predecessor !== undefined) await predecessor;
      return await operation();
    } finally {
      release();
      if (this.#artifactOwnership.get(key) === current) {
        this.#artifactOwnership.delete(key);
      }
    }
  }

  async sendArtifact(
    scope: RunnerExecutionScopeInput,
    input: unknown,
    send: ArtifactSecretSendRetrySender,
  ): Promise<ArtifactSecretSendRetryResult> {
    if (typeof send !== "function") {
      return fail("ARTIFACT_SECRET_SEND_RETRY_INPUT_INVALID", "send");
    }

    const artifactId = artifactIdFromInput(input);
    if (artifactId === undefined) {
      return this.sendArtifactOwned(scope, input, send);
    }
    return await this.withArtifactOwnership(
      artifactOwnershipKey(artifactId),
      async () => {
        const completed = this.completedResultFor(artifactId);
        if (completed !== undefined) return completed;
        return await this.sendArtifactOwned(scope, input, send);
      },
    );
  }

  private async sendArtifactOwned(
    scope: RunnerExecutionScopeInput,
    input: unknown,
    send: ArtifactSecretSendRetrySender,
  ): Promise<ArtifactSecretSendRetryResult> {
    let lastScan: ArtifactSecretScanOutcome | undefined;
    let scanAttempts = 0;
    for (let attempt = 1; attempt <= this.#maxScanAttempts; attempt += 1) {
      scanAttempts = attempt;
      let lastSendable: ArtifactSecretSendable | undefined;
      let sendAttempts = 0;
      let rawScan: unknown;
      try {
        if (this.#scanner.scanAndSend !== undefined) {
          rawScan = await this.#scanner.scanAndSend(
            scope,
            input,
            async (sendable) => {
              lastSendable = cloneSendable(sendable);
              for (
                let sendAttempt = 1;
                sendAttempt <= this.#maxSendAttempts;
                sendAttempt += 1
              ) {
                sendAttempts = sendAttempt;
                try {
                  return await send(cloneSendable(sendable));
                } catch {
                  if (sendAttempt === this.#maxSendAttempts) {
                    throw new SendRetryExhausted();
                  }
                }
              }
              throw new SendRetryExhausted();
            },
          );
        } else {
          rawScan = await this.#scanner.scanBeforeSend(scope, input);
        }
      } catch (error: unknown) {
        if (isScannerInputError(error)) throw error;
        if (lastSendable !== undefined) {
          return blockedResult({
            artifactId: lastSendable.artifactId,
            scan: passedScanFromSendable(lastSendable),
            scanAttempts,
            sendAttempts,
            failureCode: "SEND_FAILED",
          });
        }
        if (attempt < this.#maxScanAttempts) continue;
        return blockedResult({
          scanAttempts,
          sendAttempts,
          failureCode: "SCANNER_FAILED",
        });
      }

      const parsed = parseScannerResult(rawScan);
      if (parsed === undefined) {
        if (attempt < this.#maxScanAttempts) continue;
        return blockedResult({
          scanAttempts,
          sendAttempts,
          failureCode: "SCANNER_FAILED",
        });
      }
      lastScan = parsed.outcome;

      if (parsed.passed === undefined) {
        if (parsed.outcome.status === "DETECTED") {
          return blockedResult({
            artifactId: parsed.outcome.artifactId,
            scan: parsed.outcome,
            scanAttempts,
            sendAttempts,
            failureCode: parsed.outcome.failureCode ?? "SCANNER_FAILED",
          });
        }
        if (attempt < this.#maxScanAttempts) continue;
        return blockedResult({
          artifactId: parsed.outcome.artifactId,
          scan: parsed.outcome,
          scanAttempts,
          sendAttempts,
          failureCode:
            parsed.outcome.status === "FAILED"
              ? parsed.outcome.failureCode ?? "SCANNER_FAILED"
              : "SCANNER_FAILED",
        });
      }

      if (this.#scanner.scanAndSend !== undefined) {
        if (!isSuccessfulSendResult(rawScan)) {
          return blockedResult({
            artifactId: parsed.outcome.artifactId,
            scan: parsed.outcome,
            scanAttempts,
            sendAttempts,
            failureCode: "SEND_FAILED",
          });
        }
        const result = sentResult({
          artifactId: parsed.outcome.artifactId,
          scan: parsed.outcome,
          response: responseFromSendResult(rawScan),
          scanAttempts,
          sendAttempts,
        });
        this.rememberCompletion(result);
        return result;
      }

      return await this.sendPassedScan(
        scope,
        parsed.passed,
        send,
        scanAttempts,
      );
    }

    return blockedResult({
      scan: lastScan,
      scanAttempts,
      sendAttempts: 0,
      failureCode: "SCANNER_FAILED",
    });
  }

  send(
    scope: RunnerExecutionScopeInput,
    input: unknown,
    send: ArtifactSecretSendRetrySender,
  ): Promise<ArtifactSecretSendRetryResult> {
    return this.sendArtifact(scope, input, send);
  }

  scanAndSend(
    scope: RunnerExecutionScopeInput,
    input: unknown,
    send: ArtifactSecretSendRetrySender,
  ): Promise<ArtifactSecretSendRetryResult> {
    return this.sendArtifact(scope, input, send);
  }

  /** Send a candidate only after C1 has already returned a passed proof. */
  async sendCandidate(
    scope: RunnerExecutionScopeInput,
    candidateInput: unknown,
    send: ArtifactSecretSendRetrySender,
  ): Promise<ArtifactSecretSendRetryResult> {
    if (typeof send !== "function") {
      return fail("ARTIFACT_SECRET_SEND_RETRY_INPUT_INVALID", "send");
    }
    const candidate = parseCandidate(candidateInput);
    if (candidate === undefined) {
      return fail("ARTIFACT_SECRET_SEND_RETRY_RESCAN_REQUIRED", "candidate");
    }
    return await this.withArtifactOwnership(
      artifactOwnershipKey(candidate.artifactId),
      async () => {
        const completed = this.completedResultFor(
          candidate.artifactId,
          candidate.candidateId,
        );
        if (completed !== undefined) return completed;
        return await this.sendParsedCandidate(scope, candidate, send);
      },
    );
  }

  private async sendParsedCandidate(
    scope: RunnerExecutionScopeInput,
    candidate: ParsedCandidate,
    send: ArtifactSecretSendRetrySender,
  ): Promise<ArtifactSecretSendRetryResult> {
    if (candidate.status !== "PASSED") {
      return blockedResult({
        artifactId: candidate.artifactId,
        candidateId: candidate.candidateId,
        scanAttempts: 0,
        sendAttempts: 0,
        failureCode: candidate.failureCode ?? "REDACTION_REQUIRED",
      });
    }
    return await this.sendPassedScan(
      scope,
      passedScanFromCandidate(candidate),
      send,
      0,
      candidate.candidateId,
    );
  }

  /** C1 rescan is awaited before the passed proof reaches the send queue. */
  async rescanAndSend(
    scope: RunnerExecutionScopeInput,
    candidateInput: unknown,
    send: ArtifactSecretSendRetrySender,
  ): Promise<ArtifactSecretSendRetryResult> {
    if (typeof send !== "function") {
      return fail("ARTIFACT_SECRET_SEND_RETRY_INPUT_INVALID", "send");
    }
    const artifactId = artifactIdFromInput(candidateInput);
    const candidateId = candidateIdFromInput(candidateInput);
    const ownershipKey =
      artifactId === undefined
        ? candidateId === undefined
          ? undefined
          : candidateOwnershipKey(candidateId)
        : artifactOwnershipKey(artifactId);
    if (ownershipKey !== undefined) {
      return await this.withArtifactOwnership(ownershipKey, async () => {
        if (artifactId !== undefined) {
          const completed = this.completedResultFor(artifactId, candidateId);
          if (completed !== undefined) return completed;
        }
        return await this.rescanAndSendOwned(
          scope,
          candidateInput,
          send,
          artifactId,
        );
      });
    }
    return await this.rescanAndSendOwned(
      scope,
      candidateInput,
      send,
      artifactId,
    );
  }

  private async rescanAndSendOwned(
    scope: RunnerExecutionScopeInput,
    candidateInput: unknown,
    send: ArtifactSecretSendRetrySender,
    artifactIdHint: ArtifactId | undefined,
  ): Promise<ArtifactSecretSendRetryResult> {
    const candidateId = candidateIdFromInput(candidateInput);
    if (this.#redaction === undefined) {
      return blockedResult({
        ...(candidateId === undefined ? {} : { candidateId }),
        scanAttempts: 0,
        sendAttempts: 0,
        failureCode: "REDACTION_REQUIRED",
      });
    }

    let scanAttempts = 0;
    for (let attempt = 1; attempt <= this.#maxScanAttempts; attempt += 1) {
      scanAttempts = attempt;
      let rawCandidate: unknown;
      try {
        rawCandidate = await this.#redaction.rescan(scope, candidateInput);
      } catch {
        if (attempt < this.#maxScanAttempts) continue;
        return blockedResult({
          ...(candidateId === undefined ? {} : { candidateId }),
          scanAttempts,
          sendAttempts: 0,
          failureCode: "REDACTION_REQUIRED",
        });
      }
      const candidate = parseCandidate(rawCandidate);
      if (candidate === undefined) {
        if (attempt < this.#maxScanAttempts) continue;
        return blockedResult({
          ...(candidateId === undefined ? {} : { candidateId }),
          scanAttempts,
          sendAttempts: 0,
          failureCode: "REDACTION_REQUIRED",
        });
      }
      if (
        artifactIdHint !== undefined &&
        candidate.artifactId !== artifactIdHint
      ) {
        return blockedResult({
          artifactId: candidate.artifactId,
          candidateId: candidate.candidateId,
          scanAttempts,
          sendAttempts: 0,
          failureCode: "REDACTION_REQUIRED",
        });
      }
      const completed = this.completedResultFor(
        candidate.artifactId,
        candidate.candidateId,
      );
      if (completed !== undefined) return completed;
      if (candidate.status === "DETECTED") {
        return blockedResult({
          artifactId: candidate.artifactId,
          candidateId: candidate.candidateId,
          scanAttempts,
          sendAttempts: 0,
          failureCode: "REDACTION_REQUIRED",
        });
      }
      if (candidate.status !== "PASSED") {
        if (attempt < this.#maxScanAttempts) continue;
        return blockedResult({
          artifactId: candidate.artifactId,
          candidateId: candidate.candidateId,
          scanAttempts,
          sendAttempts: 0,
          failureCode: candidate.failureCode ?? "REDACTION_REQUIRED",
        });
      }
      const sendPassed = async (): Promise<ArtifactSecretSendRetryResult> =>
        await this.sendPassedScan(
          scope,
          passedScanFromCandidate(candidate),
          send,
          scanAttempts,
          candidate.candidateId,
        );
      if (artifactIdHint !== undefined) return await sendPassed();
      return await this.withArtifactOwnership(
        artifactOwnershipKey(candidate.artifactId),
        async () => {
          const artifactCompletion = this.completedResultFor(
            candidate.artifactId,
            candidate.candidateId,
          );
          if (artifactCompletion !== undefined) return artifactCompletion;
          return await sendPassed();
        },
      );
    }

    return blockedResult({
      ...(candidateId === undefined ? {} : { candidateId }),
      scanAttempts,
      sendAttempts: 0,
      failureCode: "REDACTION_REQUIRED",
    });
  }

  rescanCandidateAndSend(
    scope: RunnerExecutionScopeInput,
    candidateInput: unknown,
    send: ArtifactSecretSendRetrySender,
  ): Promise<ArtifactSecretSendRetryResult> {
    return this.rescanAndSend(scope, candidateInput, send);
  }

  sendAfterRedaction(
    scope: RunnerExecutionScopeInput,
    candidateInput: unknown,
    send: ArtifactSecretSendRetrySender,
  ): Promise<ArtifactSecretSendRetryResult> {
    return this.rescanAndSend(scope, candidateInput, send);
  }

  private async sendPassedScan(
    scope: RunnerExecutionScopeInput,
    scan: ArtifactSecretScanPassed,
    send: ArtifactSecretSendRetrySender,
    scanAttempts: number,
    candidateId?: string,
  ): Promise<ArtifactSecretSendRetryResult> {
    let sendAttempts = 0;
    for (let attempt = 1; attempt <= this.#maxSendAttempts; attempt += 1) {
      sendAttempts = attempt;
      let result: unknown;
      try {
        result = await this.#scanner.sendScanned(scope, scan, send);
      } catch (error: unknown) {
        if (isScannerInputError(error)) throw error;
        if (attempt < this.#maxSendAttempts) continue;
        return blockedResult({
          artifactId: scan.artifactId,
          ...(candidateId === undefined ? {} : { candidateId }),
          scan,
          scanAttempts,
          sendAttempts,
          failureCode: "SEND_FAILED",
        });
      }

      if (!isSuccessfulSendResult(result)) {
        if (attempt < this.#maxSendAttempts) continue;
        return blockedResult({
          artifactId: scan.artifactId,
          ...(candidateId === undefined ? {} : { candidateId }),
          scan,
          scanAttempts,
          sendAttempts,
          failureCode: "SEND_FAILED",
        });
      }
      const sent = sentResult({
        artifactId: scan.artifactId,
        ...(candidateId === undefined ? {} : { candidateId }),
        scan,
        response: responseFromSendResult(result),
        scanAttempts,
        sendAttempts,
      });
      this.rememberCompletion(sent);
      return sent;
    }

    return blockedResult({
      artifactId: scan.artifactId,
      ...(candidateId === undefined ? {} : { candidateId }),
      scan,
      scanAttempts,
      sendAttempts,
      failureCode: "SEND_FAILED",
    });
  }
}

export function createArtifactSecretSendRetry(
  options: ArtifactSecretSendRetryOptions,
): ArtifactSecretSendRetryBoundary {
  return new ArtifactSecretSendRetryBoundary(options);
}

export const createArtifactSecretSendRetryBoundary =
  createArtifactSecretSendRetry;
export const createLocalArtifactSecretSendRetry =
  createArtifactSecretSendRetry;
export { ArtifactSecretSendRetryBoundary as ArtifactSecretSendRetry };
