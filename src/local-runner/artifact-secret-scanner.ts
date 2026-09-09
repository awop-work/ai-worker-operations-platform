import { randomUUID } from "node:crypto";

import type { RunnerExecutionScopeInput } from "./execution-slots-queue.js";
import { parseArtifactId, type ArtifactId } from "@/src/awop-protocol/contracts";

export const ARTIFACT_SECRET_SCANNER_ERROR_CODES = [
  "ARTIFACT_SECRET_SCANNER_INPUT_INVALID",
  "ARTIFACT_SECRET_SCANNER_CONFIGURATION_INVALID",
  "ARTIFACT_SECRET_SCANNER_QUEUE_FAILED",
  "ARTIFACT_SECRET_SCANNER_SEND_FAILED",
] as const;

export type ArtifactSecretScannerErrorCode =
  (typeof ARTIFACT_SECRET_SCANNER_ERROR_CODES)[number];

export type ArtifactSecretScannerField =
  | "queue"
  | "quarantineStore"
  | "detector"
  | "artifactId"
  | "body"
  | "content"
  | "metadata"
  | "send";

const ERROR_MESSAGES: Readonly<
  Record<ArtifactSecretScannerErrorCode, string>
> = {
  ARTIFACT_SECRET_SCANNER_INPUT_INVALID:
    "Artifact Secret Scanner input is invalid.",
  ARTIFACT_SECRET_SCANNER_CONFIGURATION_INVALID:
    "Artifact Secret Scanner is not configured.",
  ARTIFACT_SECRET_SCANNER_QUEUE_FAILED:
    "Artifact Secret Scanner Queue failed.",
  ARTIFACT_SECRET_SCANNER_SEND_FAILED:
    "Artifact Secret Scanner send failed.",
};

/** Errors expose stable codes and field names only; scanned bytes never escape. */
export class ArtifactSecretScannerError extends Error {
  constructor(
    readonly code: ArtifactSecretScannerErrorCode,
    readonly field?: ArtifactSecretScannerField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ArtifactSecretScannerError";
  }
}

export const ARTIFACT_SECRET_FORMATS = [
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "AZURE_CONNECTION_SECRET",
  "BEARER_TOKEN",
  "CREDENTIAL_URL",
  "GENERIC_CREDENTIAL_ASSIGNMENT",
  "GITHUB_TOKEN",
  "GITLAB_TOKEN",
  "GOOGLE_API_KEY",
  "NPM_TOKEN",
  "OPENAI_API_KEY",
  "PEM_PRIVATE_KEY",
  "SLACK_TOKEN",
  "STRIPE_SECRET_KEY",
] as const;

export type ArtifactSecretFormat = (typeof ARTIFACT_SECRET_FORMATS)[number];

export type ArtifactSecretFindingLocation = "body" | "metadata";

export type ArtifactSecretFinding = Readonly<{
  format: ArtifactSecretFormat;
  location: ArtifactSecretFindingLocation;
}>;

export type ArtifactSecretScanFailureCode =
  | "QUEUE_FAILED"
  | "DETECTOR_FAILED"
  | "QUARANTINE_FAILED";

export type ArtifactSecretScanStatus =
  | "UNSCANNED"
  | "PASSED"
  | "DETECTED"
  | "FAILED"
  | "QUARANTINED";

/** Only the selected Artifact body and selected metadata cross this boundary. */
export type ArtifactSecretScanInput = Readonly<{
  artifactId: unknown;
  /** Provide exactly one of body or content. */
  body?: unknown;
  content?: unknown;
  metadata?: unknown;
}>;

export type ArtifactSecretDetectorInput = Readonly<{
  body: Uint8Array;
  metadata: string | undefined;
}>;

export type ArtifactSecretDetector = (
  input: ArtifactSecretDetectorInput,
) =>
  | readonly ArtifactSecretFinding[]
  | PromiseLike<readonly ArtifactSecretFinding[]>;

export type ArtifactSecretQuarantineRecord = Readonly<{
  quarantineId: string;
  artifactId: ArtifactId;
  status: "DETECTED" | "FAILED";
  reason: "SECRET_DETECTED" | "SCAN_FAILED";
  body: Uint8Array;
  metadata: string | undefined;
  findings: readonly ArtifactSecretFinding[];
  failureCode: ArtifactSecretScanFailureCode | undefined;
}>;

