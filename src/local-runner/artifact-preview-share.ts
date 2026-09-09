import { createHash, randomUUID } from "node:crypto";

import {
  parseArtifactId,
  parseExecutionId,
  parsePayloadDigest,
  parseProjectId,
  parseRestoreGeneration,
  parseTaskId,
  type ArtifactId,
  type ExecutionId,
  type PayloadDigest,
  type ProjectId,
  type RestoreGeneration,
  type TaskId,
} from "@/src/awop-protocol/contracts";

export const ARTIFACT_PREVIEW_SHARE_ERROR_CODES = [
  "ARTIFACT_PREVIEW_SHARE_INPUT_INVALID",
  "ARTIFACT_PREVIEW_SHARE_UNSUPPORTED_KIND",
  "ARTIFACT_PREVIEW_SHARE_CONFIRMATION_REQUIRED",
  "ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED",
  "ARTIFACT_PREVIEW_SHARE_PREVIEW_NOT_FOUND",
  "ARTIFACT_PREVIEW_SHARE_ALREADY_SENT",
  "ARTIFACT_PREVIEW_SHARE_TRANSPORT_FAILED",
  "ARTIFACT_PREVIEW_SHARE_CONFIGURATION_INVALID",
] as const;

export type ArtifactPreviewShareErrorCode =
  (typeof ARTIFACT_PREVIEW_SHARE_ERROR_CODES)[number];

export type ArtifactPreviewShareField =
  | "projectId"
  | "artifactId"
  | "taskId"
  | "executionId"
  | "artifactKind"
  | "mediaType"
  | "body"
  | "content"
  | "createdByUserId"
  | "restoreGeneration"
  | "createdAt"
  | "publicationScope"
  | "previewId";

const ERROR_MESSAGES: Readonly<
  Record<ArtifactPreviewShareErrorCode, string>
> = {
  ARTIFACT_PREVIEW_SHARE_INPUT_INVALID: "Artifact preview input is invalid.",
  ARTIFACT_PREVIEW_SHARE_UNSUPPORTED_KIND:
    "Artifact preview kind is unsupported.",
  ARTIFACT_PREVIEW_SHARE_CONFIRMATION_REQUIRED:
    "Artifact sharing requires explicit confirmation.",
  ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED:
    "Artifact sharing requires a completed local scan.",
  ARTIFACT_PREVIEW_SHARE_PREVIEW_NOT_FOUND: "Artifact preview is unavailable.",
  ARTIFACT_PREVIEW_SHARE_ALREADY_SENT: "Artifact preview was already shared.",
  ARTIFACT_PREVIEW_SHARE_TRANSPORT_FAILED:
    "Artifact preview sharing failed.",
  ARTIFACT_PREVIEW_SHARE_CONFIGURATION_INVALID:
    "Artifact preview sharing is not configured.",
};

/** Stable local errors never include selected content or untrusted values. */
export class ArtifactPreviewShareError extends Error {
  constructor(
    readonly code: ArtifactPreviewShareErrorCode,
    readonly field?: ArtifactPreviewShareField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ArtifactPreviewShareError";
  }
}

export type ArtifactPreviewShareArtifactKind =
  | "CODE_SNIPPET"
  | "DIFF_EXCERPT"
  | "LOG_EXCERPT"
  | "SCREENSHOT";

export const ARTIFACT_PREVIEW_SHARE_ARTIFACT_KINDS = [
  "CODE_SNIPPET",
  "DIFF_EXCERPT",
  "LOG_EXCERPT",
  "SCREENSHOT",
] as const satisfies readonly ArtifactPreviewShareArtifactKind[];

export type ArtifactPreviewShareScanStatus =
  | "UNSCANNED"
  | "PASSED"
  | "DETECTED"
  | "FAILED"
  | "QUARANTINED";

export type ArtifactPreviewSharePublicationScope =
  | "PRIVATE"
  | "REQUESTER_ONLY"
  | "PROJECT_READERS";

/** A user-selected item. It never carries repository, session, or raw-log data. */
export type ArtifactPreviewSelectionInput = Readonly<{
  projectId: unknown;
  artifactId?: unknown;
  taskId: unknown;
  executionId?: unknown;
  artifactKind: unknown;
  mediaType: unknown;
  /** Text callers may use the `content` alias; exactly one body field is required. */
  body?: unknown;
  content?: unknown;
  createdByUserId: unknown;
  restoreGeneration?: unknown;
  createdAt?: unknown;
  publicationScope?: unknown;
}>;

