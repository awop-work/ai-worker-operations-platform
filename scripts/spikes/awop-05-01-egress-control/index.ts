#!/usr/bin/env node

import { createServer, get as httpGet, type Server } from "node:http";
import { isIP } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

type EgressChannel = "provider" | "repository";
type Decision = "ALLOW" | "DENY";
type HostClass =
  | "INVALID_HOST"
  | "LOCALHOST"
  | "LOOPBACK_IPV4"
  | "LINK_LOCAL_IPV4"
  | "LAN_IPV4"
  | "IPV4"
  | "LOOPBACK_IPV6"
  | "LINK_LOCAL_IPV6"
  | "LAN_IPV6"
  | "IPV6"
  | "DNS";

interface EgressPolicyOptions {
  channel?: unknown;
  allowedOrigins?: readonly unknown[];
}

interface EgressPolicy {
  readonly channel: EgressChannel;
  readonly defaultDecision: "DENY";
  readonly allowedOrigins: readonly string[];
}

interface DestinationDecision {
  decision: Decision;
  channel: EgressChannel;
  hostClass: HostClass;
  reason: string;
  origin?: string;
}

interface LocalResponse {
  statusCode: number | undefined;
  body: string;
}

interface RequestOutcome<Response> extends DestinationDecision {
  requestAttempted: boolean;
  response?: Response;
}

interface Check {
  name: string;
  status: "PASS" | "FAIL" | "RELEASE_BLOCKER";
}

interface MacosRunOutcome {
  status: "PASS" | "PASS_WITH_BLOCKERS" | "FAIL";
  platform: NodeJS.Platform;
  externalConnections: number;
  checks: Check[];
  allCoreChecksPassed: boolean;
}

interface UnsupportedRunOutcome {
  status: "RELEASE_BLOCKER";
  platform: NodeJS.Platform;
  reason: "macos-required";
  checks: Check[];
}

type EgressRunOutcome = MacosRunOutcome | UnsupportedRunOutcome;

const HTTP_PROTOCOLS = new Set(["http:", "https:"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeHostname(hostname: string): string {
  return hostname.toLowerCase().replace(/^\[/, "").replace(/\]$/, "").replace(/\.$/, "");
}

function normalizeOrigin(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new TypeError("origin-string-required");
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new TypeError("origin-url-required");
  }
  if (!HTTP_PROTOCOLS.has(url.protocol) || url.origin === "null") {
    throw new TypeError("http-origin-required");
  }
  if (url.username !== "" || url.password !== "") {
    throw new TypeError("origin-userinfo-forbidden");
  }
  return url.origin;
}

function normalizePolicy(policy: unknown): EgressPolicy {
  if (!isRecord(policy)) {
    throw new TypeError("egress-channel-required");
  }
  const channel = policy.channel;
  if (channel !== "provider" && channel !== "repository") {
    throw new TypeError("egress-channel-required");
  }
  if (policy.defaultDecision !== "DENY") {
    throw new TypeError("default-deny-required");
  }
  if (!Array.isArray(policy.allowedOrigins)) {
    throw new TypeError("origin-list-required");
  }
  const allowedOrigins = policy.allowedOrigins.map(normalizeOrigin);
  return {
    channel,
    defaultDecision: "DENY",
    allowedOrigins: [...new Set(allowedOrigins)],
  };
}

/** Create an immutable-shape policy with an explicit default deny. */
export function createEgressPolicy({ channel, allowedOrigins = [] }: EgressPolicyOptions = {}): EgressPolicy {
  const policy = normalizePolicy({
    channel,
    defaultDecision: "DENY",
    allowedOrigins,
  });
  return Object.freeze({
    ...policy,
    allowedOrigins: Object.freeze(policy.allowedOrigins),
  });
}

function parseIPv4(hostname: string): [number, number, number, number] | null {
  const octets = hostname.split(".");
  if (octets.length !== 4 || octets.some((octet) => !/^\d+$/.test(octet))) return null;
  const values = octets.map(Number);
  if (values.some((value) => value < 0 || value > 255)) return null;
  return values as [number, number, number, number];
}

/** Classify without DNS lookup so policy is decided before any connect. */
export function classifyHostname(hostname: unknown): HostClass {
  if (typeof hostname !== "string" || hostname.length === 0) return "INVALID_HOST";
  const normalized = normalizeHostname(hostname);
  if (normalized === "localhost") return "LOCALHOST";

  const ipVersion = isIP(normalized);
  if (ipVersion === 4) {
    const octets = parseIPv4(normalized);
    if (octets === null) return "INVALID_HOST";
    const [first, second] = octets;
    if (first === 127) return "LOOPBACK_IPV4";
    if (first === 169 && second === 254) return "LINK_LOCAL_IPV4";
    if (first === 10 || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168)) {
      return "LAN_IPV4";
    }
    return "IPV4";
  }
  if (ipVersion === 6) {
    if (normalized === "::1") return "LOOPBACK_IPV6";
    if (/^fe80(?::|$)/.test(normalized)) return "LINK_LOCAL_IPV6";
    if (/^f[cd][0-9a-f]{2}(?::|$)/.test(normalized)) return "LAN_IPV6";
    return "IPV6";
  }
  return "DNS";
}