export interface ArtifactSecretQuarantineStore {
  isolate(record: ArtifactSecretQuarantineRecord): unknown | PromiseLike<unknown>;
}

/** The narrow shape of the already-existing AWOP-05-05 Scanner Queue. */
export interface ArtifactSecretScannerQueue {
  enqueueSecretScan<Result>(
    input: RunnerExecutionScopeInput,
    operation: () => Result | PromiseLike<Result>,
  ): Promise<Result>;
}

export type ArtifactSecretSendable = Readonly<{
  artifactId: ArtifactId;
  body: Uint8Array;
  metadata: string | undefined;
  scanStatus: "PASSED";
}>;

export type ArtifactSecretScanPassed = Readonly<{
  artifactId: ArtifactId;
  status: "PASSED";
  sendable: true;
  quarantined: false;
  findings: readonly [];
  sendableArtifact: ArtifactSecretSendable;
}>;

/** A passed scan or its sendable proof, both produced inside this boundary. */
export type ArtifactSecretPassedScanInput =
  | ArtifactSecretScanPassed
  | ArtifactSecretSendable;

type IssuedSendableProof = Readonly<{
  scanner: object;
  artifactId: ArtifactId;
  body: Uint8Array;
  metadata: string | undefined;
}>;

export type ArtifactSecretScanBlocked = Readonly<{
  artifactId: ArtifactId;
  status: "DETECTED" | "FAILED";
  sendable: false;
  quarantined: boolean;
  quarantineId?: string;
  findings: readonly ArtifactSecretFinding[];
  failureCode?: ArtifactSecretScanFailureCode;
}>;

export type ArtifactSecretScanOutcome =
  | ArtifactSecretScanPassed
  | ArtifactSecretScanBlocked;

export type ArtifactSecretSendResult = Readonly<{
  sent: boolean;
  scan: ArtifactSecretScanOutcome;
  response: unknown;
}>;

export type ArtifactSecretScannerOptions = Readonly<{
  queue: ArtifactSecretScannerQueue;
  quarantineStore?: ArtifactSecretQuarantineStore;
  detector?: ArtifactSecretDetector;
}>;

type PreparedArtifact = Readonly<{
  artifactId: ArtifactId;
  body: Uint8Array;
  metadata: string | undefined;
}>;

type SecretPattern = Readonly<{
  format: ArtifactSecretFormat;
  pattern: RegExp;
}>;

const INPUT_FIELDS = new Set(["artifactId", "body", "content", "metadata"]);