export type ArtifactPreview = Readonly<{
  previewId: string;
  projectId: ProjectId;
  artifactId: ArtifactId;
  taskId: TaskId;
  executionId?: ExecutionId;
  artifactKind: ArtifactPreviewShareArtifactKind;
  mediaType: string;
  body: Uint8Array;
  content: string | Uint8Array;
  byteSize: number;
  contentDigest: PayloadDigest;
  createdByUserId: string;
  restoreGeneration: RestoreGeneration;
  createdAt: Date;
  publicationScope: ArtifactPreviewSharePublicationScope;
  confirmed: false;
}>;

/** The only shape handed to the injected transport, after confirmation. */
export type ArtifactPreviewShareTransportInput = Readonly<{
  previewId: string;
  projectId: ProjectId;
  artifactId: ArtifactId;
  taskId: TaskId;
  executionId?: ExecutionId;
  artifactKind: ArtifactPreviewShareArtifactKind;
  mediaType: string;
  body: Uint8Array;
  byteSize: number;
  contentDigest: PayloadDigest;
  createdByUserId: string;
  restoreGeneration: RestoreGeneration;
  createdAt: Date;
  scanStatus: "PASSED";
  publicationScope: ArtifactPreviewSharePublicationScope;
  confirmed: true;
}>;

/** Exact body and send metadata handed to the required Local Runner scanner. */
export type ArtifactPreviewShareScanInput = Readonly<{
  previewId: string;
  projectId: ProjectId;
  artifactId: ArtifactId;
  taskId: TaskId;
  executionId?: ExecutionId;
  artifactKind: ArtifactPreviewShareArtifactKind;
  mediaType: string;
  body: Uint8Array;
  byteSize: number;
  contentDigest: PayloadDigest;
  createdByUserId: string;
  restoreGeneration: RestoreGeneration;
  createdAt: Date;
  publicationScope: ArtifactPreviewSharePublicationScope;
  confirmed: true;
  metadataDigest: PayloadDigest;
}>;

/** Scanner success is a proof of the exact body and metadata, not a free-standing status. */
export type ArtifactPreviewShareScanReceipt = Readonly<{
  status: ArtifactPreviewShareScanStatus;
  contentDigest: PayloadDigest;
  metadataDigest: PayloadDigest;
}> | Readonly<{
  scanStatus: ArtifactPreviewShareScanStatus;
  contentDigest: PayloadDigest;
  metadataDigest: PayloadDigest;
}>;

export type ArtifactPreviewShareTransportSender = (
  input: ArtifactPreviewShareTransportInput,
) => unknown | PromiseLike<unknown>;

export type ArtifactPreviewShareScanAndSendResult = Readonly<{
  receipt: unknown;
  response: unknown;
}>;

export interface ArtifactPreviewShareScannerPort {
  scan(input: ArtifactPreviewShareScanInput): Promise<unknown>;
}

/** Narrow structural adapter for the Local Runner scanner composition. */
export type ArtifactPreviewShareScannerAdapter = Readonly<{
  scan?: (
    input: ArtifactPreviewShareScanInput,
  ) => unknown | PromiseLike<unknown>;
  /**
   * Optional combined boundary. It keeps the C0/C2 scan and the transport
   * callback in one queue operation so the callback cannot observe a blocked
   * or unscanned body.
   */
  scanAndSend?: (
    input: ArtifactPreviewShareScanInput,
    send: ArtifactPreviewShareTransportSender,
  ) => ArtifactPreviewShareScanAndSendResult | PromiseLike<ArtifactPreviewShareScanAndSendResult>;
}>;

export interface ArtifactPreviewShareTransport {
  send(input: ArtifactPreviewShareTransportInput): Promise<unknown>;
}

/** Narrow structural adapter for a concrete transport or a test double. */
export type ArtifactPreviewShareTransportAdapter = Readonly<{
  send?: (
    input: ArtifactPreviewShareTransportInput,
  ) => unknown | PromiseLike<unknown>;
  share?: (
    input: ArtifactPreviewShareTransportInput,
  ) => unknown | PromiseLike<unknown>;
}>;

export type ArtifactPreviewShareOptions = Readonly<{
  transport: unknown;
  /** Missing or invalid scanner configuration remains fail-closed at confirmation. */
  scanner?: unknown;
  now?: () => Date;
}>;

