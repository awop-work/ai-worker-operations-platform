import { randomUUID } from "node:crypto";

import type { RunnerExecutionScopeInput } from "./execution-slots-queue.js";
import {
  ARTIFACT_SECRET_FORMATS,
  type ArtifactSecretFinding,
  type ArtifactSecretFindingLocation,
  type ArtifactSecretScanFailureCode,
  type ArtifactSecretScanStatus,
  type ArtifactSecretScannerBoundary,
  type ArtifactSecretQuarantineRecord,
} from "./artifact-secret-scanner.js";
import {
  parseArtifactId,
  type ArtifactId,
} from "@/src/awop-protocol/contracts";

export const ARTIFACT_SECRET_REDACTION_ERROR_CODES = [
  "ARTIFACT_SECRET_REDACTION_INPUT_INVALID",
  "ARTIFACT_SECRET_REDACTION_CONFIGURATION_INVALID",
  "ARTIFACT_SECRET_REDACTION_SOURCE_NOT_REDACTABLE",
  "ARTIFACT_SECRET_REDACTION_PREVIEW_NOT_FOUND",
  "ARTIFACT_SECRET_REDACTION_CANDIDATE_NOT_REDACTABLE",
  "ARTIFACT_SECRET_REDACTION_RESCAN_REQUIRED",
] as const;

export type ArtifactSecretRedactionErrorCode =
  (typeof ARTIFACT_SECRET_REDACTION_ERROR_CODES)[number];

export type ArtifactSecretRedactionField =
  | "scanner"
  | "source"
  | "quarantineId"
  | "candidateId"
  | "body"
  | "content"
  | "metadata";

const ERROR_MESSAGES: Readonly<
  Record<ArtifactSecretRedactionErrorCode, string>
> = {
  ARTIFACT_SECRET_REDACTION_INPUT_INVALID:
    "Artifact Secret Redaction input is invalid.",
  ARTIFACT_SECRET_REDACTION_CONFIGURATION_INVALID:
    "Artifact Secret Redaction is not configured.",
  ARTIFACT_SECRET_REDACTION_SOURCE_NOT_REDACTABLE:
    "The quarantined Artifact cannot be safely redacted.",
  ARTIFACT_SECRET_REDACTION_PREVIEW_NOT_FOUND:
    "The redaction Preview is unavailable.",
  ARTIFACT_SECRET_REDACTION_CANDIDATE_NOT_REDACTABLE:
    "The redaction candidate cannot be safely updated.",
  ARTIFACT_SECRET_REDACTION_RESCAN_REQUIRED:
    "The edited Artifact must pass a new local Secret scan.",
};

/** Errors contain only stable codes and safe field names. */
export class ArtifactSecretRedactionError extends Error {
  constructor(
    readonly code: ArtifactSecretRedactionErrorCode,
    readonly field?: ArtifactSecretRedactionField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ArtifactSecretRedactionError";
  }
}

export type ArtifactSecretRedactionCandidateSource =
  | "REDACTED_QUARANTINED_ARTIFACT"
  | "EDITED_REDACTED_CANDIDATE";

export type ArtifactSecretRedactionScanStatus = Extract<
  ArtifactSecretScanStatus,
  "UNSCANNED" | "PASSED" | "DETECTED" | "FAILED"
>;

export type ArtifactSecretRedactionSendable = Readonly<{
  artifactId: ArtifactId;
  body: Uint8Array;
  metadata: string | undefined;
  scanStatus: "PASSED";
}>;

/** A local-only, safe-to-display candidate. It never contains the source quarantine body. */
export type ArtifactSecretRedactionCandidate = Readonly<{
  candidateId: string;
  sourceQuarantineId: string;
  parentCandidateId?: string;
  source: ArtifactSecretRedactionCandidateSource;
  artifactId: ArtifactId;
  body: Uint8Array;
  content: string | Uint8Array;
  metadata: string | undefined;
  scanStatus: ArtifactSecretRedactionScanStatus;
  sendable: boolean;
  findings: readonly ArtifactSecretFinding[];
  failureCode?: ArtifactSecretScanFailureCode;
  sendableArtifact?: ArtifactSecretRedactionSendable;
}>;

export type ArtifactSecretRedactionEdit = Readonly<{
  body?: unknown;
  content?: unknown;
  metadata?: unknown;
}>;

export type ArtifactSecretRedactionScanner = Pick<
  ArtifactSecretScannerBoundary,
  "scanBeforeSend"
>;