const SECRET_PATTERNS: readonly SecretPattern[] = [
  {
    format: "PEM_PRIVATE_KEY",
    pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/u,
  },
  {
    format: "AWS_ACCESS_KEY_ID",
    pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/u,
  },
  {
    format: "AWS_SECRET_ACCESS_KEY",
    pattern:
      /\b(?:aws[_-]?)?(?:secret[_-]?)?(?:access[_-]?)?key\b\s*[:=]\s*["'`]?[A-Za-z0-9/+=]{40}\b/iu,
  },
  {
    format: "GITHUB_TOKEN",
    pattern: /\b(?:gh[pousr]_[A-Za-z0-9_]{20,255}|github_pat_[A-Za-z0-9_]{20,255})\b/u,
  },
  {
    format: "GITLAB_TOKEN",
    pattern: /\bglpat-[A-Za-z0-9_-]{20,255}\b/u,
  },
  {
    format: "GOOGLE_API_KEY",
    pattern: /\bAIza[0-9A-Za-z_-]{35}\b/u,
  },
  {
    format: "SLACK_TOKEN",
    pattern: /\bxox[baprs]-[0-9A-Za-z-]{10,255}\b/u,
  },
  {
    format: "STRIPE_SECRET_KEY",
    pattern: /\b(?:sk|rk)_(?:live|test)_[0-9A-Za-z]{16,255}\b/u,
  },
  {
    format: "NPM_TOKEN",
    pattern: /\bnpm_[A-Za-z0-9]{30,255}\b/u,
  },
  {
    format: "OPENAI_API_KEY",
    pattern: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,255}\b/u,
  },
  {
    format: "BEARER_TOKEN",
    pattern: /\bBearer\s+[A-Za-z0-9._~+/=-]{20,255}\b/iu,
  },
  {
    format: "CREDENTIAL_URL",
    pattern: /\b[a-z][a-z0-9+.-]*:\/\/[^\s/@:]+:[^\s/@]+@/iu,
  },
  {
    format: "AZURE_CONNECTION_SECRET",
    pattern:
      /\b(?:AccountKey|SharedAccessSignature|AccountName)\s*=\s*[^;\s]{8,}/iu,
  },
  {
    format: "GENERIC_CREDENTIAL_ASSIGNMENT",
    pattern:
      /\b(?:api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret|password|passwd|passphrase|secret|token)\b\s*[:=]\s*["'` ]?[A-Za-z0-9+/=_-]{16,}/iu,
  },
];

const FORMAT_SET = new Set<string>(ARTIFACT_SECRET_FORMATS);
const SENDABLE_PROOF = Symbol("ArtifactSecretSendableProof");
const ISSUED_SENDABLE_PROOFS = new WeakMap<object, IssuedSendableProof>();

function fail(
  code: ArtifactSecretScannerErrorCode,
  field?: ArtifactSecretScannerField,
): never {
  throw new ArtifactSecretScannerError(code, field);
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

function isObjectValue(value: unknown): value is object {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOwn(value: Record<string, unknown>, field: string): boolean {
  try {
    return Object.prototype.hasOwnProperty.call(value, field);
  } catch {
    return false;
  }
}

function readOwn(value: Record<string, unknown>, field: string): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(value, field);
  } catch {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", field as ArtifactSecretScannerField);
  }
  if (descriptor === undefined || !("value" in descriptor)) {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", field as ArtifactSecretScannerField);
  }
  return descriptor.value;
}

function assertKnownFields(value: Record<string, unknown>): void {
  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID");
  }
  for (const field of fields) {
    if (typeof field !== "string" || !INPUT_FIELDS.has(field)) {
      return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID");
    }
    readOwn(value, field);
  }
}

function parseBody(value: unknown, field: "body" | "content"): Uint8Array {
  if (typeof value === "string") {
    return new TextEncoder().encode(value);
  }
  if (value instanceof Uint8Array) {
    return new Uint8Array(value);
  }
  return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", field);
}

function normalizeMetadataValue(
  value: unknown,
  active: Set<object>,
  depth: number,
): unknown {
  if (depth > 16) {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "metadata");
  }
  if (value === null) return null;
  if (typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "metadata");
    }
    return value;
  }
  if (typeof value !== "object") {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "metadata");
  }

  if (active.has(value)) {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "metadata");
  }
  active.add(value);
  try {
    if (Array.isArray(value)) {
      const lengthDescriptor = Object.getOwnPropertyDescriptor(value, "length");
      if (lengthDescriptor === undefined || !("value" in lengthDescriptor)) {
        return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "metadata");
      }
      const length = lengthDescriptor.value;
      if (
        typeof length !== "number" ||
        !Number.isSafeInteger(length) ||
        length < 0
      ) {
        return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "metadata");
      }
      const output: unknown[] = [];
      for (let index = 0; index < length; index += 1) {
        const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
        if (descriptor === undefined || !("value" in descriptor)) {
          return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "metadata");
        }
        output.push(normalizeMetadataValue(descriptor.value, active, depth + 1));
      }
      for (const key of Reflect.ownKeys(value)) {
        const numericKey = typeof key === "string" ? Number(key) : Number.NaN;
        if (
          typeof key !== "string" ||
          (key !== "length" &&
            (!/^(?:0|[1-9][0-9]*)$/u.test(key) ||
              !Number.isSafeInteger(numericKey) ||
              numericKey >= length))
        ) {
          return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "metadata");
        }
      }
      return output;
    }

    if (!isPlainRecord(value)) {
      return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "metadata");
    }
    const output: Record<string, unknown> = {};
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== "string") {
        return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "metadata");
      }
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (descriptor === undefined || !("value" in descriptor)) {
        return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "metadata");
      }
      Object.defineProperty(output, key, {
        configurable: true,
        enumerable: true,
        value: normalizeMetadataValue(descriptor.value, active, depth + 1),
        writable: true,
      });
    }
    return output;
  } finally {
    active.delete(value);
  }
}

