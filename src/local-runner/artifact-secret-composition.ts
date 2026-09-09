import { createHash } from "node:crypto";

import {
  ArtifactSecretScannerError,
  type ArtifactSecretScannerBoundary,
  type ArtifactSecretSendable,
} from "./artifact-secret-scanner.js";
import {
  ArtifactSecretSendRetryBoundary,
  ArtifactSecretSendRetryError,
  type ArtifactSecretSendRetryOptions,
  type ArtifactSecretSendRetryResult,
} from "./artifact-secret-send-retry.js";
import type { RunnerExecutionScopeInput } from "./execution-slots-queue.js";
import {
  serializeArtifactPreviewShareScanMetadata,
  type ArtifactPreviewShareScanAndSendResult,
  type ArtifactPreviewShareScanInput,
  type ArtifactPreviewShareScanReceipt,
  type ArtifactPreviewShareTransportInput,
  type ArtifactPreviewShareTransportSender,
} from "./artifact-preview-share.js";
import {
  parseArtifactId,
  parseExecutionId,
  parsePayloadDigest,
  parseProjectId,
  parseTaskId,
  type ArtifactId,
  type PayloadDigest,
} from "@/src/awop-protocol/contracts";

export const ARTIFACT_SECRET_COMPOSITION_ERROR_CODES = [
  "ARTIFACT_SECRET_COMPOSITION_INPUT_INVALID",
  "ARTIFACT_SECRET_COMPOSITION_CONFIGURATION_INVALID",
] as const;

export type ArtifactSecretCompositionErrorCode =
  (typeof ARTIFACT_SECRET_COMPOSITION_ERROR_CODES)[number];

export type ArtifactSecretCompositionErrorField =
  | "scanner"
  | "repositoryId"
  | "input"
  | "send";

const ERROR_MESSAGES: Readonly<
  Record<ArtifactSecretCompositionErrorCode, string>
> = {
  ARTIFACT_SECRET_COMPOSITION_INPUT_INVALID:
    "Artifact Secret composition input is invalid.",
  ARTIFACT_SECRET_COMPOSITION_CONFIGURATION_INVALID:
    "Artifact Secret composition is not configured.",
};

/** Stable composition errors never include selected body or metadata values. */
export class ArtifactSecretCompositionError extends Error {
  constructor(
    readonly code: ArtifactSecretCompositionErrorCode,
    readonly field?: ArtifactSecretCompositionErrorField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ArtifactSecretCompositionError";
  }
}

export type ArtifactSecretCompositionRepositoryIdSource =
  | unknown
  | ((input: ArtifactPreviewShareScanInput) => unknown | PromiseLike<unknown>);

export type ArtifactSecretCompositionOptions = Readonly<{
  /** The C0 scanner boundary backed by the dedicated Secret Scanner Queue. */
  scanner: unknown;
  /** Repository identity is absent from the legacy manual Preview input. */
  repositoryId?: ArtifactSecretCompositionRepositoryIdSource;
  redaction?: unknown;
  maxAttempts?: unknown;
  maxScanAttempts?: unknown;
  maxSendAttempts?: unknown;
}>;

type PreviewScope = RunnerExecutionScopeInput;

type ScannerBoundary = Pick<
  ArtifactSecretScannerBoundary,
  "scanBeforeSend"
>;

const PREVIEW_OPTION_FIELDS = new Set([
  "scanner",
  "repositoryId",
  "redaction",
  "maxAttempts",
  "maxScanAttempts",
  "maxSendAttempts",
]);

function fail(
  code: ArtifactSecretCompositionErrorCode,
  field?: ArtifactSecretCompositionErrorField,
): never {
  throw new ArtifactSecretCompositionError(code, field);
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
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
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function readOption(
  options: Record<string, unknown>,
  field: string,
): unknown {
  return readOwn(options, field);
}

function assertKnownOptions(options: Record<string, unknown>): void {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(options);
  } catch {
    return fail("ARTIFACT_SECRET_COMPOSITION_CONFIGURATION_INVALID");
  }
  for (const key of keys) {
    if (typeof key !== "string" || !PREVIEW_OPTION_FIELDS.has(key)) {
      return fail("ARTIFACT_SECRET_COMPOSITION_CONFIGURATION_INVALID");
    }
    if (!hasOwn(options, key)) {
      return fail("ARTIFACT_SECRET_COMPOSITION_CONFIGURATION_INVALID");
    }
  }
}