export type ArtifactPreviewShareResult = Readonly<{
  preview: ArtifactPreview;
  response: unknown;
}>;

type PreparedSelection = Readonly<{
  projectId: ProjectId;
  artifactId: ArtifactId;
  taskId: TaskId;
  executionId?: ExecutionId;
  artifactKind: ArtifactPreviewShareArtifactKind;
  mediaType: string;
  body: Uint8Array;
  content: string | Uint8Array;
  contentDigest: PayloadDigest;
  createdByUserId: string;
  restoreGeneration: RestoreGeneration;
  createdAt: Date;
  publicationScope: ArtifactPreviewSharePublicationScope;
}>;

type StoredPreview = Readonly<{
  preview: ArtifactPreview;
  sending: boolean;
  sent: boolean;
}>;

const SELECTION_FIELDS = new Set([
  "projectId",
  "artifactId",
  "taskId",
  "executionId",
  "artifactKind",
  "mediaType",
  "body",
  "content",
  "createdByUserId",
  "restoreGeneration",
  "createdAt",
  "publicationScope",
]);

const TEXT_KINDS = new Set<ArtifactPreviewShareArtifactKind>([
  "CODE_SNIPPET",
  "DIFF_EXCERPT",
  "LOG_EXCERPT",
]);

function fail(
  code: ArtifactPreviewShareErrorCode,
  field?: ArtifactPreviewShareField,
): never {
  throw new ArtifactPreviewShareError(code, field);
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
  return Object.prototype.hasOwnProperty.call(value, field);
}

function readOwn(
  value: Record<string, unknown>,
  field: string,
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID");
    }
    return descriptor.value;
  } catch {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID");
  }
}

function assertKnownFields(value: Record<string, unknown>): void {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID");
  }
  for (const key of keys) {
    if (typeof key !== "string" || !SELECTION_FIELDS.has(key)) {
      return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID");
    }
    readOwn(value, key);
  }
}

function required(value: Record<string, unknown>, field: string): unknown {
  if (!hasOwn(value, field)) {
    return fail(
      "ARTIFACT_PREVIEW_SHARE_INPUT_INVALID",
      field as ArtifactPreviewShareField,
    );
  }
  const result = readOwn(value, field);
  if (result === undefined) {
    return fail(
      "ARTIFACT_PREVIEW_SHARE_INPUT_INVALID",
      field as ArtifactPreviewShareField,
    );
  }
  return result;
}

function optional(value: Record<string, unknown>, field: string): unknown {
  return hasOwn(value, field) ? readOwn(value, field) : undefined;
}

function parseIdentifier(
  value: unknown,
  field: ArtifactPreviewShareField,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value)
  ) {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", field);
  }
  return value;
}

function parseText(value: unknown, field: ArtifactPreviewShareField): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value)
  ) {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", field);
  }
  return value;
}

function parseMediaType(value: unknown): string {
  const mediaType = parseText(value, "mediaType");
  if (
    mediaType.length > 256 ||
    mediaType !== mediaType.trim() ||
    /[\u0000-\u001f\u007f]/u.test(mediaType)
  ) {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", "mediaType");
  }
  return mediaType;
}

function parseDate(value: unknown, field: ArtifactPreviewShareField): Date {
  if (!(value instanceof Date)) {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", field);
  }
  try {
    const timestamp = Date.prototype.getTime.call(value);
    if (!Number.isFinite(timestamp)) {
      return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", field);
    }
    return new Date(timestamp);
  } catch {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", field);
  }
}

function parseKind(value: unknown): ArtifactPreviewShareArtifactKind {
  if (
    typeof value !== "string" ||
    !ARTIFACT_PREVIEW_SHARE_ARTIFACT_KINDS.includes(
      value as ArtifactPreviewShareArtifactKind,
    )
  ) {
    return fail("ARTIFACT_PREVIEW_SHARE_UNSUPPORTED_KIND", "artifactKind");
  }
  return value as ArtifactPreviewShareArtifactKind;
}

function parsePublicationScope(
  value: unknown,
): ArtifactPreviewSharePublicationScope {
  if (
    value === "PRIVATE" ||
    value === "REQUESTER_ONLY" ||
    value === "PROJECT_READERS"
  ) {
    return value;
  }
  return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", "publicationScope");
}