function serializeMetadata(value: unknown): string {
  if (typeof value === "string") return value;
  let serialized: string | undefined;
  try {
    serialized = JSON.stringify(normalizeMetadataValue(value, new Set(), 0));
  } catch (error: unknown) {
    if (error instanceof ArtifactSecretScannerError) throw error;
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "metadata");
  }
  if (serialized === undefined) {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "metadata");
  }
  return serialized;
}

function prepareArtifact(value: unknown): PreparedArtifact {
  if (!isPlainRecord(value)) {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID");
  }
  assertKnownFields(value);

  if (!hasOwn(value, "artifactId")) {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "artifactId");
  }
  let artifactId: ArtifactId;
  try {
    artifactId = parseArtifactId(readOwn(value, "artifactId"));
  } catch {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "artifactId");
  }

  const hasBody = hasOwn(value, "body");
  const hasContent = hasOwn(value, "content");
  if (hasBody === hasContent) {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "body");
  }
  const bodyField = hasBody ? "body" : "content";
  const rawBody = readOwn(value, bodyField);
  if (rawBody === undefined) {
    return fail(
      "ARTIFACT_SECRET_SCANNER_INPUT_INVALID",
      bodyField,
    );
  }
  const body = parseBody(rawBody, bodyField);

  const metadata = hasOwn(value, "metadata")
    ? serializeMetadata(readOwn(value, "metadata"))
    : undefined;

  return Object.freeze({ artifactId, body, metadata });
}

function cloneFindings(
  findings: readonly ArtifactSecretFinding[],
): readonly ArtifactSecretFinding[] {
  return Object.freeze(
    findings.map((finding) => Object.freeze({ ...finding })),
  );
}

function cloneQuarantineRecord(
  record: ArtifactSecretQuarantineRecord,
): ArtifactSecretQuarantineRecord {
  return Object.freeze({
    ...record,
    body: new Uint8Array(record.body),
    findings: cloneFindings(record.findings),
  });
}

function isFindingLocation(value: unknown): value is ArtifactSecretFindingLocation {
  return value === "body" || value === "metadata";
}

function normalizeFindings(value: unknown): readonly ArtifactSecretFinding[] {
  if (!Array.isArray(value)) {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "detector");
  }
  const findings: ArtifactSecretFinding[] = [];
  const seen = new Set<string>();
  for (const candidate of value) {
    if (!isPlainRecord(candidate)) {
      return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "detector");
    }
    const fields = Reflect.ownKeys(candidate);
    if (
      fields.some(
        (field) => field !== "format" && field !== "location",
      )
    ) {
      return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "detector");
    }
    const format = readOwn(candidate, "format");
    const location = readOwn(candidate, "location");
    if (
      typeof format !== "string" ||
      !FORMAT_SET.has(format) ||
      !isFindingLocation(location)
    ) {
      return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "detector");
    }
    const key = `${format}:${location}`;
    if (seen.has(key)) continue;
    seen.add(key);
    findings.push(
      Object.freeze({
        // The set membership above establishes the finite format contract.
        format: format as ArtifactSecretFormat,
        location,
      }),
    );
  }
  return cloneFindings(findings);
}

function scanText(
  text: string,
  location: ArtifactSecretFindingLocation,
): ArtifactSecretFinding[] {
  const findings: ArtifactSecretFinding[] = [];
  for (const secretPattern of SECRET_PATTERNS) {
    if (secretPattern.pattern.test(text)) {
      findings.push(
        Object.freeze({
          format: secretPattern.format,
          location,
        }),
      );
    }
  }
  return findings;
}

/** Detects formats only in the selected body and metadata; it never walks a Repository. */
export function detectKnownArtifactSecrets(
  input: ArtifactSecretDetectorInput,
): readonly ArtifactSecretFinding[] {
  const bodyText = new TextDecoder().decode(input.body);
  const findings = scanText(bodyText, "body");
  if (input.metadata !== undefined) {
    findings.push(...scanText(input.metadata, "metadata"));
  }
  return normalizeFindings(findings);
}

