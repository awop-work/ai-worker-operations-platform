import type {
  MapChangeSetDraft,
  MapChangeSetDraftContext,
} from "@/src/control-server/analysis/change-set-draft.js";
import type { RunnerTransportMessage } from "./transport-session.js";
import {
  buildAnalyzerDraftTransportPayload,
  createAnalyzerDraftPayload,
  createAnalyzerDraftTransportPayload,
  serializeAnalyzerResultForTransport,
} from "./analysis-draft-parser.js";
import {
  readSendMethod,
  sendAnalyzerDraft,
  transmitAnalyzerDraft,
  submitAnalyzerDraft,
} from "./analysis-draft-message.js";

export const ANALYZER_DRAFT_TRANSPORT_SCHEMA_VERSION = 1 as const;
export const ANALYZER_DRAFT_TRANSPORT_KIND = "result" as const;
export const ANALYZER_DRAFT_TRANSPORT_OPERATION_KEY = "TASK_EXECUTE" as const;

export const ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE =
  "ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID" as const;
export const ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE =
  "ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION" as const;
export const ANALYZER_DRAFT_TRANSPORT_PATH_INVALID_CODE =
  "ANALYZER_DRAFT_TRANSPORT_PATH_INVALID" as const;
export const ANALYZER_DRAFT_TRANSPORT_SEND_FAILED_CODE =
  "ANALYZER_DRAFT_TRANSPORT_SEND_FAILED" as const;

export type AnalyzerDraftTransportErrorCode =
  | typeof ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE
  | typeof ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE
  | typeof ANALYZER_DRAFT_TRANSPORT_PATH_INVALID_CODE
  | typeof ANALYZER_DRAFT_TRANSPORT_SEND_FAILED_CODE;

export type AnalyzerDraftTransportField =
  | "input"
  | "analyzerResult"
  | "context"
  | "repositoryRoot"
  | "path"
  | "message"
  | "session";

const ERROR_MESSAGES: Readonly<
  Record<AnalyzerDraftTransportErrorCode, string>
> = {
  [ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE]:
    "Analyzer Draft transport input is invalid.",
  [ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE]:
    "Analyzer Draft transport allowlist was violated.",
  [ANALYZER_DRAFT_TRANSPORT_PATH_INVALID_CODE]:
    "Analyzer Draft transport path is invalid.",
  [ANALYZER_DRAFT_TRANSPORT_SEND_FAILED_CODE]:
    "Analyzer Draft transport send failed.",
};

/** Transport errors never include source, local paths, or caller values. */
export class AnalyzerDraftTransportError extends Error {
  constructor(
    readonly code: AnalyzerDraftTransportErrorCode,
    readonly field?: AnalyzerDraftTransportField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "AnalyzerDraftTransportError";
  }
}

export type AnalyzerDraftTransportContext = Readonly<
  MapChangeSetDraftContext & {
    repositoryRoot?: unknown;
  }
>;

export type AnalyzerDraftTransportSendOptions = Readonly<{
  sessionId?: unknown;
  restoreGeneration?: unknown;
  runnerId?: unknown;
  operationId?: unknown;
  resultId?: unknown;
}>;

export interface AnalyzerDraftTransportSendPort {
  sendResult?(value: unknown): unknown;
  send?(value: unknown): unknown;
  readonly session?: unknown;
  readonly currentSession?: unknown;
  readonly runnerId?: unknown;
}

export type AnalyzerDraftTransportSendResult = Readonly<{
  payload: MapChangeSetDraft;
  message: RunnerTransportMessage;
  accepted: unknown;
}>;

export {
  createAnalyzerDraftTransportPayload,
  buildAnalyzerDraftTransportPayload,
  serializeAnalyzerResultForTransport,
  createAnalyzerDraftPayload,
};
export {
  sendAnalyzerDraft,
  transmitAnalyzerDraft,
  submitAnalyzerDraft,
};

/** Object-oriented adapter for callers that keep a Runner Transport Port. */
export class AnalyzerDraftTransport {
  constructor(private readonly transport: AnalyzerDraftTransportSendPort) {
    readSendMethod(transport);
  }

  createPayload(first: unknown, second?: unknown): MapChangeSetDraft {
    return createAnalyzerDraftTransportPayload(first, second);
  }

  async send(
    first: unknown,
    second?: unknown,
    options?: unknown,
  ): Promise<AnalyzerDraftTransportSendResult> {
    return sendAnalyzerDraft(this.transport, first, second, options);
  }

  async sendDraft(
    first: unknown,
    second?: unknown,
    options?: unknown,
  ): Promise<AnalyzerDraftTransportSendResult> {
    return this.send(first, second, options);
  }
}

export const createAnalyzerDraftTransport = (
  transport: AnalyzerDraftTransportSendPort,
): AnalyzerDraftTransport => new AnalyzerDraftTransport(transport);