function parseBody(
  value: unknown,
  kind: ArtifactPreviewShareArtifactKind,
): { body: Uint8Array; content: string | Uint8Array } {
  if (typeof value === "string") {
    if (!TEXT_KINDS.has(kind)) {
      return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", "body");
    }
    const content = parseText(value, "body");
    return { body: new TextEncoder().encode(content), content };
  }
  if (!(value instanceof Uint8Array)) {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", "body");
  }
  try {
    const body = new Uint8Array(value);
    return { body, content: new Uint8Array(body) };
  } catch {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", "body");
  }
}

function digestBody(body: Uint8Array): PayloadDigest {
  try {
    return parsePayloadDigest(
      `sha256:${createHash("sha256").update(body).digest("hex")}`,
    );
  } catch {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", "body");
  }
}

type ArtifactPreviewShareScanMetadata = Readonly<{
  previewId: string;
  projectId: ProjectId;
  artifactId: ArtifactId;
  taskId: TaskId;
  executionId?: ExecutionId;
  artifactKind: ArtifactPreviewShareArtifactKind;
  mediaType: string;
  byteSize: number;
  contentDigest: PayloadDigest;
  createdByUserId: string;
  restoreGeneration: RestoreGeneration;
  createdAt: Date;
  publicationScope: ArtifactPreviewSharePublicationScope;
  confirmed: true;
}>;

function scanMetadataFrom(
  preview: ArtifactPreview,
  contentDigest: PayloadDigest,
): ArtifactPreviewShareScanMetadata {
  return Object.freeze({
    previewId: preview.previewId,
    projectId: preview.projectId,
    artifactId: preview.artifactId,
    taskId: preview.taskId,
    ...(preview.executionId === undefined
      ? {}
      : { executionId: preview.executionId }),
    artifactKind: preview.artifactKind,
    mediaType: preview.mediaType,
    byteSize: preview.body.byteLength,
    contentDigest,
    createdByUserId: preview.createdByUserId,
    restoreGeneration: preview.restoreGeneration,
    createdAt: cloneDate(preview.createdAt),
    publicationScope: preview.publicationScope,
    confirmed: true,
  });
}

function serializeScanMetadata(
  metadata: ArtifactPreviewShareScanMetadata,
): string {
  return JSON.stringify([
    "artifact-preview-share-scan-metadata-v1",
    metadata.previewId,
    metadata.projectId,
    metadata.artifactId,
    metadata.taskId,
    metadata.executionId ?? null,
    metadata.artifactKind,
    metadata.mediaType,
    metadata.byteSize,
    metadata.contentDigest,
    metadata.createdByUserId,
    metadata.restoreGeneration,
    metadata.createdAt.toISOString(),
    metadata.publicationScope,
    metadata.confirmed,
  ]);
}

/**
 * Canonical metadata serialization shared with the Scanner Composition
 * Adapter. Keep this representation aligned with `metadataDigest` above.
 */
export function serializeArtifactPreviewShareScanMetadata(
  input: ArtifactPreviewShareScanInput,
): string {
  return serializeScanMetadata({
    previewId: input.previewId,
    projectId: input.projectId,
    artifactId: input.artifactId,
    taskId: input.taskId,
    ...(input.executionId === undefined
      ? {}
      : { executionId: input.executionId }),
    artifactKind: input.artifactKind,
    mediaType: input.mediaType,
    byteSize: input.byteSize,
    contentDigest: input.contentDigest,
    createdByUserId: input.createdByUserId,
    restoreGeneration: input.restoreGeneration,
    createdAt: cloneDate(input.createdAt),
    publicationScope: input.publicationScope,
    confirmed: true,
  });
}

function digestScanMetadata(
  metadata: ArtifactPreviewShareScanMetadata,
): PayloadDigest {
  try {
    return parsePayloadDigest(
      `sha256:${createHash("sha256")
        .update(serializeScanMetadata(metadata))
        .digest("hex")}`,
    );
  } catch {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID");
  }
}

function toScanInput(
  preview: ArtifactPreview,
): ArtifactPreviewShareScanInput {
  const body = new Uint8Array(preview.body);
  if (preview.byteSize !== body.byteLength) {
    return fail("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED");
  }
  const contentDigest = digestBody(body);
  if (contentDigest !== preview.contentDigest) {
    return fail("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED");
  }
  const metadata = scanMetadataFrom(preview, contentDigest);
  return Object.freeze({
    ...metadata,
    body,
    metadataDigest: digestScanMetadata(metadata),
  });
}

