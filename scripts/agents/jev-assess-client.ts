#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { COORDINATOR_ID } from "./coordination-lib.js";
import {
  buildJevAssessmentState,
  isJevAssessmentKind,
  isJevEvidenceKind,
  validateJevEvidenceState,
  JEV_ASSESSMENT_KINDS,
  type JevAssessmentHelperEndpoint,
  type JevAssessmentRequest,
  type JevAssessmentResponse,
} from "./jev-assessment.js";
import {
  findTicketPathById,
  loadTicket,
  type TicketStatus,
} from "./ticket.js";

// Covers the helper's worst-case 3 x 10s TypeSafe attempts and bounded backoff.
const CLIENT_TIMEOUT_MS = 35_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function resolveRepositoryRoot(
  startDir = dirname(fileURLToPath(import.meta.url)),
): string {
  let candidate = resolve(startDir);
  while (true) {
    if (
      existsSync(join(candidate, "package.json")) &&
      existsSync(join(candidate, "scripts", "agents"))
    ) {
      return candidate;
    }
    const parent = dirname(candidate);
    if (parent === candidate) {
      throw new Error("repository root could not be resolved");
    }
    candidate = parent;
  }
}

const root = resolveRepositoryRoot();

function resolveRuntimeRoot(configured = process.env.AWOP_RUNTIME_ROOT): string {
  const value = String(configured ?? "").trim();
  if (!value) return join(root, "implementation-tasks/runtime");
  return isAbsolute(value) ? resolve(value) : resolve(root, value);
}

// Invocation records distinguish "never called", "helper unavailable", and
// "Jev called but unavailable". Do not include raw evidence or API credentials.
type JevInvocationRecord = Readonly<{
  request_id: string;
  assessment: string;
  started_at: string;
  finished_at: string;
  ticket_id?: string;
  status: "helper-unavailable" | "client-error" | "jev-error" | "ok";
  reason?: string;
  result_artifact?: string;
  jev_attempts?: number;
}>;

function recordInvocation(runtimeRoot: string, record: JevInvocationRecord): void {
  try {
    const directory = join(runtimeRoot, "jev-assess", "invocations");
    mkdirSync(directory, { recursive: true });
    const path = join(directory, `${record.request_id}.json`);
    const temporary = `${path}.${process.pid}.tmp`;
    writeFileSync(temporary, `${JSON.stringify(record, null, 2)}\n`, "utf8");
    renameSync(temporary, path);
  } catch {
    console.warn("jev-assess: invocation telemetry could not be written");
  }
}

function endpointPath(runtimeRoot: string): string {
  return join(runtimeRoot, "jev-assess", "helper.json");
}

function readEndpoint(runtimeRoot: string): JevAssessmentHelperEndpoint | null {
  const path = endpointPath(runtimeRoot);
  if (!existsSync(path)) return null;
  try {
    const value: unknown = JSON.parse(readFileSync(path, "utf8"));
    if (
      !isRecord(value) ||
      value.version !== 1 ||
      !Number.isInteger(value.pid) ||
      value.host !== "127.0.0.1" ||
      !Number.isInteger(value.port) ||
      typeof value.token !== "string" ||
      !value.token
    ) {
      return null;
    }
    return value as unknown as JevAssessmentHelperEndpoint;
  } catch {
    return null;
  }
}

function resolveTicketReference(value: string): string {
  if (/^AWOP-[A-Za-z0-9-]+$/u.test(value)) {
    const found = findTicketPathById(value, root);
    if (!found) throw new Error(`unknown formal Ticket: ${value}`);
    return found;
  }
  return value;
}

function dependencyStatuses(
  dependencyIds: readonly string[],
): Readonly<Record<string, TicketStatus | "MISSING">> {
  return Object.freeze(
    Object.fromEntries(
      dependencyIds.map((dependencyId) => {
        const path = findTicketPathById(dependencyId, root);
        if (!path) return [dependencyId, "MISSING"] as const;
        return [dependencyId, loadTicket(path, root).status] as const;
      }),
    ),
  );
}

function parseResponse(value: unknown): JevAssessmentResponse {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    typeof value.request_id !== "string" ||
    typeof value.ticket_id !== "string" ||
    !isJevAssessmentKind(value.assessment) ||
    !isRecord(value.result) ||
    typeof value.result.status !== "string" ||
    typeof value.artifact !== "string"
  ) {
    throw new Error("Jev helper returned an invalid response");
  }
  return value as unknown as JevAssessmentResponse;
}

async function requestAssessment(
  endpoint: JevAssessmentHelperEndpoint,
  request: JevAssessmentRequest,
): Promise<JevAssessmentResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
  try {
    const response = await fetch(
      `http://${endpoint.host}:${endpoint.port}/assess`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-AWOP-Jev-Token": endpoint.token,
        },
        body: JSON.stringify(request),
        signal: controller.signal,
      },
    );
    const body: unknown = await response.json();
    if (!response.ok) {
      const detail =
        isRecord(body) && typeof body.error === "string"
          ? body.error
          : `HTTP ${response.status}`;
      throw new Error(`Jev helper request failed: ${detail}`);
    }
    return parseResponse(body);
  } finally {
    clearTimeout(timer);
  }
}

function printUsage(): void {
  console.log(
    `usage: _jev-assess <ticket.md|ticket-id|evidence.json> <${JEV_ASSESSMENT_KINDS.join("|")}>; _jev-outcome <artifact> <final-choice>`,
  );
}