export type ArtifactSecretRedactionOptions = Readonly<{
  scanner: ArtifactSecretRedactionScanner;
}>;

type PreparedText = Readonly<{
  body: Uint8Array;
  content: string | Uint8Array;
  metadata: string | undefined;
}>;

type StoredCandidate = Readonly<{
  candidate: ArtifactSecretRedactionCandidate;
}>;

const RECORD_FIELDS = new Set([
  "quarantineId",
  "artifactId",
  "status",
  "reason",
  "body",
  "metadata",
  "findings",
  "failureCode",
]);

const EDIT_FIELDS = new Set(["body", "content", "metadata"]);
const FORMAT_SET = new Set<string>(ARTIFACT_SECRET_FORMATS);
const LOCATION_SET = new Set<ArtifactSecretFindingLocation>([
  "body",
  "metadata",
]);
const PEM_KEY_TYPES = new Set(["RSA", "EC", "DSA", "OPENSSH", "PGP"]);

/*
 * These expressions are deliberately local to the redaction boundary. C0
 * reports only a safe format/location pair, so this boundary must remove the
 * matching value before exposing a Preview. Replacements never echo captures.
 */
const REDACTION_PATTERNS: Readonly<
  Record<(typeof ARTIFACT_SECRET_FORMATS)[number], RegExp>