export class InMemoryArtifactSecretQuarantineStore
  implements ArtifactSecretQuarantineStore
{
  readonly #records = new Map<string, ArtifactSecretQuarantineRecord>();

  isolate(record: ArtifactSecretQuarantineRecord): void {
    this.#records.set(record.quarantineId, cloneQuarantineRecord(record));
  }

  get size(): number {
    return this.#records.size;
  }

  get records(): readonly ArtifactSecretQuarantineRecord[] {
    return Object.freeze(
      [...this.#records.values()].map((record) => cloneQuarantineRecord(record)),
    );
  }

  get(quarantineId: string): ArtifactSecretQuarantineRecord | undefined {
    const record = this.#records.get(quarantineId);
    return record === undefined ? undefined : cloneQuarantineRecord(record);
  }
}

function isOutcome(value: unknown, artifactId: ArtifactId): value is ArtifactSecretScanOutcome {
  if (!isPlainRecord(value) || value.artifactId !== artifactId) return false;
  if (value.status === "PASSED") {
    return value.sendable === true && value.sendableArtifact !== undefined;
  }
  return (
    (value.status === "DETECTED" || value.status === "FAILED") &&
    value.sendable === false
  );
}

function cloneSendable(
  sendable: ArtifactSecretSendable,
): ArtifactSecretSendable {
  return Object.freeze({
    ...sendable,
    body: new Uint8Array(sendable.body),
  });
}

function equalBytes(left: Uint8Array, right: Uint8Array): boolean {
  if (left.byteLength !== right.byteLength) return false;
  for (let index = 0; index < left.byteLength; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
}

function issueSendable(
  scanner: object,
  value: Omit<ArtifactSecretSendable, "scanStatus">,
): ArtifactSecretSendable {
  const token = Object.freeze({});
  ISSUED_SENDABLE_PROOFS.set(token, {
    scanner,
    artifactId: value.artifactId,
    body: new Uint8Array(value.body),
    metadata: value.metadata,
  });
  const issued = {
    artifactId: value.artifactId,
    body: new Uint8Array(value.body),
    metadata: value.metadata,
    scanStatus: "PASSED" as const,
  };
  Object.defineProperty(issued, SENDABLE_PROOF, {
    configurable: false,
    enumerable: true,
    value: token,
    writable: false,
  });
  return Object.freeze(issued);
}

function parseSendable(
  value: unknown,
  scanner: object,
): ArtifactSecretSendable {
  if (!isPlainRecord(value)) {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "send");
  }
  if (
    !hasOwn(value, "artifactId") ||
    !hasOwn(value, "body") ||
    !hasOwn(value, "scanStatus")
  ) {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "send");
  }

  let artifactId: ArtifactId;
  try {
    artifactId = parseArtifactId(readOwn(value, "artifactId"));
  } catch {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "artifactId");
  }

  const body = readOwn(value, "body");
  if (!(body instanceof Uint8Array)) {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "body");
  }
  const metadata = hasOwn(value, "metadata")
    ? readOwn(value, "metadata")
    : undefined;
  if (metadata !== undefined && typeof metadata !== "string") {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "metadata");
  }
  if (readOwn(value, "scanStatus") !== "PASSED") {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "send");
  }

  let token: unknown;
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, SENDABLE_PROOF);
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "send");
    }
    token = descriptor.value;
  } catch {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "send");
  }
  if (typeof token !== "object" || token === null) {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "send");
  }
  const proof = ISSUED_SENDABLE_PROOFS.get(token);
  if (
    proof === undefined ||
    proof.scanner !== scanner ||
    proof.artifactId !== artifactId ||
    proof.metadata !== metadata ||
    !equalBytes(proof.body, body)
  ) {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "send");
  }

  const parsed = {
    artifactId,
    body: new Uint8Array(body),
    metadata,
    scanStatus: "PASSED" as const,
  };
  Object.defineProperty(parsed, SENDABLE_PROOF, {
    configurable: false,
    enumerable: true,
    value: token,
    writable: false,
  });
  return Object.freeze(parsed);
}