function parseScannerStatus(value: unknown): ArtifactPreviewShareScanStatus {
  if (
    value === "UNSCANNED" ||
    value === "PASSED" ||
    value === "DETECTED" ||
    value === "FAILED" ||
    value === "QUARANTINED"
  ) {
    return value;
  }
  return fail("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED");
}

function parseScannerDigest(value: unknown): PayloadDigest {
  try {
    return parsePayloadDigest(value);
  } catch {
    return fail("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED");
  }
}

function assertScanReceipt(
  value: unknown,
  expected: ArtifactPreviewShareScanInput,
): void {
  if (!isPlainRecord(value)) {
    return fail("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED");
  }

  let status: ArtifactPreviewShareScanStatus;
  try {
    const hasStatus = hasOwn(value, "status");
    const hasScanStatus = hasOwn(value, "scanStatus");
    if (!hasStatus && !hasScanStatus) {
      return fail("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED");
    }
    status = parseScannerStatus(
      hasStatus ? readOwn(value, "status") : readOwn(value, "scanStatus"),
    );
    if (
      hasStatus &&
      hasScanStatus &&
      parseScannerStatus(readOwn(value, "scanStatus")) !== status
    ) {
      return fail("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED");
    }
  } catch {
    return fail("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED");
  }
  if (status !== "PASSED") {
    return fail("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED");
  }

  let contentDigest: PayloadDigest;
  let metadataDigest: PayloadDigest;
  try {
    contentDigest = parseScannerDigest(
      hasOwn(value, "contentDigest")
        ? readOwn(value, "contentDigest")
        : undefined,
    );
    metadataDigest = parseScannerDigest(
      hasOwn(value, "metadataDigest")
        ? readOwn(value, "metadataDigest")
        : undefined,
    );
  } catch {
    return fail("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED");
  }
  if (
    contentDigest !== expected.contentDigest ||
    metadataDigest !== expected.metadataDigest
  ) {
    return fail("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED");
  }
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function clonePreview(value: ArtifactPreview): ArtifactPreview {
  return Object.freeze({
    ...value,
    body: new Uint8Array(value.body),
    content:
      typeof value.content === "string"
        ? value.content
        : new Uint8Array(value.content),
    createdAt: cloneDate(value.createdAt),
  });
}

function prepareSelection(
  value: unknown,
  now: () => Date,
): PreparedSelection {
  if (!isPlainRecord(value)) {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID");
  }
  assertKnownFields(value);

  let projectId: ProjectId;
  try {
    projectId = parseProjectId(required(value, "projectId"));
  } catch {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", "projectId");
  }

  let artifactId: ArtifactId;
  try {
    const rawArtifactId = optional(value, "artifactId");
    artifactId = parseArtifactId(
      rawArtifactId === undefined ? randomUUID() : rawArtifactId,
    );
  } catch {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", "artifactId");
  }

  let taskId: TaskId;
  try {
    taskId = parseTaskId(required(value, "taskId"));
  } catch {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", "taskId");
  }

  let executionId: ExecutionId | undefined;
  const rawExecutionId = optional(value, "executionId");
  if (rawExecutionId !== undefined && rawExecutionId !== null) {
    try {
      executionId = parseExecutionId(rawExecutionId);
    } catch {
      return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", "executionId");
    }
  }

  const artifactKind = parseKind(required(value, "artifactKind"));
  const mediaType = parseMediaType(required(value, "mediaType"));
  const hasBody = hasOwn(value, "body");
  const hasContent = hasOwn(value, "content");
  if (hasBody === hasContent) {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", "body");
  }
  const bodyValue = hasBody
    ? readOwn(value, "body")
    : readOwn(value, "content");
  if (bodyValue === undefined) {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", "body");
  }
  const { body, content } = parseBody(bodyValue, artifactKind);

  const createdByUserId = parseIdentifier(
    required(value, "createdByUserId"),
    "createdByUserId",
  );

  let restoreGeneration: RestoreGeneration;
  try {
    const rawRestoreGeneration = optional(value, "restoreGeneration");
    restoreGeneration = parseRestoreGeneration(
      rawRestoreGeneration === undefined ? 0 : rawRestoreGeneration,
    );
  } catch {
    return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", "restoreGeneration");
  }

  const rawCreatedAt = optional(value, "createdAt");
  let createdAt: Date;
  if (rawCreatedAt === undefined) {
    try {
      createdAt = parseDate(now(), "createdAt");
    } catch {
      return fail("ARTIFACT_PREVIEW_SHARE_INPUT_INVALID", "createdAt");
    }
  } else {
    createdAt = parseDate(rawCreatedAt, "createdAt");
  }

  const rawPublicationScope = optional(value, "publicationScope");
  const publicationScope = parsePublicationScope(
    rawPublicationScope === undefined
      ? "PROJECT_READERS"
      : rawPublicationScope,
  );

  return Object.freeze({
    projectId,
    artifactId,
    taskId,
    executionId,
    artifactKind,
    mediaType,
    body,
    content,
    contentDigest: digestBody(body),
    createdByUserId,
    restoreGeneration,
    createdAt,
    publicationScope,
  });
}

function assertTransport(value: unknown): ArtifactPreviewShareTransportAdapter {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return fail("ARTIFACT_PREVIEW_SHARE_CONFIGURATION_INVALID");
  }
  try {
    const send = Reflect.get(value, "send");
    const share = Reflect.get(value, "share");
    if (typeof send !== "function" && typeof share !== "function") {
      return fail("ARTIFACT_PREVIEW_SHARE_CONFIGURATION_INVALID");
    }
  } catch {
    return fail("ARTIFACT_PREVIEW_SHARE_CONFIGURATION_INVALID");
  }
  return value as ArtifactPreviewShareTransportAdapter;
}

