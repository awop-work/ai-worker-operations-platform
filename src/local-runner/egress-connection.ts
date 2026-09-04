import { isIP } from "node:net";

import type {
  EgressAddressFamily,
  EgressPinnedDestination,
  EgressPinnedRequester,
  EgressRequestOutcome,
  EgressResolutionOutcome,
  EgressResolvedAddress,
  EgressPolicyErrorCode,
} from "./egress-policy.js";
import {
  EGRESS_POLICY_INPUT_INVALID_CODE,
  EGRESS_POLICY_POLICY_INVALID_CODE,
  EgressPolicyError,
  inspectDestination,
} from "./egress-policy.js";
import {
  literalResolvedAddress,
  normalizeHostname,
  normalizeResolvedAddresses,
} from "./egress-address.js";

const RESOLVER_FIELDS = new Set(["resolve", "resolve4", "resolve6"]);
const EGRESS_PINNED_DESTINATIONS = new WeakSet<object>();

function fail(code: EgressPolicyErrorCode): never {
  throw new EgressPolicyError(code);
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

function readRecord(
  value: unknown,
  allowedFields: ReadonlySet<string>,
): Record<string, unknown> {
  if (!isPlainRecord(value)) return fail(EGRESS_POLICY_INPUT_INVALID_CODE);
  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    return fail(EGRESS_POLICY_INPUT_INVALID_CODE);
  }
  for (const field of fields) {
    if (typeof field !== "string" || !allowedFields.has(field)) {
      return fail(EGRESS_POLICY_INPUT_INVALID_CODE);
    }
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return fail(EGRESS_POLICY_INPUT_INVALID_CODE);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail(EGRESS_POLICY_INPUT_INVALID_CODE);
    }
  }
  return value;
}

function readOptional(
  record: Record<string, unknown>,
  field: string,
): { present: boolean; value?: unknown } {
  let present: boolean;
  try {
    present = Object.prototype.hasOwnProperty.call(record, field);
  } catch {
    return fail(EGRESS_POLICY_INPUT_INVALID_CODE);
  }
  if (!present) return { present: false };
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(record, field);
  } catch {
    return fail(EGRESS_POLICY_INPUT_INVALID_CODE);
  }
  if (descriptor === undefined || !("value" in descriptor) || descriptor.value === undefined) {
    return fail(EGRESS_POLICY_INPUT_INVALID_CODE);
  }
  return { present: true, value: descriptor.value };
}

type ResolverMethod = (hostname: string) => unknown;

type ResolverAnswer = Readonly<{
  value: unknown;
  expectedFamily?: EgressAddressFamily;
}>;

function isResolverMethod(value: unknown): value is ResolverMethod {
  return typeof value === "function";
}

function isNoRecordsResolverError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  try {
    const descriptor = Object.getOwnPropertyDescriptor(error, "code");
    return (
      descriptor !== undefined &&
      "value" in descriptor &&
      (descriptor.value === "ENODATA" || descriptor.value === "ENOTFOUND")
    );
  } catch {
    return false;
  }
}

async function callResolverMethod(
  method: ResolverMethod,
  hostname: string,
): Promise<unknown> {
  try {
    return await method(hostname);
  } catch (error: unknown) {
    if (isNoRecordsResolverError(error)) return [];
    throw error;
  }
}