> = {
  PEM_PRIVATE_KEY:
    /-----BEGIN (?<type>RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----[\s\S]*?-----END \k<type>PRIVATE KEY-----/gu,
  AWS_ACCESS_KEY_ID: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/gu,
  AWS_SECRET_ACCESS_KEY:
    /\b(?:aws[_-]?)?(?:secret[_-]?)?(?:access[_-]?)?key\b\s*[:=]\s*["'` ]?[A-Za-z0-9/+=]{40}\b/giu,
  AZURE_CONNECTION_SECRET:
    /\b(?:AccountKey|SharedAccessSignature|AccountName)\s*=\s*[^;\s]{8,}/giu,
  BEARER_TOKEN: /\bBearer\s+[A-Za-z0-9._~+/=-]{20,255}\b/giu,
  CREDENTIAL_URL: /\b[a-z][a-z0-9+.-]*:\/\/[^\s/@:]+:[^\s/@]+@/giu,
  GENERIC_CREDENTIAL_ASSIGNMENT:
    /["']?\b(?:api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret|password|passwd|passphrase|secret|token)\b["']?\s*[:=]\s*["'` ]?[A-Za-z0-9+/=_-]{16,}/giu,
  GITHUB_TOKEN: /\b(?:gh[pousr]_[A-Za-z0-9_]{20,255}|github_pat_[A-Za-z0-9_]{20,255})\b/gu,
  GITLAB_TOKEN: /\bglpat-[A-Za-z0-9_-]{20,255}\b/gu,
  GOOGLE_API_KEY: /\bAIza[0-9A-Za-z_-]{35}\b/gu,
  NPM_TOKEN: /\bnpm_[A-Za-z0-9]{30,255}\b/gu,
  OPENAI_API_KEY: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,255}\b/gu,
  SLACK_TOKEN: /\bxox[baprs]-[0-9A-Za-z-]{10,255}\b/gu,
  STRIPE_SECRET_KEY: /\b(?:sk|rk)_(?:live|test)_[0-9A-Za-z]{16,255}\b/gu,
};

const PEM_MARKER_PATTERN =
  /-----(?<boundary>BEGIN|END) (?:(?<type>[A-Z0-9][A-Z0-9 _-]*) )?PRIVATE KEY-----/gu;

type PemBlockRange = Readonly<{
  start: number;
  end: number;
}>;

function parsePemBlockRanges(text: string): readonly PemBlockRange[] | undefined {
  const ranges: PemBlockRange[] = [];
  let openStart: number | undefined;
  let openType: string | undefined;

  PEM_MARKER_PATTERN.lastIndex = 0;
  let marker: RegExpExecArray | null;
  while ((marker = PEM_MARKER_PATTERN.exec(text)) !== null) {
    const boundary = marker.groups?.boundary;
    const type = marker.groups?.type;
    if (
      boundary === undefined ||
      (type !== undefined && !PEM_KEY_TYPES.has(type))
    ) {
      PEM_MARKER_PATTERN.lastIndex = 0;
      return undefined;
    }

    if (boundary === "BEGIN") {
      if (openStart !== undefined) {
        PEM_MARKER_PATTERN.lastIndex = 0;
        return undefined;
      }
      openStart = marker.index;
      openType = type;
      continue;
    }

    if (
      openStart === undefined ||
      openType !== type
    ) {
      PEM_MARKER_PATTERN.lastIndex = 0;
      return undefined;
    }
    ranges.push({ start: openStart, end: PEM_MARKER_PATTERN.lastIndex });
    openStart = undefined;
    openType = undefined;
  }
  PEM_MARKER_PATTERN.lastIndex = 0;

  if (openStart !== undefined || ranges.length === 0) return undefined;
  return ranges;
}

function matchPemBlockRanges(text: string): readonly PemBlockRange[] {
  const ranges: PemBlockRange[] = [];
  const pattern = REDACTION_PATTERNS.PEM_PRIVATE_KEY;
  pattern.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    ranges.push({ start: match.index, end: pattern.lastIndex });
  }
  pattern.lastIndex = 0;
  return ranges;
}

function redactPemText(
  text: string,
): { text: string; changed: boolean } | undefined {
  const markerRanges = parsePemBlockRanges(text);
  if (markerRanges === undefined) return undefined;

  const matchedRanges = matchPemBlockRanges(text);
  if (
    matchedRanges.length !== markerRanges.length ||
    matchedRanges.some(
      (range, index) =>
        range.start !== markerRanges[index]?.start ||
        range.end !== markerRanges[index]?.end,
    )
  ) {
    return undefined;
  }

  const replacement = "[REDACTED:PEM_PRIVATE_KEY]";
  const parts: string[] = [];
  let cursor = 0;
  for (const range of markerRanges) {
    parts.push(text.slice(cursor, range.start), replacement);
    cursor = range.end;
  }
  parts.push(text.slice(cursor));
  const redacted = parts.join("");
  return { text: redacted, changed: redacted !== text };
}

function fail(
  code: ArtifactSecretRedactionErrorCode,
  field?: ArtifactSecretRedactionField,
): never {
  throw new ArtifactSecretRedactionError(code, field);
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

function readOwn(
  value: Record<string, unknown>,
  field: string,
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID");
    }
    return descriptor.value;
  } catch {
    return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID");
  }
}

function assertFields(
  value: Record<string, unknown>,
  allowed: ReadonlySet<string>,
): void {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID");
  }
  for (const key of keys) {
    if (typeof key !== "string" || !allowed.has(key)) {
      return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID");
    }
    readOwn(value, key);
  }
}

function safeIdentifier(value: unknown, field: "quarantineId" | "candidateId"): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value)
  ) {
    return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID", field);
  }
  return value;
}

function cloneFindings(
  findings: readonly ArtifactSecretFinding[],
): readonly ArtifactSecretFinding[] {
  return Object.freeze(
    findings.map((finding) => Object.freeze({ ...finding })),
  );
}

function normalizeFindings(value: unknown): readonly ArtifactSecretFinding[] {
  if (!Array.isArray(value)) {
    return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID", "source");
  }
  const findings: ArtifactSecretFinding[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (!isPlainRecord(item)) {
      return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID", "source");
    }
    assertFields(item, new Set(["format", "location"]));
    const format = readOwn(item, "format");
    const location = readOwn(item, "location");
    if (
      typeof format !== "string" ||
      !FORMAT_SET.has(format) ||
      !LOCATION_SET.has(location as ArtifactSecretFindingLocation)
    ) {
      return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID", "source");
    }
    const key = `${format}:${location}`;
    if (seen.has(key)) continue;
    seen.add(key);
    findings.push({
      format: format as ArtifactSecretFinding["format"],
      location: location as ArtifactSecretFindingLocation,
    });
  }
  return cloneFindings(findings);
}

function parseBody(value: unknown, field: "body" | "content"): Uint8Array {
  if (typeof value === "string") return new TextEncoder().encode(value);
  if (value instanceof Uint8Array) return new Uint8Array(value);
  return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID", field);
}

function decodeBody(body: Uint8Array): string | undefined {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(body);
  } catch {
    return undefined;
  }
}

function presentableBody(body: Uint8Array): string | Uint8Array {
  const text = decodeBody(body);
  return text === undefined ? new Uint8Array(body) : text;
}

function applyRedactions(
  text: string,
  findings: readonly ArtifactSecretFinding[],
): {
  text: string;
  changed: boolean;
  matchedFormats: ReadonlySet<string>;
  invalidFormats: ReadonlySet<string>;
} {
  let output = text;
  let changed = false;
  const matchedFormats = new Set<string>();
  const invalidFormats = new Set<string>();
  for (const finding of findings) {
    if (finding.format === "PEM_PRIVATE_KEY") {
      const redacted = redactPemText(output);
      if (redacted === undefined) {
        invalidFormats.add(finding.format);
        continue;
      }
      output = redacted.text;
      changed ||= redacted.changed;
      matchedFormats.add(finding.format);
      continue;
    }
    const pattern = REDACTION_PATTERNS[finding.format];
    pattern.lastIndex = 0;
    if (pattern.test(text)) matchedFormats.add(finding.format);
    pattern.lastIndex = 0;
    const before = output;
    output = output.replace(pattern, `[REDACTED:${finding.format}]`);
    changed ||= output !== before;
  }
  return { text: output, changed, matchedFormats, invalidFormats };
}

function redactSource(
  source: ArtifactSecretQuarantineRecord,
  findings: readonly ArtifactSecretFinding[],
): PreparedText {
  const bodyFindings = findings.filter((finding) => finding.location === "body");
  const metadataFindings = findings.filter(
    (finding) => finding.location === "metadata",
  );
  let body = new Uint8Array(source.body);
  let metadata = source.metadata;

  if (bodyFindings.length > 0) {
    const bodyText = decodeBody(body);
    if (bodyText === undefined) {
      return fail("ARTIFACT_SECRET_REDACTION_SOURCE_NOT_REDACTABLE", "body");
    }
    const redacted = applyRedactions(bodyText, bodyFindings);
    if (
      !redacted.changed ||
      bodyFindings.some((finding) => redacted.invalidFormats.has(finding.format)) ||
      bodyFindings.some((finding) => !redacted.matchedFormats.has(finding.format))
    ) {
      return fail("ARTIFACT_SECRET_REDACTION_SOURCE_NOT_REDACTABLE", "body");
    }
    body = new TextEncoder().encode(redacted.text);
  }

  if (metadataFindings.length > 0) {
    if (metadata === undefined) {
      return fail("ARTIFACT_SECRET_REDACTION_SOURCE_NOT_REDACTABLE", "metadata");
    }
    const redacted = applyRedactions(metadata, metadataFindings);
    if (
      !redacted.changed ||
      metadataFindings.some((finding) =>
        redacted.invalidFormats.has(finding.format),
      ) ||
      metadataFindings.some(
        (finding) => !redacted.matchedFormats.has(finding.format),
      )
    ) {
      return fail("ARTIFACT_SECRET_REDACTION_SOURCE_NOT_REDACTABLE", "metadata");
    }
    metadata = redacted.text;
  }

  return Object.freeze({
    body,
    content: presentableBody(body),
    metadata,
  });
}

function parseSource(value: unknown): ArtifactSecretQuarantineRecord {
  if (!isPlainRecord(value)) {
    return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID", "source");
  }
  assertFields(value, RECORD_FIELDS);
  const quarantineId = safeIdentifier(readOwn(value, "quarantineId"), "quarantineId");
  let artifactId: ArtifactId;
  try {
    artifactId = parseArtifactId(readOwn(value, "artifactId"));
  } catch {
    return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID", "source");
  }
  const status = readOwn(value, "status");
  const reason = readOwn(value, "reason");
  const bodyValue = readOwn(value, "body");
  const metadataValue = readOwn(value, "metadata");
  if (
    (status !== "DETECTED" && status !== "FAILED") ||
    (reason !== "SECRET_DETECTED" && reason !== "SCAN_FAILED") ||
    !(bodyValue instanceof Uint8Array) ||
    (metadataValue !== undefined && typeof metadataValue !== "string")
  ) {
    return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID", "source");
  }
  const findings = normalizeFindings(readOwn(value, "findings"));
  const failureCode = readOwn(value, "failureCode");
  if (
    failureCode !== undefined &&
    failureCode !== "QUEUE_FAILED" &&
    failureCode !== "DETECTOR_FAILED" &&
    failureCode !== "QUARANTINE_FAILED"
  ) {
    return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID", "source");
  }
  return Object.freeze({
    quarantineId,
    artifactId,
    status,
    reason,
    body: new Uint8Array(bodyValue),
    metadata: metadataValue,
    findings,
    failureCode,
  });
}

function parseEdit(value: unknown): {
  body: Uint8Array | undefined;
  metadata: string | undefined;
  hasBody: boolean;
  hasMetadata: boolean;
} {
  if (!isPlainRecord(value)) {
    return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID");
  }
  assertFields(value, EDIT_FIELDS);
  const hasBody = hasOwn(value, "body") || hasOwn(value, "content");
  if (hasOwn(value, "body") && hasOwn(value, "content")) {
    return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID", "body");
  }
  const body = hasOwn(value, "body")
    ? parseBody(readOwn(value, "body"), "body")
    : hasOwn(value, "content")
      ? parseBody(readOwn(value, "content"), "content")
      : undefined;
  const hasMetadata = hasOwn(value, "metadata");
  const metadataValue = hasMetadata ? readOwn(value, "metadata") : undefined;
  if (hasMetadata && metadataValue !== undefined && typeof metadataValue !== "string") {
    return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID", "metadata");
  }
  if (!hasBody && !hasMetadata) {
    return fail("ARTIFACT_SECRET_REDACTION_INPUT_INVALID");
  }
  return {
    body,
    metadata: metadataValue as string | undefined,
    hasBody,
    hasMetadata,
  };
}

function cloneCandidate(
  candidate: ArtifactSecretRedactionCandidate,
): ArtifactSecretRedactionCandidate {
  return Object.freeze({
    ...candidate,
    body: new Uint8Array(candidate.body),
    content:
      typeof candidate.content === "string"
        ? candidate.content
        : new Uint8Array(candidate.content),
    findings: cloneFindings(candidate.findings),
    ...(candidate.sendableArtifact === undefined
      ? {}
      : {
          sendableArtifact: Object.freeze({
            ...candidate.sendableArtifact,
            body: new Uint8Array(candidate.sendableArtifact.body),
          }),
        }),
  });
}

function candidateWithBody(
  base: Pick<
    ArtifactSecretRedactionCandidate,
    "candidateId" | "sourceQuarantineId" | "parentCandidateId" | "source" | "artifactId"
  >,
  body: Uint8Array,
  metadata: string | undefined,
): ArtifactSecretRedactionCandidate {
  return Object.freeze({
    ...base,
    body: new Uint8Array(body),
    content: presentableBody(body),
    metadata,
    scanStatus: "UNSCANNED" as const,
    sendable: false,
    findings: Object.freeze([]) as readonly [],
  });
}

function candidateIdFrom(value: unknown): string {
  if (typeof value === "string") return safeIdentifier(value, "candidateId");
  if (isPlainRecord(value) && hasOwn(value, "candidateId")) {
    return safeIdentifier(readOwn(value, "candidateId"), "candidateId");
  }
  return fail("ARTIFACT_SECRET_REDACTION_PREVIEW_NOT_FOUND", "candidateId");
}

function safeScanner(value: unknown): ArtifactSecretRedactionScanner {
  if (typeof value !== "object" || value === null) {
    return fail("ARTIFACT_SECRET_REDACTION_CONFIGURATION_INVALID", "scanner");
  }
  let scanBeforeSend: unknown;
  try {
    scanBeforeSend = Reflect.get(value, "scanBeforeSend");
  } catch {
    return fail("ARTIFACT_SECRET_REDACTION_CONFIGURATION_INVALID", "scanner");
  }
  if (typeof scanBeforeSend !== "function") {
    return fail("ARTIFACT_SECRET_REDACTION_CONFIGURATION_INVALID", "scanner");
  }
  return {
    scanBeforeSend: (scope, input) =>
      Reflect.apply(scanBeforeSend, value, [scope, input]),
  };
}

/** Local redaction Preview and rescan boundary. It owns no transport. */
export class ArtifactSecretRedactionBoundary {
  private readonly scanner!: ArtifactSecretRedactionScanner;
  private readonly candidates = new Map<string, StoredCandidate>();

  constructor(options: ArtifactSecretRedactionOptions) {
    if (!isPlainRecord(options)) {
      return fail("ARTIFACT_SECRET_REDACTION_CONFIGURATION_INVALID");
    }
    this.scanner = safeScanner(readOwn(options, "scanner"));
  }

  createPreview(sourceInput: ArtifactSecretQuarantineRecord): ArtifactSecretRedactionCandidate {
    const source = parseSource(sourceInput);
    if (source.status !== "DETECTED" || source.findings.length === 0) {
      return fail("ARTIFACT_SECRET_REDACTION_SOURCE_NOT_REDACTABLE", "source");
    }
    const redacted = redactSource(source, source.findings);
    const candidate = candidateWithBody(
      {
        candidateId: randomUUID(),
        sourceQuarantineId: source.quarantineId,
        source: "REDACTED_QUARANTINED_ARTIFACT",
        artifactId: source.artifactId,
      },
      redacted.body,
      redacted.metadata,
    );
    this.candidates.set(candidate.candidateId, { candidate });
    return cloneCandidate(candidate);
  }

  preview(sourceInput: ArtifactSecretQuarantineRecord): ArtifactSecretRedactionCandidate {
    return this.createPreview(sourceInput);
  }

  editCandidate(
    candidateOrId: unknown,
    editInput: ArtifactSecretRedactionEdit,
  ): ArtifactSecretRedactionCandidate {
    const candidateId = candidateIdFrom(candidateOrId);
    const stored = this.candidates.get(candidateId);
    if (stored === undefined) {
      return fail("ARTIFACT_SECRET_REDACTION_PREVIEW_NOT_FOUND", "candidateId");
    }
    const edit = parseEdit(editInput);
    const body = edit.hasBody ? edit.body! : stored.candidate.body;
    const metadata = edit.hasMetadata
      ? edit.metadata
      : stored.candidate.metadata;
    const candidate = candidateWithBody(
      {
        candidateId: randomUUID(),
        sourceQuarantineId: stored.candidate.sourceQuarantineId,
        parentCandidateId: stored.candidate.candidateId,
        source: "EDITED_REDACTED_CANDIDATE",
        artifactId: stored.candidate.artifactId,
      },
      body,
      metadata,
    );
    this.candidates.set(candidate.candidateId, { candidate });
    return cloneCandidate(candidate);
  }

  editPreview(
    candidateOrId: unknown,
    editInput: ArtifactSecretRedactionEdit,
  ): ArtifactSecretRedactionCandidate {
    return this.editCandidate(candidateOrId, editInput);
  }

  async rescan(
    scope: RunnerExecutionScopeInput,
    candidateOrId: unknown,
  ): Promise<ArtifactSecretRedactionCandidate> {
    const candidateId = candidateIdFrom(candidateOrId);
    const stored = this.candidates.get(candidateId);
    if (stored === undefined) {
      return fail("ARTIFACT_SECRET_REDACTION_PREVIEW_NOT_FOUND", "candidateId");
    }
    if (stored.candidate.source === "REDACTED_QUARANTINED_ARTIFACT") {
      // The source quarantine is never a send candidate; only this new body is scanned.
    }
    const input = {
      artifactId: stored.candidate.artifactId,
      body: new Uint8Array(stored.candidate.body),
      ...(stored.candidate.metadata === undefined
        ? {}
        : { metadata: stored.candidate.metadata }),
    };
    let result: Awaited<ReturnType<ArtifactSecretScannerBoundary["scanBeforeSend"]>>;
    try {
      result = await this.scanner.scanBeforeSend(scope, input);
    } catch {
      return fail("ARTIFACT_SECRET_REDACTION_RESCAN_REQUIRED");
    }
    if (result.status === "PASSED") {
      const passed = Object.freeze({
        ...stored.candidate,
        scanStatus: "PASSED" as const,
        sendable: true,
        findings: Object.freeze([]) as readonly [],
        sendableArtifact: Object.freeze({
          ...result.sendableArtifact,
          body: new Uint8Array(result.sendableArtifact.body),
        }),
      });
      this.candidates.set(candidateId, { candidate: passed });
      return cloneCandidate(passed);
    }

    const blocked = Object.freeze({
      ...stored.candidate,
      scanStatus: result.status,
      sendable: false,
      findings: cloneFindings(result.findings),
      ...(result.failureCode === undefined
        ? {}
        : { failureCode: result.failureCode }),
      sendableArtifact: undefined,
    });
    this.candidates.set(candidateId, { candidate: blocked });
    return cloneCandidate(blocked);
  }

  rescanCandidate(
    scope: RunnerExecutionScopeInput,
    candidateOrId: unknown,
  ): Promise<ArtifactSecretRedactionCandidate> {
    return this.rescan(scope, candidateOrId);
  }
}

export function createArtifactSecretRedaction(
  options: ArtifactSecretRedactionOptions,
): ArtifactSecretRedactionBoundary {
  return new ArtifactSecretRedactionBoundary(options);
}

export const createArtifactSecretRedactionBoundary = createArtifactSecretRedaction;
export const createLocalArtifactSecretRedaction = createArtifactSecretRedaction;
export { ArtifactSecretRedactionBoundary as ArtifactSecretRedaction };