function readScannerAdapter(
  value: unknown,
): ArtifactPreviewShareScannerAdapter | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }
  try {
    return (
      typeof Reflect.get(value, "scan") === "function" ||
      typeof Reflect.get(value, "scanAndSend") === "function"
    )
      ? value as ArtifactPreviewShareScannerAdapter
      : undefined;
  } catch {
    return undefined;
  }
}

function hasScannerSendComposition(
  scanner: ArtifactPreviewShareScannerAdapter | undefined,
): scanner is ArtifactPreviewShareScannerAdapter & {
  scanAndSend: NonNullable<ArtifactPreviewShareScannerAdapter["scanAndSend"]>;
} {
  if (scanner === undefined) return false;
  try {
    return typeof scanner.scanAndSend === "function";
  } catch {
    return false;
  }
}

function isClock(value: unknown): value is () => Date {
  return typeof value === "function";
}

function readTransport(
  transport: ArtifactPreviewShareTransportAdapter,
  input: ArtifactPreviewShareTransportInput,
): Promise<unknown> {
  let operation: ArtifactPreviewShareTransportAdapter["send"] | undefined;
  try {
    operation =
      typeof transport.send === "function" ? transport.send : transport.share;
  } catch {
    return Promise.reject(
      new ArtifactPreviewShareError(
        "ARTIFACT_PREVIEW_SHARE_TRANSPORT_FAILED",
      ),
    );
  }
  if (operation === undefined) {
    return Promise.reject(
      new ArtifactPreviewShareError(
        "ARTIFACT_PREVIEW_SHARE_CONFIGURATION_INVALID",
      ),
    );
  }
  try {
    return Promise.resolve(operation.call(transport, input));
  } catch {
    return Promise.reject(
      new ArtifactPreviewShareError(
        "ARTIFACT_PREVIEW_SHARE_TRANSPORT_FAILED",
      ),
    );
  }
}

function readScanner(
  scanner: ArtifactPreviewShareScannerAdapter | undefined,
  input: ArtifactPreviewShareScanInput,
): Promise<unknown> {
  if (scanner === undefined) {
    return Promise.reject(
      new ArtifactPreviewShareError("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED"),
    );
  }
  let operation: ArtifactPreviewShareScannerAdapter["scan"] | undefined;
  try {
    operation = scanner.scan;
  } catch {
    return Promise.reject(
      new ArtifactPreviewShareError("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED"),
    );
  }
  if (typeof operation !== "function") {
    return Promise.reject(
      new ArtifactPreviewShareError("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED"),
    );
  }
  try {
    return Promise.resolve(operation.call(scanner, input));
  } catch {
    return Promise.reject(
      new ArtifactPreviewShareError("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED"),
    );
  }
}