/** Inspect a destination before a requester is allowed to connect. */
export function inspectDestination(rawUrl: unknown, policy: unknown): DestinationDecision {
  const normalizedPolicy = normalizePolicy(policy);
  if (typeof rawUrl !== "string" || rawUrl.length === 0) {
    return {
      decision: "DENY",
      channel: normalizedPolicy.channel,
      hostClass: "INVALID_HOST",
      reason: "invalid-url",
    };
  }

  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    return {
      decision: "DENY",
      channel: normalizedPolicy.channel,
      hostClass: "INVALID_HOST",
      reason: "invalid-url",
    };
  }
  const hostClass = classifyHostname(url.hostname);
  if (!HTTP_PROTOCOLS.has(url.protocol)) {
    return {
      decision: "DENY",
      channel: normalizedPolicy.channel,
      hostClass,
      reason: "unsupported-scheme",
    };
  }
  if (url.username !== "" || url.password !== "") {
    return {
      decision: "DENY",
      channel: normalizedPolicy.channel,
      hostClass,
      reason: "userinfo-forbidden",
    };
  }

  const allowed = normalizedPolicy.allowedOrigins.includes(url.origin);
  return {
    decision: allowed ? "ALLOW" : "DENY",
    channel: normalizedPolicy.channel,
    origin: url.origin,
    hostClass,
    reason: allowed
      ? "explicit-allowlist"
      : normalizedPolicy.channel === "repository"
        ? "repository-default-deny"
        : "provider-not-allowlisted",
  };
}

/** Invoke a requester only after the pre-connect policy returns ALLOW. */
export async function requestThroughPolicy<Response>(
  rawUrl: string,
  policy: unknown,
  requester: (url: string) => Promise<Response> | Response,
): Promise<RequestOutcome<Response>> {
  const decision = inspectDestination(rawUrl, policy);
  if (decision.decision === "DENY") {
    return { ...decision, requestAttempted: false };
  }
  if (typeof requester !== "function") {
    throw new TypeError("requester-required-for-allowed-destination");
  }
  const response = await requester(rawUrl);
  return { ...decision, requestAttempted: true, response };
}

function listenLoopback(hostname: string): Promise<Server> {
  const server = createServer((_request, response) => {
    response.end("synthetic-loopback");
  });
  return new Promise((resolveResult, reject) => {
    const onError = (error: Error) => {
      server.removeListener("listening", onListening);
      reject(error);
    };
    const onListening = () => {
      server.removeListener("error", onError);
      resolveResult(server);
    };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(0, hostname);
  });
}

function closeServer(server: Server | undefined): Promise<void> {
  if (!server?.listening) return Promise.resolve();
  return new Promise<void>((resolveResult) => server.close(() => resolveResult()));
}

function requestLocal(rawUrl: string): Promise<LocalResponse> {
  return new Promise<LocalResponse>((resolveResult, reject) => {
    const request = httpGet(rawUrl, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk: string) => {
        body += chunk;
      });
      response.on("end", () => resolveResult({ statusCode: response.statusCode, body }));
    });
    request.on("error", reject);
  });
}

function check(name: string, passed: boolean, status: "PASS" | "RELEASE_BLOCKER" = "PASS"): Check {
  return { name, status: passed ? status : "FAIL" };
}

function hasStatus(checks: readonly Check[], name: string, status: Check["status"]): boolean {
  return checks.some((item) => item.name === name && item.status === status);
}

function buildOutcome(checks: Check[]): MacosRunOutcome {
  const hasFailure = checks.some((item) => item.status === "FAIL");
  const hasBlocker = checks.some((item) => item.status === "RELEASE_BLOCKER");
  return {
    status: hasFailure ? "FAIL" : hasBlocker ? "PASS_WITH_BLOCKERS" : "PASS",
    platform: process.platform,
    externalConnections: 0,
    checks,
    allCoreChecksPassed: hasStatus(checks, "repository-default-deny-host-classes", "PASS")
      && hasStatus(checks, "provider-repository-allowlist-separation", "PASS")
      && hasStatus(checks, "dns-name-pre-connect-deny", "PASS")
      && hasStatus(checks, "lan-and-link-local-pre-connect-deny", "PASS")
      && hasStatus(checks, "ipv4-loopback-synthetic-probe", "PASS"),
  };
}