async function recordCoordinatorOutcome(
  endpoint: JevAssessmentHelperEndpoint,
  artifact: string,
  finalChoice: string,
): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
  try {
    const response = await fetch(`http://${endpoint.host}:${endpoint.port}/outcome`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-AWOP-Jev-Token": endpoint.token,
      },
      body: JSON.stringify({ artifact, final_choice: finalChoice }),
      signal: controller.signal,
    });
    const result: unknown = await response.json();
    if (!response.ok) {
      throw new Error(
        isRecord(result) && typeof result.error === "string"
          ? result.error
          : `outcome HTTP ${response.status}`,
      );
    }
    console.log(`jev-outcome: recorded artifact=${artifact} final_choice=${finalChoice}`);
  } finally {
    clearTimeout(timer);
  }
}

function loadEvidenceFile(path: string): ReturnType<typeof validateJevEvidenceState> {
  const absolute = resolve(root, path);
  // Context must be deliberately prepared in this specification repository,
  // rather than reading arbitrary files from the host filesystem.
  if (!absolute.startsWith(root + "/") || !absolute.endsWith(".json")) {
    throw new Error("evidence JSON must be within the specification repository");
  }
  return validateJevEvidenceState(JSON.parse(readFileSync(absolute, "utf8")) as unknown);
}

export async function main(argv = process.argv.slice(2)): Promise<void> {
  try {
    if (process.env.AWOP_AGENT_ID !== COORDINATOR_ID) {
      throw new Error("_jev-assess is Coordinator-only");
    }

    if (argv[0] === "--outcome") {
      const [artifact, finalChoice] = argv.slice(1);
      if (!artifact || !finalChoice || argv.length !== 3) {
        printUsage();
        process.exitCode = 1;
        return;
      }
      const endpoint = readEndpoint(resolveRuntimeRoot());
      if (!endpoint) {
        console.log("jev-outcome: status=unavailable reason=helper-not-running");
        return;
      }
      await recordCoordinatorOutcome(endpoint, artifact, finalChoice);
      return;
    }

    const [ticketReference, assessment] = argv;
    if (!ticketReference || !isJevAssessmentKind(assessment) || argv.length !== 2) {
      printUsage();
      process.exitCode = 1;
      return;
    }

    const runtimeRoot = resolveRuntimeRoot();
    const requestId = randomUUID();
    const startedAt = new Date().toISOString();
    const finish = (
      status: JevInvocationRecord["status"],
      reason?: string,
      ticketId?: string,
      response?: JevAssessmentResponse,
    ): void => {
      recordInvocation(runtimeRoot, {
        request_id: requestId,
        assessment,
        started_at: startedAt,
        finished_at: new Date().toISOString(),
        ...(ticketId ? { ticket_id: ticketId } : {}),
        status,
        ...(reason ? { reason } : {}),
        ...(response ? {
          result_artifact: response.artifact,
          jev_attempts: response.result.attempts ?? 1,
        } : {}),
      });
    };

    const endpoint = readEndpoint(runtimeRoot);
    if (!endpoint) {
      finish("helper-unavailable", "helper-not-running");
      console.log(
        "jev-assess: status=unavailable reason=helper-not-running; Coordinator should continue with its own judgment",
      );
      return;
    }

    let ticketId: string;
    let state: JevAssessmentRequest["state"];
    try {
      state = isJevEvidenceKind(assessment)
        ? loadEvidenceFile(ticketReference)
        : (() => {
            if (ticketReference.endsWith(".json")) {
              throw new Error("Ticket assessment requires a formal Ticket, not evidence JSON");
            }
            const ticket = loadTicket(resolveTicketReference(ticketReference), root);
            return buildJevAssessmentState(ticket, dependencyStatuses(ticket.dependencies));
          })();
      ticketId = state.ticket_id;
    } catch (error: unknown) {
      finish("client-error", "invalid-input");
      throw error;
    }

    const request: JevAssessmentRequest = Object.freeze({
      version: 1,
      request_id: requestId,
      ticket_id: ticketId,
      assessment,
      state,
    });

    let response: JevAssessmentResponse;
    try {
      response = await requestAssessment(endpoint, request);
    } catch (error: unknown) {
      const reason =
        error instanceof Error && error.name === "AbortError"
          ? "helper-timeout"
          : "helper-unavailable";
      finish("helper-unavailable", reason, ticketId);
      console.log(
        `jev-assess: ticket=${ticketId} assessment=${assessment} status=unavailable reason=${reason}; Coordinator should continue with its own judgment`,
      );
      return;
    }

    if (response.result.status === "ok") {
      finish("ok", undefined, ticketId, response);
      console.log(
        `jev-assess: ticket=${ticketId} assessment=${assessment} status=ok choice=${response.result.choice} confidence=${response.result.confidence.toFixed(3)} latency=${response.result.latency_ms}ms model=${response.result.model} attempts=${response.result.attempts ?? 1}`,
      );
    } else {
      finish("jev-error", response.result.reason, ticketId, response);
      console.log(
        `jev-assess: ticket=${ticketId} assessment=${assessment} status=unavailable reason=${response.result.reason}${response.result.network_code ? ` network=${response.result.network_code}` : ""} attempts=${response.result.attempts ?? 1} latency=${response.result.latency_ms}ms; Coordinator should continue with its own judgment`,
      );
    }
    console.log(`artifact=${response.artifact}`);
  } catch (error: unknown) {
    console.error(
      `ERROR: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  void main();
}
