#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { COORDINATOR_ID } from "./coordination-lib.js";
import {
  buildJevAssessmentState,
  isJevAssessmentKind,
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

const CLIENT_TIMEOUT_MS = 10_000;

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
    `usage: _jev-assess <ticket.md|ticket-id> <${JEV_ASSESSMENT_KINDS.join("|")}>`,
  );
}

export async function main(argv = process.argv.slice(2)): Promise<void> {
  try {
    if (process.env.AWOP_AGENT_ID !== COORDINATOR_ID) {
      throw new Error("_jev-assess is Coordinator-only");
    }

    const [ticketReference, assessment] = argv;
    if (!ticketReference || !isJevAssessmentKind(assessment)) {
      printUsage();
      process.exitCode = 1;
      return;
    }

    const runtimeRoot = resolveRuntimeRoot();
    const endpoint = readEndpoint(runtimeRoot);
    if (!endpoint) {
      console.log(
        "jev-assess: status=unavailable reason=helper-not-running; Coordinator should continue with its own judgment",
      );
      return;
    }

    const ticket = loadTicket(resolveTicketReference(ticketReference), root);
    const state = buildJevAssessmentState(
      ticket,
      dependencyStatuses(ticket.dependencies),
    );
    const request: JevAssessmentRequest = Object.freeze({
      version: 1,
      request_id: randomUUID(),
      ticket_id: ticket.id,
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
      console.log(
        `jev-assess: ticket=${ticket.id} assessment=${assessment} status=unavailable reason=${reason}; Coordinator should continue with its own judgment`,
      );
      return;
    }

    if (response.result.status === "ok") {
      console.log(
        `jev-assess: ticket=${ticket.id} assessment=${assessment} status=ok choice=${response.result.choice} confidence=${response.result.confidence.toFixed(3)} latency=${response.result.latency_ms}ms model=${response.result.model}`,
      );
    } else {
      console.log(
        `jev-assess: ticket=${ticket.id} assessment=${assessment} status=unavailable reason=${response.result.reason} latency=${response.result.latency_ms}ms; Coordinator should continue with its own judgment`,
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