async function invokeResolver(
  resolver: unknown,
  hostname: string,
): Promise<readonly ResolverAnswer[]> {
  if (isResolverMethod(resolver)) {
    return [{ value: await callResolverMethod(resolver, hostname) }];
  }
  if (!isPlainRecord(resolver)) throw new TypeError("resolver-invalid");

  const record = readRecord(resolver, RESOLVER_FIELDS);
  const combined = readOptional(record, "resolve");
  const resolve4 = readOptional(record, "resolve4");
  const resolve6 = readOptional(record, "resolve6");

  if (combined.present) {
    if (resolve4.present || resolve6.present || !isResolverMethod(combined.value)) {
      throw new TypeError("resolver-invalid");
    }
    return [{ value: await callResolverMethod(combined.value, hostname) }];
  }

  if (
    !resolve4.present ||
    !resolve6.present ||
    !isResolverMethod(resolve4.value) ||
    !isResolverMethod(resolve6.value)
  ) {
    throw new TypeError("resolver-invalid");
  }

  const [ipv4, ipv6] = await Promise.all([
    callResolverMethod(resolve4.value, hostname),
    callResolverMethod(resolve6.value, hostname),
  ]);
  return [
    { value: ipv4, expectedFamily: 4 },
    { value: ipv6, expectedFamily: 6 },
  ];
}

function normalizeResolverAnswers(
  answers: readonly ResolverAnswer[],
):
  | Readonly<{ status: "VALID"; addresses: readonly EgressResolvedAddress[] }>
  | Readonly<{ status: "EMPTY" | "INVALID" | "NOT_ALLOWED" }> {
  const addresses = new Map<string, EgressResolvedAddress>();
  for (const answer of answers) {
    const normalized = normalizeResolvedAddresses(
      answer.value,
      answer.expectedFamily,
    );
    if (normalized.status === "INVALID") return normalized;
    if (normalized.status === "NOT_ALLOWED") return normalized;
    if (normalized.status === "VALID") {
      for (const address of normalized.addresses) {
        const key = `${address.family}:${address.address}`;
        if (!addresses.has(key)) addresses.set(key, address);
      }
    }
  }
  if (addresses.size === 0) return { status: "EMPTY" };
  return {
    status: "VALID",
    addresses: Object.freeze([...addresses.values()]),
  };
}

function createPinnedDestination(
  url: URL,
  addresses: readonly EgressResolvedAddress[],
): EgressPinnedDestination {
  const protocol = url.protocol === "https:" ? "https:" : "http:";
  const port = url.port === ""
    ? protocol === "https:"
      ? 443
      : 80
    : Number(url.port);
  const destination = {
    protocol,
    hostname: normalizeHostname(url.hostname),
    port,
    path: `${url.pathname}${url.search}`,
    origin: url.origin,
    resolvedAddresses: addresses,
  } satisfies EgressPinnedDestination;
  EGRESS_PINNED_DESTINATIONS.add(destination);
  Object.freeze(destination);
  assertEgressPinnedDestination(destination);
  return destination;
}

/** Validate the immutable connection target produced by this module. */
export function assertEgressPinnedDestination(
  value: unknown,
): asserts value is EgressPinnedDestination {
  if (
    !isPlainRecord(value) ||
    !Object.isFrozen(value) ||
    !EGRESS_PINNED_DESTINATIONS.has(value) ||
    (value.protocol !== "http:" && value.protocol !== "https:") ||
    typeof value.hostname !== "string" ||
    typeof value.port !== "number" ||
    !Number.isInteger(value.port) ||
    value.port < 1 ||
    value.port > 65_535 ||
    typeof value.path !== "string" ||
    !value.path.startsWith("/") ||
    typeof value.origin !== "string" ||
    !Array.isArray(value.resolvedAddresses) ||
    !Object.isFrozen(value.resolvedAddresses) ||
    value.resolvedAddresses.length === 0
  ) {
    return fail(EGRESS_POLICY_POLICY_INVALID_CODE);
  }

  for (const address of value.resolvedAddresses) {
    if (
      !isPlainRecord(address) ||
      !Object.isFrozen(address) ||
      typeof address.address !== "string" ||
      (address.family !== 4 && address.family !== 6) ||
      isIP(address.address) !== address.family
    ) {
      return fail(EGRESS_POLICY_POLICY_INVALID_CODE);
    }
  }
}

/**
 * Resolve and pin an allowlisted DNS origin before the connection callback is
 * reached. The injected resolver is called once; its complete A/AAAA answer
 * set is the only address set exposed to the requester.
 */