function parsePassedScan(
  value: ArtifactSecretPassedScanInput,
  scanner: object,
): ArtifactSecretScanPassed {
  if (!isPlainRecord(value)) {
    return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "send");
  }

  if (hasOwn(value, "sendableArtifact")) {
    if (
      readOwn(value, "status") !== "PASSED" ||
      readOwn(value, "sendable") !== true ||
      readOwn(value, "quarantined") !== false
    ) {
      return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "send");
    }
    const findings = readOwn(value, "findings");
    if (!Array.isArray(findings) || findings.length !== 0) {
      return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "send");
    }
    const sendable = parseSendable(
      readOwn(value, "sendableArtifact"),
      scanner,
    );
    let artifactId: ArtifactId;
    try {
      artifactId = parseArtifactId(readOwn(value, "artifactId"));
    } catch {
      return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "artifactId");
    }
    if (artifactId !== sendable.artifactId) {
      return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "artifactId");
    }
    return Object.freeze({
      artifactId,
      status: "PASSED" as const,
      sendable: true as const,
      quarantined: false as const,
      findings: Object.freeze([]) as readonly [],
      sendableArtifact: cloneSendable(sendable),
    });
  }

  const sendable = parseSendable(value, scanner);
  return Object.freeze({
    artifactId: sendable.artifactId,
    status: "PASSED" as const,
    sendable: true as const,
    quarantined: false as const,
    findings: Object.freeze([]) as readonly [],
    sendableArtifact: cloneSendable(sendable),
  });
}

/**
 * Local Runner boundary for the final Secret check before an Artifact send.
 * All scan work is submitted to the existing AWOP-05-05 dedicated queue.
 */
export class ArtifactSecretScannerBoundary {
  readonly #enqueueSecretScan!: ArtifactSecretScannerQueue["enqueueSecretScan"];
  readonly #quarantineStore!: ArtifactSecretQuarantineStore;
  readonly #memoryQuarantineStore: InMemoryArtifactSecretQuarantineStore | undefined;
  readonly #detector!: ArtifactSecretDetector;

  constructor(options: ArtifactSecretScannerOptions) {
    if (!isPlainRecord(options)) {
      return fail("ARTIFACT_SECRET_SCANNER_CONFIGURATION_INVALID");
    }

    const queue = readOwn(options, "queue");
    if (!isObjectValue(queue)) {
      return fail("ARTIFACT_SECRET_SCANNER_CONFIGURATION_INVALID", "queue");
    }
    let enqueueSecretScan: unknown;
    try {
      enqueueSecretScan = Reflect.get(queue, "enqueueSecretScan");
    } catch {
      return fail("ARTIFACT_SECRET_SCANNER_CONFIGURATION_INVALID", "queue");
    }
    if (typeof enqueueSecretScan !== "function") {
      return fail("ARTIFACT_SECRET_SCANNER_CONFIGURATION_INVALID", "queue");
    }
    this.#enqueueSecretScan = enqueueSecretScan.bind(queue) as ArtifactSecretScannerQueue["enqueueSecretScan"];

    const quarantineValue = hasOwn(options, "quarantineStore")
      ? readOwn(options, "quarantineStore")
      : undefined;
    if (quarantineValue === undefined) {
      const memoryStore = new InMemoryArtifactSecretQuarantineStore();
      this.#memoryQuarantineStore = memoryStore;
      this.#quarantineStore = memoryStore;
    } else {
      if (!isObjectValue(quarantineValue)) {
        return fail(
          "ARTIFACT_SECRET_SCANNER_CONFIGURATION_INVALID",
          "quarantineStore",
        );
      }
      let isolate: unknown;
      try {
        isolate = Reflect.get(quarantineValue, "isolate");
      } catch {
        return fail(
          "ARTIFACT_SECRET_SCANNER_CONFIGURATION_INVALID",
          "quarantineStore",
        );
      }
      if (typeof isolate !== "function") {
        return fail(
          "ARTIFACT_SECRET_SCANNER_CONFIGURATION_INVALID",
          "quarantineStore",
        );
      }
      this.#quarantineStore = {
        isolate: (record) => Reflect.apply(isolate, quarantineValue, [record]),
      };
      this.#memoryQuarantineStore = undefined;
    }

