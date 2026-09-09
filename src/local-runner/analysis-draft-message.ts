import { randomUUID } from "node:crypto";

import type { MapChangeSetDraft } from "@/src/awop-protocol/map-change-set-draft-contract";
import {
  createEnvelope,
  parseRestoreGeneration,
  parseRunnerId,
  type RestoreGeneration,
  type RunnerId,
} from "@/src/awop-protocol/contracts";
import { computePayloadDigest } from "@/src/awop-protocol/operation-identity";
import type { RunnerTransportMessage } from "./transport-session.js";
import {
  ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE,
  ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE,
  ANALYZER_DRAFT_TRANSPORT_KIND,
  ANALYZER_DRAFT_TRANSPORT_OPERATION_KEY,
  ANALYZER_DRAFT_TRANSPORT_SEND_FAILED_CODE,
  AnalyzerDraftTransportError,
  type AnalyzerDraftTransportSendOptions,
  type AnalyzerDraftTransportSendPort,
  type AnalyzerDraftTransportSendResult,
} from "./analysis-draft-transport.js";
import { createAnalyzerDraftTransportPayload } from "./analysis-draft-parser.js";
import {
  assertKnownFields,
  fail,
  hasOwnDataProperty,
  isPlainRecord,
  parseOpaqueText,
  readDataProperty,
} from "./analysis-draft-input.js";

function parseSafeSessionId(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 256 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f\s]/u.test(value)
  ) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "session");
  }
  return value;
}

function parseSendOptions(value: unknown): AnalyzerDraftTransportSendOptions {
  if (value === undefined) return Object.freeze({});
  if (!isPlainRecord(value)) return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "message");
  assertKnownFields(
    value,
    ["sessionId", "restoreGeneration", "runnerId", "operationId", "resultId"],
    ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE,
  );
  return Object.freeze({
    ...(hasOwnDataProperty(value, "sessionId")
      ? { sessionId: readDataProperty(value, "sessionId") }
      : {}),
    ...(hasOwnDataProperty(value, "restoreGeneration")
      ? { restoreGeneration: readDataProperty(value, "restoreGeneration") }
      : {}),
    ...(hasOwnDataProperty(value, "runnerId")
      ? { runnerId: readDataProperty(value, "runnerId") }
      : {}),
    ...(hasOwnDataProperty(value, "operationId")
      ? { operationId: readDataProperty(value, "operationId") }
      : {}),
    ...(hasOwnDataProperty(value, "resultId")
      ? { resultId: readDataProperty(value, "resultId") }
      : {}),
  });
}

type SessionValues = Readonly<{
  sessionId: string;
  restoreGeneration: RestoreGeneration;
  runnerId: RunnerId;
}>;

function readSession(transport: AnalyzerDraftTransportSendPort): SessionValues | undefined {
  let session: unknown;
  let runnerIdFromTransport: unknown;
  try {
    session = transport.session ?? transport.currentSession;
    runnerIdFromTransport = transport.runnerId;
  } catch {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "session");
  }
  if (!isPlainRecord(session)) return undefined;
  const sessionId = parseSafeSessionId(readDataProperty(session, "sessionId"));
  const restoreGeneration = parseRestoreGeneration(
    readDataProperty(session, "restoreGeneration"),
  );
  const runnerId = parseRunnerId(readDataProperty(session, "runnerId"));
  if (
    runnerIdFromTransport !== undefined &&
    parseRunnerId(runnerIdFromTransport) !== runnerId
  ) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "session");
  }
  return Object.freeze({ sessionId, restoreGeneration, runnerId });
}

function chooseSessionValues(
  transport: AnalyzerDraftTransportSendPort,
  options: AnalyzerDraftTransportSendOptions,
): SessionValues {
  const session = readSession(transport);
  const sessionId =
    options.sessionId === undefined
      ? session?.sessionId
      : parseSafeSessionId(options.sessionId);
  const restoreGeneration =
    options.restoreGeneration === undefined
      ? session?.restoreGeneration
      : parseRestoreGeneration(options.restoreGeneration);
  const runnerId =
    options.runnerId === undefined
      ? session?.runnerId
      : parseRunnerId(options.runnerId);

  if (sessionId === undefined || restoreGeneration === undefined || runnerId === undefined) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "session");
  }
  if (
    session !== undefined &&
    (sessionId !== session.sessionId ||
      restoreGeneration !== session.restoreGeneration ||
      runnerId !== session.runnerId)
  ) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "session");
  }
  return Object.freeze({ sessionId, restoreGeneration, runnerId });
}

export function readSendMethod(
  transport: AnalyzerDraftTransportSendPort,
): (value: unknown) => unknown {
  if (
    (typeof transport !== "object" && typeof transport !== "function") ||
    transport === null
  ) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "message");
  }
  let sendResult: unknown;
  let send: unknown;
  try {
    sendResult = Reflect.get(transport, "sendResult");
    send = Reflect.get(transport, "send");
  } catch {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "message");
  }
  if (typeof sendResult === "function") return sendResult.bind(transport);
  if (typeof send === "function") return send.bind(transport);
  return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "message");
}

function makeMessage(
  payload: MapChangeSetDraft,
  session: SessionValues,
  options: AnalyzerDraftTransportSendOptions,
): Promise<RunnerTransportMessage> {
  return computePayloadDigest(payload)
    .then((payloadDigest) => {
      const operationId =
        options.operationId === undefined
          ? randomUUID()
          : parseOpaqueText(options.operationId, "message");
      const resultId =
        options.resultId === undefined
          ? randomUUID()
          : parseOpaqueText(options.resultId, "message");
      const envelope = createEnvelope({
        operationId,
        resultId,
        payloadDigest,
        restoreGeneration: session.restoreGeneration,
        runnerId: session.runnerId,
        projectId: payload.projectId,
        ...(payload.taskId === undefined ? {} : { taskId: payload.taskId }),
        payload,
      });
      return Object.freeze({
        sessionId: session.sessionId,
        kind: ANALYZER_DRAFT_TRANSPORT_KIND,
        envelope,
        scope: Object.freeze({
          projectId: payload.projectId,
          repositoryId: payload.repositoryId,
          operationKey: ANALYZER_DRAFT_TRANSPORT_OPERATION_KEY,
          record: Object.freeze({
            projectId: payload.projectId,
            repositoryId: payload.repositoryId,
            ...(payload.taskId === undefined ? {} : { taskId: payload.taskId }),
            ...(payload.baseMapVersionId === undefined
              ? {}
              : { baseMapVersionId: payload.baseMapVersionId }),
          }),
        }),
      });
    })
    .catch((error: unknown) => {
      if (error instanceof AnalyzerDraftTransportError) throw error;
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "message");
    });
}

/** Send one Draft through the existing Runner Transport send Port. */
export async function sendAnalyzerDraft(
  transport: AnalyzerDraftTransportSendPort,
  first: unknown,
  second?: unknown,
  optionsValue?: unknown,
): Promise<AnalyzerDraftTransportSendResult> {
  const payload = createAnalyzerDraftTransportPayload(first, second);
  const options = parseSendOptions(optionsValue);
  const session = chooseSessionValues(transport, options);
  const message = await makeMessage(payload, session, options);
  const send = readSendMethod(transport);
  let accepted: unknown;
  try {
    accepted = await send(message);
  } catch {
    return fail(ANALYZER_DRAFT_TRANSPORT_SEND_FAILED_CODE, "message");
  }
  return Object.freeze({ payload, message, accepted });
}

export const transmitAnalyzerDraft = sendAnalyzerDraft;
export const submitAnalyzerDraft = sendAnalyzerDraft;