export async function resolveAndPinDestination(
  rawUrl: unknown,
  policy: unknown,
  resolver: unknown,
): Promise<EgressResolutionOutcome> {
  const decision = inspectDestination(rawUrl, policy);
  if (
    decision.decision === "DENY" &&
    decision.reason !== "dns-resolution-required"
  ) {
    return decision;
  }
  if (typeof rawUrl !== "string") return decision;

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return decision;
  }

  if (decision.hostClass !== "DNS") {
    const literal = literalResolvedAddress(url.hostname);
    if (literal === null) {
      return {
        ...decision,
        decision: "DENY",
        reason: "dns-resolution-required",
      };
    }
    const addresses = Object.freeze([literal]);
    const pinnedDestination = createPinnedDestination(url, addresses);
    return {
      ...decision,
      resolvedAddresses: addresses,
      pinnedDestination,
    };
  }

  if (resolver === undefined) return decision;

  let answers: readonly ResolverAnswer[];
  try {
    answers = await invokeResolver(
      resolver,
      normalizeHostname(url.hostname),
    );
  } catch {
    return {
      ...decision,
      decision: "DENY",
      reason: "dns-resolution-failed",
    };
  }

  const normalized = normalizeResolverAnswers(answers);
  if (normalized.status !== "VALID") {
    const reason = normalized.status === "EMPTY"
      ? "dns-resolution-empty"
      : normalized.status === "NOT_ALLOWED"
        ? "dns-resolved-address-not-allowed"
        : "dns-resolved-address-invalid";
    return {
      ...decision,
      decision: "DENY",
      reason,
    };
  }

  const pinnedDestination = createPinnedDestination(url, normalized.addresses);
  return {
    ...decision,
    decision: "ALLOW",
    reason: "explicit-allowlist",
    resolvedAddresses: normalized.addresses,
    pinnedDestination,
  };
}

/** Request only through the validated, immutable connection target. */
export async function requestThroughPinnedPolicy<Response>(
  rawUrl: unknown,
  policy: unknown,
  resolver: unknown,
  requester: EgressPinnedRequester<Response>,
): Promise<EgressRequestOutcome<Response>> {
  const resolution = await resolveAndPinDestination(rawUrl, policy, resolver);
  if (resolution.decision === "DENY") {
    return { ...resolution, requestAttempted: false };
  }
  if (resolution.pinnedDestination === undefined) {
    return fail(EGRESS_POLICY_POLICY_INVALID_CODE);
  }
  if (typeof requester !== "function") {
    throw new TypeError("requester-required-for-allowed-destination");
  }
  assertEgressPinnedDestination(resolution.pinnedDestination);
  const response = await requester(resolution.pinnedDestination);
  return {
    ...resolution,
    requestAttempted: true,
    response,
    pinnedDestination: resolution.pinnedDestination,
  };
}

/**
 * The requester is the only application-level connection seam. A DENY result
 * returns before the callback is inspected or invoked, so denied destinations
 * cannot cause a pre-connect request through this boundary. DNS destinations
 * require requestThroughPinnedPolicy so the requester cannot silently resolve
 * the hostname again.
 */
export async function requestThroughPolicy<Response>(
  rawUrl: unknown,
  policy: unknown,
  requester: (url: string) => Promise<Response> | Response,
): Promise<EgressRequestOutcome<Response>> {
  const decision = inspectDestination(rawUrl, policy);
  if (decision.decision === "DENY") {
    return { ...decision, requestAttempted: false };
  }
  if (typeof requester !== "function") {
    throw new TypeError("requester-required-for-allowed-destination");
  }
  if (typeof rawUrl !== "string") {
    return fail(EGRESS_POLICY_INPUT_INVALID_CODE);
  }
  const response = await requester(rawUrl);
  return { ...decision, requestAttempted: true, response };
}