function readScanner(value: unknown): ScannerBoundary {
  if (!isObjectRecord(value)) {
    return fail("ARTIFACT_SECRET_COMPOSITION_CONFIGURATION_INVALID", "scanner");
  }
  let operation: unknown;
  try {
    operation = Reflect.get(value, "scanBeforeSend");
  } catch {
    return fail("ARTIFACT_SECRET_COMPOSITION_CONFIGURATION_INVALID", "scanner");
  }
  if (typeof operation !== "function") {
    return fail("ARTIFACT_SECRET_COMPOSITION_CONFIGURATION_INVALID", "scanner");
  }
  return {
    scanBeforeSend: (scope, input) =>
      Reflect.apply(operation, value, [scope, input]),
  };
}

function safeOpaqueIdentifier(value: unknown): string | undefined {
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

function digestBytes(body: Uint8Array): PayloadDigest {
  try {
    return parsePayloadDigest(
      `sha256:${createHash("sha256").update(body).digest("hex")}`,
    );
  } catch {
    return fail("ARTIFACT_SECRET_COMPOSITION_INPUT_INVALID", "input");
  }
}

function digestText(value: string): PayloadDigest {
  try {
    return parsePayloadDigest(
      `sha256:${createHash("sha256").update(value).digest("hex")}`,
    );
  } catch {
    return fail("ARTIFACT_SECRET_COMPOSITION_INPUT_INVALID", "input");
  }
}

function equalBytes(left: Uint8Array, right: Uint8Array): boolean {
  if (left.byteLength !== right.byteLength) return false;
  for (let index = 0; index < left.byteLength; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
}

function parsePreviewInput(
  input: ArtifactPreviewShareScanInput,
): ArtifactPreviewShareScanInput {
  if (!isObjectRecord(input)) {
    return fail("ARTIFACT_SECRET_COMPOSITION_INPUT_INVALID", "input");
  }
  const body = readOwn(input, "body");
  if (!(body instanceof Uint8Array)) {
    return fail("ARTIFACT_SECRET_COMPOSITION_INPUT_INVALID", "input");
  }
  if (readOwn(input, "confirmed") !== true) {
    return fail("ARTIFACT_SECRET_COMPOSITION_INPUT_INVALID", "input");
  }
  let artifactId: ArtifactId;
  try {
    artifactId = parseArtifactId(readOwn(input, "artifactId"));
    parseProjectId(readOwn(input, "projectId"));
    parseTaskId(readOwn(input, "taskId"));
    const executionId = readOwn(input, "executionId");
    if (executionId !== undefined) parseExecutionId(executionId);
    parsePayloadDigest(readOwn(input, "contentDigest"));
    parsePayloadDigest(readOwn(input, "metadataDigest"));
  } catch {
    return fail("ARTIFACT_SECRET_COMPOSITION_INPUT_INVALID", "input");
  }
  const byteSize = readOwn(input, "byteSize");
  if (byteSize !== body.byteLength) {
    return fail("ARTIFACT_SECRET_COMPOSITION_INPUT_INVALID", "input");
  }
  const contentDigest = readOwn(input, "contentDigest");
  if (digestBytes(body) !== contentDigest) {
    return fail("ARTIFACT_SECRET_COMPOSITION_INPUT_INVALID", "input");
  }
  const serializedMetadata = serializeArtifactPreviewShareScanMetadata(input);
  if (digestText(serializedMetadata) !== readOwn(input, "metadataDigest")) {
    return fail("ARTIFACT_SECRET_COMPOSITION_INPUT_INVALID", "input");
  }
  return Object.freeze({
    ...input,
    artifactId,
    body: new Uint8Array(body),
  });
}

async function resolveRepositoryId(
  source: ArtifactSecretCompositionRepositoryIdSource | undefined,
  input: ArtifactPreviewShareScanInput,
): Promise<string> {
  let value: unknown;
  try {
    value =
      typeof source === "function" ? await source(input) : source;
  } catch {
    return fail(
      "ARTIFACT_SECRET_COMPOSITION_CONFIGURATION_INVALID",
      "repositoryId",
    );
  }
  const repositoryId = safeOpaqueIdentifier(value);
  if (repositoryId === undefined) {
    return fail(
      "ARTIFACT_SECRET_COMPOSITION_CONFIGURATION_INVALID",
      "repositoryId",
    );
  }
  return repositoryId;
}

async function previewScope(
  input: ArtifactPreviewShareScanInput,
  repositoryId: ArtifactSecretCompositionRepositoryIdSource | undefined,
): Promise<PreviewScope> {
  const resolvedRepositoryId = await resolveRepositoryId(repositoryId, input);
  return Object.freeze({
    projectId: input.projectId,
    repositoryId: resolvedRepositoryId,
    taskId: input.taskId,
    ...(input.executionId === undefined
      ? {}
      : { executionId: input.executionId }),
    record: Object.freeze({
      projectId: input.projectId,
      repositoryId: resolvedRepositoryId,
      taskId: input.taskId,
      ...(input.executionId === undefined
        ? {}
        : { executionId: input.executionId }),
      artifactId: input.artifactId,
    }),
  });
}

function previewReceipt(
  input: ArtifactPreviewShareScanInput,
  result: ArtifactSecretSendRetryResult,
): ArtifactPreviewShareScanReceipt {
  const status = result.sent
    ? "PASSED"
    : result.scan?.status === "DETECTED"
      ? "DETECTED"
      : "FAILED";
  return Object.freeze({
    status,
    contentDigest: input.contentDigest,
    metadataDigest: input.metadataDigest,
  });
}

function assertSendableMatchesPreview(
  input: ArtifactPreviewShareScanInput,
  metadata: string,
  sendable: ArtifactSecretSendable,
): void {
  if (
    sendable.artifactId !== input.artifactId ||
    sendable.metadata !== metadata ||
    !equalBytes(sendable.body, input.body)
  ) {
    return fail("ARTIFACT_SECRET_COMPOSITION_INPUT_INVALID", "input");
  }
}

/**
 * Composition-only adapter for manual Preview sharing and automatic Artifact
 * sends. C0 owns the queue and C2 owns bounded scan/send retry; this adapter
 * only maps their proof to the existing boundaries.
 */
export class ArtifactSecretCompositionAdapter {
  readonly #scanner!: ScannerBoundary;
  readonly #sendRetry!: ArtifactSecretSendRetryBoundary;
  readonly #repositoryId: ArtifactSecretCompositionRepositoryIdSource | undefined;

  constructor(options: ArtifactSecretCompositionOptions) {
    if (!isObjectRecord(options)) {
      return fail("ARTIFACT_SECRET_COMPOSITION_CONFIGURATION_INVALID");
    }
    assertKnownOptions(options);
    if (!hasOwn(options, "scanner")) {
      return fail(
        "ARTIFACT_SECRET_COMPOSITION_CONFIGURATION_INVALID",
        "scanner",
      );
    }
    const scanner = readScanner(readOption(options, "scanner"));
    this.#scanner = scanner;
    this.#repositoryId = hasOwn(options, "repositoryId")
      ? (readOption(options, "repositoryId") as ArtifactSecretCompositionRepositoryIdSource)
      : undefined;
    if (
      this.#repositoryId !== undefined &&
      typeof this.#repositoryId !== "function" &&
      safeOpaqueIdentifier(this.#repositoryId) === undefined
    ) {
      return fail(
        "ARTIFACT_SECRET_COMPOSITION_CONFIGURATION_INVALID",
        "repositoryId",
      );
    }

    const retryOptions: ArtifactSecretSendRetryOptions = {
      scanner: readOption(options, "scanner"),
      ...(hasOwn(options, "redaction")
        ? { redaction: readOption(options, "redaction") }
        : {}),
      ...(hasOwn(options, "maxAttempts")
        ? { maxAttempts: readOption(options, "maxAttempts") }
        : {}),
      ...(hasOwn(options, "maxScanAttempts")
        ? { maxScanAttempts: readOption(options, "maxScanAttempts") }
        : {}),
      ...(hasOwn(options, "maxSendAttempts")
        ? { maxSendAttempts: readOption(options, "maxSendAttempts") }
        : {}),
    };
    try {
      this.#sendRetry = new ArtifactSecretSendRetryBoundary(retryOptions);
    } catch (error: unknown) {
      if (
        error instanceof ArtifactSecretScannerError ||
        error instanceof ArtifactSecretSendRetryError
      ) {
        return fail(
          "ARTIFACT_SECRET_COMPOSITION_CONFIGURATION_INVALID",
          "scanner",
        );
      }
      throw error;
    }
  }

  /** Manual Preview scanner Port for callers that need scan-only behavior. */
  async scan(input: ArtifactPreviewShareScanInput): Promise<unknown> {
    const preparedInput = parsePreviewInput(input);
    const scope = await previewScope(preparedInput, this.#repositoryId);
    const result = await this.#scanner.scanBeforeSend(scope, {
      artifactId: preparedInput.artifactId,
      body: new Uint8Array(preparedInput.body),
      metadata: serializeArtifactPreviewShareScanMetadata(preparedInput),
    });
    return this.receiptFromScan(preparedInput, result);
  }

  /**
   * Manual Preview combined boundary. The transport callback is reached only
   * from C2 after C0 has produced a passed proof for the exact body/metadata.
   */
  async scanAndSend(
    input: ArtifactPreviewShareScanInput,
    send: ArtifactPreviewShareTransportSender,
  ): Promise<ArtifactPreviewShareScanAndSendResult> {
    if (typeof send !== "function") {
      return fail("ARTIFACT_SECRET_COMPOSITION_INPUT_INVALID", "send");
    }
    const preparedInput = parsePreviewInput(input);
    const metadata = serializeArtifactPreviewShareScanMetadata(preparedInput);
    const scope = await previewScope(preparedInput, this.#repositoryId);
    const result = await this.#sendRetry.sendArtifact(
      scope,
      {
        artifactId: preparedInput.artifactId,
        body: new Uint8Array(preparedInput.body),
        metadata,
      },
      async (sendable) => {
        assertSendableMatchesPreview(preparedInput, metadata, sendable);
        const transportInput: ArtifactPreviewShareTransportInput = Object.freeze({
          previewId: preparedInput.previewId,
          projectId: preparedInput.projectId,
          artifactId: preparedInput.artifactId,
          taskId: preparedInput.taskId,
          ...(preparedInput.executionId === undefined
            ? {}
            : { executionId: preparedInput.executionId }),
          artifactKind: preparedInput.artifactKind,
          mediaType: preparedInput.mediaType,
          body: new Uint8Array(sendable.body),
          byteSize: sendable.body.byteLength,
          contentDigest: preparedInput.contentDigest,
          createdByUserId: preparedInput.createdByUserId,
          restoreGeneration: preparedInput.restoreGeneration,
          createdAt: new Date(preparedInput.createdAt.getTime()),
          scanStatus: "PASSED",
          publicationScope: preparedInput.publicationScope,
          confirmed: true,
        });
        return await send(transportInput);
      },
    );
    return Object.freeze({
      receipt: previewReceipt(preparedInput, result),
      response: result.sent ? result.response : undefined,
    });
  }

  /** Automatic Artifact entry used by RunnerTransportSession. */
  sendArtifact(
    scope: RunnerExecutionScopeInput,
    input: unknown,
    send: (
      value: ArtifactSecretSendable,
    ) => unknown | PromiseLike<unknown>,
  ): Promise<ArtifactSecretSendRetryResult> {
    if (typeof send !== "function") {
      return Promise.reject(
        new ArtifactSecretCompositionError(
          "ARTIFACT_SECRET_COMPOSITION_INPUT_INVALID",
          "send",
        ),
      );
    }
    return this.#sendRetry.sendArtifact(scope, input, send);
  }

  send(
    scope: RunnerExecutionScopeInput,
    input: unknown,
    send: (
      value: ArtifactSecretSendable,
    ) => unknown | PromiseLike<unknown>,
  ): Promise<ArtifactSecretSendRetryResult> {
    return this.sendArtifact(scope, input, send);
  }

  private receiptFromScan(
    input: ArtifactPreviewShareScanInput,
    value: unknown,
  ): ArtifactPreviewShareScanReceipt {
    if (!isObjectRecord(value)) {
      return Object.freeze({
        status: "FAILED",
        contentDigest: input.contentDigest,
        metadataDigest: input.metadataDigest,
      });
    }
    const status = readOwn(value, "status");
    if (
      status !== "PASSED" &&
      status !== "DETECTED" &&
      status !== "FAILED" &&
      status !== "QUARANTINED"
    ) {
      return Object.freeze({
        status: "FAILED",
        contentDigest: input.contentDigest,
        metadataDigest: input.metadataDigest,
      });
    }
    return Object.freeze({
      status,
      contentDigest: input.contentDigest,
      metadataDigest: input.metadataDigest,
    });
  }
}

export function createArtifactSecretComposition(
  options: ArtifactSecretCompositionOptions,
): ArtifactSecretCompositionAdapter {
  return new ArtifactSecretCompositionAdapter(options);
}

export const createArtifactSecretCompositionAdapter =
  createArtifactSecretComposition;
export const createLocalArtifactSecretComposition =
  createArtifactSecretComposition;
export { ArtifactSecretCompositionAdapter as ArtifactSecretComposition };