function readScannerAndSend(
  scanner: ArtifactPreviewShareScannerAdapter,
  input: ArtifactPreviewShareScanInput,
  send: ArtifactPreviewShareTransportSender,
): Promise<ArtifactPreviewShareScanAndSendResult> {
  let operation: ArtifactPreviewShareScannerAdapter["scanAndSend"] | undefined;
  try {
    operation = scanner.scanAndSend;
  } catch {
    return Promise.reject(
      new ArtifactPreviewShareError("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED"),
    );
  }
  if (typeof operation !== "function") {
    return Promise.reject(
      new ArtifactPreviewShareError("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED"),
    );
  }
  try {
    return Promise.resolve(operation.call(scanner, input, send));
  } catch {
    return Promise.reject(
      new ArtifactPreviewShareError("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED"),
    );
  }
}

function previewIdFrom(value: unknown): string {
  const candidate =
    typeof value === "string"
      ? value
      : isPlainRecord(value) && hasOwn(value, "previewId")
        ? readOwn(value, "previewId")
        : undefined;
  if (candidate === undefined) {
    return fail("ARTIFACT_PREVIEW_SHARE_PREVIEW_NOT_FOUND", "previewId");
  }
  return parseIdentifier(candidate, "previewId");
}

function toTransportInput(
  preview: ArtifactPreview,
  scanned: ArtifactPreviewShareScanInput,
): ArtifactPreviewShareTransportInput {
  const current = toScanInput(preview);
  if (
    current.contentDigest !== scanned.contentDigest ||
    current.metadataDigest !== scanned.metadataDigest
  ) {
    return fail("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED");
  }
  return Object.freeze({
    previewId: current.previewId,
    projectId: current.projectId,
    artifactId: current.artifactId,
    taskId: current.taskId,
    ...(current.executionId === undefined
      ? {}
      : { executionId: current.executionId }),
    artifactKind: current.artifactKind,
    mediaType: current.mediaType,
    body: new Uint8Array(current.body),
    byteSize: current.byteSize,
    contentDigest: current.contentDigest,
    createdByUserId: current.createdByUserId,
    restoreGeneration: current.restoreGeneration,
    createdAt: cloneDate(current.createdAt),
    scanStatus: "PASSED",
    publicationScope: current.publicationScope,
    confirmed: true,
  });
}

/** Local-only Preview plus a one-shot explicit share gate. */
export class ArtifactPreviewShareBoundary {
  // The constructor fails closed before either field can be observed.
  private readonly transport!: ArtifactPreviewShareTransportAdapter;
  private readonly scanner: ArtifactPreviewShareScannerAdapter | undefined;
  private readonly now!: () => Date;
  private readonly previews = new Map<string, StoredPreview>();

  constructor(options: ArtifactPreviewShareOptions) {
    if (typeof options !== "object" || options === null) {
      return fail("ARTIFACT_PREVIEW_SHARE_CONFIGURATION_INVALID");
    }
    let rawTransport: unknown;
    let rawScanner: unknown;
    let rawClock: unknown;
    try {
      rawTransport = Reflect.get(options, "transport");
      rawScanner = Reflect.get(options, "scanner");
      rawClock = Reflect.get(options, "now");
    } catch {
      return fail("ARTIFACT_PREVIEW_SHARE_CONFIGURATION_INVALID");
    }
    this.transport = assertTransport(rawTransport);
    this.scanner = readScannerAdapter(rawScanner);
    const clock = rawClock ?? (() => new Date());
    if (!isClock(clock)) {
      return fail("ARTIFACT_PREVIEW_SHARE_CONFIGURATION_INVALID");
    }
    this.now = clock;
  }

  preview(input: ArtifactPreviewSelectionInput): ArtifactPreview {
    const prepared = prepareSelection(input, this.now);
    const preview: ArtifactPreview = Object.freeze({
      previewId: randomUUID(),
      projectId: prepared.projectId,
      artifactId: prepared.artifactId,
      taskId: prepared.taskId,
      executionId: prepared.executionId,
      artifactKind: prepared.artifactKind,
      mediaType: prepared.mediaType,
      body: new Uint8Array(prepared.body),
      content:
        typeof prepared.content === "string"
          ? prepared.content
          : new Uint8Array(prepared.content),
      byteSize: prepared.body.byteLength,
      contentDigest: prepared.contentDigest,
      createdByUserId: prepared.createdByUserId,
      restoreGeneration: prepared.restoreGeneration,
      createdAt: cloneDate(prepared.createdAt),
      publicationScope: prepared.publicationScope,
      confirmed: false,
    });
    this.previews.set(
      preview.previewId,
      Object.freeze({ preview, sending: false, sent: false }),
    );
    return clonePreview(preview);
  }