/** Run only synthetic pre-connect checks and loopback requests. */
export async function runEgressSpike(): Promise<EgressRunOutcome> {
  if (process.platform !== "darwin") {
    return {
      status: "RELEASE_BLOCKER",
      platform: process.platform,
      reason: "macos-required",
      checks: [],
    };
  }

  const repositoryPolicy = createEgressPolicy({ channel: "repository" });
  const providerPolicy = createEgressPolicy({
    channel: "provider",
    allowedOrigins: ["https://provider.invalid"],
  });
  const checks: Check[] = [];
  const defaultDeniedDestinations = [
    "https://not-allowed.invalid",
    "http://127.0.0.1:80",
    "http://[::1]:80",
    "http://localhost:80",
    "http://10.0.0.1",
    "http://169.254.169.254",
    "https://provider.invalid",
  ];

  checks.push(
    check(
      "repository-default-deny-host-classes",
      defaultDeniedDestinations.every((destination) => inspectDestination(destination, repositoryPolicy).decision === "DENY"),
    ),
  );
  checks.push(
    check(
      "provider-repository-allowlist-separation",
      inspectDestination("https://provider.invalid/health", providerPolicy).decision === "ALLOW"
        && inspectDestination("https://provider.invalid/health", repositoryPolicy).decision === "DENY",
    ),
  );
  checks.push(
    check(
      "dns-name-pre-connect-deny",
      inspectDestination("https://repo.example.invalid", repositoryPolicy).hostClass === "DNS"
        && inspectDestination("https://repo.example.invalid", repositoryPolicy).decision === "DENY",
    ),
  );
  checks.push(
    check(
      "lan-and-link-local-pre-connect-deny",
      inspectDestination("http://192.168.1.10", repositoryPolicy).hostClass === "LAN_IPV4"
        && inspectDestination("http://169.254.169.254", repositoryPolicy).hostClass === "LINK_LOCAL_IPV4",
    ),
  );

  let ipv4Server: Server | undefined;
  try {
    ipv4Server = await listenLoopback("127.0.0.1");
  } catch {
    checks.push({ name: "ipv4-loopback-synthetic-probe", status: "RELEASE_BLOCKER" });
  }

  if (ipv4Server) {
    try {
    const address = ipv4Server.address();
    if (typeof address !== "object" || address === null || typeof address.port !== "number") {
      checks.push({ name: "ipv4-loopback-synthetic-probe", status: "RELEASE_BLOCKER" });
    } else {
      const allowedOrigin = `http://127.0.0.1:${address.port}`;
      const loopbackPolicy = createEgressPolicy({ channel: "repository", allowedOrigins: [allowedOrigin] });
      let localRequestCount = 0;
      const allowedResponse = await requestThroughPolicy(`${allowedOrigin}/health`, loopbackPolicy, async (url: string) => {
        localRequestCount += 1;
        return requestLocal(url);
      });
      const deniedAlias = await requestThroughPolicy(`http://localhost:${address.port}/health`, loopbackPolicy, async () => {
        localRequestCount += 1;
        return { statusCode: 599, body: "unexpected" };
      });
      checks.push(
        check(
          "ipv4-loopback-synthetic-probe",
          allowedResponse.decision === "ALLOW"
            && allowedResponse.requestAttempted
            && allowedResponse.response?.statusCode === 200
            && allowedResponse.response?.body === "synthetic-loopback"
            && deniedAlias.decision === "DENY"
            && !deniedAlias.requestAttempted
            && localRequestCount === 1,
        ),
      );
    }
  } catch {
    checks.push({ name: "ipv4-loopback-synthetic-probe", status: "FAIL" });
  } finally {
      await closeServer(ipv4Server);
    }
  }

  let ipv6Server: Server | undefined;
  try {
    ipv6Server = await listenLoopback("::1");
    const address = ipv6Server.address();
    const available = typeof address === "object" && address !== null && typeof address.port === "number";
    checks.push({ name: "ipv6-loopback-synthetic-probe", status: available ? "PASS" : "RELEASE_BLOCKER" });
  } catch {
    checks.push({ name: "ipv6-loopback-synthetic-probe", status: "RELEASE_BLOCKER" });
  } finally {
    await closeServer(ipv6Server);
  }

  return buildOutcome(checks);
}

async function main() {
  const result = await runEgressSpike();
  process.stdout.write(`${JSON.stringify(result)}\n`);
  process.exitCode = result.status === "FAIL" ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main().catch(() => {
    process.stdout.write('{"status":"RELEASE_BLOCKER","reason":"unexpected-probe-failure"}\n');
    process.exitCode = 1;
  });
}