    const detectorValue = hasOwn(options, "detector")
      ? readOwn(options, "detector")
      : undefined;
    if (detectorValue !== undefined && typeof detectorValue !== "function") {
      return fail("ARTIFACT_SECRET_SCANNER_CONFIGURATION_INVALID", "detector");
    }
    this.#detector =
      detectorValue === undefined
        ? detectKnownArtifactSecrets
        : (detectorValue as ArtifactSecretDetector);
  }

  /** Local-only visibility for the default quarantine store. */
  get quarantinedArtifacts(): readonly ArtifactSecretQuarantineRecord[] {
    return this.#memoryQuarantineStore?.records ?? Object.freeze([]);
  }

  async scan(
    scope: RunnerExecutionScopeInput,
    input: ArtifactSecretScanInput,
  ): Promise<ArtifactSecretScanOutcome> {
    const artifact = prepareArtifact(input);
    try {
      const queued = await this.#enqueueSecretScan(
        scope,
        () => this.scanInsideQueue(artifact),
      );
      if (isOutcome(queued, artifact.artifactId)) return queued;
      return await this.quarantineFailure(artifact, "DETECTOR_FAILED");
    } catch {
      return await this.quarantineFailure(artifact, "QUEUE_FAILED");
    }
  }

  scanBeforeSend(
    scope: RunnerExecutionScopeInput,
    input: ArtifactSecretScanInput,
  ): Promise<ArtifactSecretScanOutcome> {
    return this.scan(scope, input);
  }

  async scanAndSend(
    scope: RunnerExecutionScopeInput,
    input: ArtifactSecretScanInput,
    send: (value: ArtifactSecretSendable) => unknown | PromiseLike<unknown>,
  ): Promise<ArtifactSecretSendResult> {
    const artifact = prepareArtifact(input);
    if (typeof send !== "function") {
      return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "send");
    }

    try {
      return await this.#enqueueSecretScan(scope, async () => {
        const scan = await this.scanInsideQueue(artifact);
        if (scan.status !== "PASSED") {
          return Object.freeze({ sent: false, scan, response: undefined });
        }
        return await this.sendInsideQueue(scan, send);
      });
    } catch (error: unknown) {
      if (
        error instanceof ArtifactSecretScannerError &&
        error.code === "ARTIFACT_SECRET_SCANNER_SEND_FAILED"
      ) {
        throw error;
      }
      return Object.freeze({
        sent: false,
        scan: await this.quarantineFailure(artifact, "QUEUE_FAILED"),
        response: undefined,
      });
    }
  }

  /**
   * Send a C0/C1 passed proof through the same Scanner Queue without
   * re-running the detector. The proof is validated at this boundary and the
   * send callback is still executed only from the dedicated queue.
   */
  async sendScanned(
    scope: RunnerExecutionScopeInput,
    scanned: ArtifactSecretPassedScanInput,
    send: (value: ArtifactSecretSendable) => unknown | PromiseLike<unknown>,
  ): Promise<ArtifactSecretSendResult> {
    if (typeof send !== "function") {
      return fail("ARTIFACT_SECRET_SCANNER_INPUT_INVALID", "send");
    }
    const scan = parsePassedScan(scanned, this);
    try {
      return await this.#enqueueSecretScan(scope, () =>
        this.sendInsideQueue(scan, send),
      );
    } catch (error: unknown) {
      if (error instanceof ArtifactSecretScannerError) throw error;
      return fail("ARTIFACT_SECRET_SCANNER_QUEUE_FAILED", "queue");
    }
  }

  sendAfterScan(
    scope: RunnerExecutionScopeInput,
    input: ArtifactSecretScanInput | ArtifactSecretPassedScanInput,
    send: (value: ArtifactSecretSendable) => unknown | PromiseLike<unknown>,
  ): Promise<ArtifactSecretSendResult> {
    if (
      isPlainRecord(input) &&
      (hasOwn(input, "sendableArtifact") || hasOwn(input, "scanStatus"))
    ) {
      return this.sendScanned(
        scope,
        input as ArtifactSecretPassedScanInput,
        send,
      );
    }
    return this.scanAndSend(scope, input, send);
  }

  sendPassed(
    scope: RunnerExecutionScopeInput,
    scanned: ArtifactSecretPassedScanInput,
    send: (value: ArtifactSecretSendable) => unknown | PromiseLike<unknown>,
  ): Promise<ArtifactSecretSendResult> {
    return this.sendScanned(scope, scanned, send);
  }

  private async scanInsideQueue(
    artifact: PreparedArtifact,
  ): Promise<ArtifactSecretScanOutcome> {
    let findings: readonly ArtifactSecretFinding[];
    try {
      const detected = await this.#detector({
        body: new Uint8Array(artifact.body),
        metadata: artifact.metadata,
      });
      findings = normalizeFindings(detected);
    } catch {
      return await this.quarantineFailure(artifact, "DETECTOR_FAILED");
    }

    if (findings.length > 0) {
      return await this.quarantineDetected(artifact, findings);
    }

    const sendableArtifact = issueSendable(this, {
      artifactId: artifact.artifactId,
      body: artifact.body,
      metadata: artifact.metadata,
    });
    return Object.freeze({
      artifactId: artifact.artifactId,
      status: "PASSED" as const,
      sendable: true as const,
      quarantined: false as const,
      findings: Object.freeze([]) as readonly [],
      sendableArtifact,
    });
  }

  private async sendInsideQueue(
    scan: ArtifactSecretScanPassed,
    send: (value: ArtifactSecretSendable) => unknown | PromiseLike<unknown>,
  ): Promise<ArtifactSecretSendResult> {
    let response: unknown;
    try {
      response = await send(cloneSendable(scan.sendableArtifact));
    } catch {
      return fail("ARTIFACT_SECRET_SCANNER_SEND_FAILED");
    }
    return Object.freeze({
      sent: true,
      scan,
      response,
    });
  }

  private async quarantineDetected(
    artifact: PreparedArtifact,
    findings: readonly ArtifactSecretFinding[],
  ): Promise<ArtifactSecretScanBlocked> {
    return this.quarantine(artifact, "DETECTED", findings, undefined);
  }

  private async quarantineFailure(
    artifact: PreparedArtifact,
    failureCode: Exclude<ArtifactSecretScanFailureCode, "QUARANTINE_FAILED">,
  ): Promise<ArtifactSecretScanBlocked> {
    return this.quarantine(artifact, "FAILED", [], failureCode);
  }

  private async quarantine(
    artifact: PreparedArtifact,
    status: "DETECTED" | "FAILED",
    findings: readonly ArtifactSecretFinding[],
    failureCode: ArtifactSecretScanFailureCode | undefined,
  ): Promise<ArtifactSecretScanBlocked> {
    const quarantineId = randomUUID();
    const record = Object.freeze({
      quarantineId,
      artifactId: artifact.artifactId,
      status,
      reason: status === "DETECTED" ? "SECRET_DETECTED" : "SCAN_FAILED",
      body: new Uint8Array(artifact.body),
      metadata: artifact.metadata,
      findings: cloneFindings(findings),
      failureCode,
    }) satisfies ArtifactSecretQuarantineRecord;

    try {
      await this.#quarantineStore.isolate(record);
    } catch {
      return Object.freeze({
        artifactId: artifact.artifactId,
        status: "FAILED" as const,
        sendable: false as const,
        quarantined: false,
        findings: cloneFindings(findings),
        failureCode: "QUARANTINE_FAILED" as const,
      });
    }

    return Object.freeze({
      artifactId: artifact.artifactId,
      status,
      sendable: false as const,
      quarantined: true,
      quarantineId,
      findings: cloneFindings(findings),
      ...(failureCode === undefined ? {} : { failureCode }),
    });
  }
}

export function createArtifactSecretScanner(
  options: ArtifactSecretScannerOptions,
): ArtifactSecretScannerBoundary {
  return new ArtifactSecretScannerBoundary(options);
}

export const createArtifactSecretScannerBoundary = createArtifactSecretScanner;
export const createLocalArtifactSecretScanner = createArtifactSecretScanner;
export { ArtifactSecretScannerBoundary as ArtifactSecretScanner };