  createPreview(input: ArtifactPreviewSelectionInput): ArtifactPreview {
    return this.preview(input);
  }

  async confirm(
    previewOrId: unknown,
    confirmation: unknown = true,
  ): Promise<ArtifactPreviewShareResult> {
    if (confirmation !== true) {
      return fail("ARTIFACT_PREVIEW_SHARE_CONFIRMATION_REQUIRED");
    }
    const previewId = previewIdFrom(previewOrId);
    const stored = this.previews.get(previewId);
    if (stored === undefined) {
      return fail("ARTIFACT_PREVIEW_SHARE_PREVIEW_NOT_FOUND", "previewId");
    }
    if (stored.sent || stored.sending) {
      return fail("ARTIFACT_PREVIEW_SHARE_ALREADY_SENT", "previewId");
    }

    this.previews.set(previewId, Object.freeze({ ...stored, sending: true }));
    let scanInput: ArtifactPreviewShareScanInput;
    let response: unknown;
    let combinedTransport = false;
    let combinedTransportInvoked = false;
    try {
      scanInput = toScanInput(stored.preview);
      if (hasScannerSendComposition(this.scanner)) {
        combinedTransport = true;
        const combined = await readScannerAndSend(
          this.scanner,
          scanInput,
          (transportInput) => {
            combinedTransportInvoked = true;
            return readTransport(this.transport, transportInput);
          },
        );
        assertScanReceipt(combined.receipt, scanInput);
        if (!combinedTransportInvoked) {
          return fail("ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED");
        }
        response = combined.response;
      } else {
        const scanResult = await readScanner(this.scanner, scanInput);
        assertScanReceipt(scanResult, scanInput);
      }
    } catch (error: unknown) {
      this.previews.set(
        previewId,
        Object.freeze({ ...stored, sending: false }),
      );
      if (error instanceof ArtifactPreviewShareError) {
        throw error;
      }
      throw new ArtifactPreviewShareError(
        "ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED",
      );
    }
    if (!combinedTransport) {
      try {
        response = await readTransport(
          this.transport,
          toTransportInput(stored.preview, scanInput),
        );
      } catch (error: unknown) {
        this.previews.set(
          previewId,
          Object.freeze({ ...stored, sending: false }),
        );
        if (error instanceof ArtifactPreviewShareError) {
          throw error;
        }
        throw new ArtifactPreviewShareError(
          "ARTIFACT_PREVIEW_SHARE_TRANSPORT_FAILED",
        );
      }
    }
    this.previews.set(
      previewId,
      Object.freeze({ ...stored, sending: false, sent: true }),
    );
    return Object.freeze({ preview: clonePreview(stored.preview), response });
  }

  async confirmShare(
    previewOrId: unknown,
    confirmation: unknown = true,
  ): Promise<ArtifactPreviewShareResult> {
    return this.confirm(previewOrId, confirmation);
  }

  /** Convenience API; confirmation is still required and must be literal true. */
  async share(
    selectionOrPreview: unknown,
    confirmation: unknown,
  ): Promise<ArtifactPreviewShareResult> {
    if (confirmation !== true) {
      return fail("ARTIFACT_PREVIEW_SHARE_CONFIRMATION_REQUIRED");
    }
    const preview =
      isPlainRecord(selectionOrPreview) &&
      hasOwn(selectionOrPreview, "previewId")
        ? selectionOrPreview
        : this.preview(selectionOrPreview as ArtifactPreviewSelectionInput);
    return this.confirm(preview, true);
  }

  async sendConfirmed(
    previewOrId: unknown,
  ): Promise<ArtifactPreviewShareResult> {
    return this.confirm(previewOrId, true);
  }
}

export function createArtifactPreviewShare(
  options: ArtifactPreviewShareOptions,
): ArtifactPreviewShareBoundary {
  return new ArtifactPreviewShareBoundary(options);
}

export const createArtifactPreviewShareBoundary = createArtifactPreviewShare;
export const createLocalArtifactPreviewShare = createArtifactPreviewShare;
export { ArtifactPreviewShareBoundary as ArtifactPreviewShare };
