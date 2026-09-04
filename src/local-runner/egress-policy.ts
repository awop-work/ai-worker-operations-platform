import { classifyHostname } from "./egress-address.js";
import {
  assertEgressPinnedDestination,
  requestThroughPinnedPolicy,
  requestThroughPolicy,
  resolveAndPinDestination,
} from "./egress-connection.js";
export {
  classifyHostname,
  assertEgressPinnedDestination,
  requestThroughPinnedPolicy,
  requestThroughPolicy,
  resolveAndPinDestination,
};

/** The two egress trust boundaries are intentionally not interchangeable. */
export const EGRESS_CHANNELS = ["repository", "provider"] as const;
export type EgressChannel = (typeof EGRESS_CHANNELS)[number];

export type EgressDecision = "ALLOW" | "DENY";

export type EgressHostClass =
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

export type EgressDecisionReason =
  | "invalid-url"
  | "invalid-host"
  | "unsupported-scheme"
  | "userinfo-forbidden"
  | "explicit-allowlist"
  | "repository-default-deny"
  | "provider-not-allowlisted"
  | "dns-resolution-required"
  | "dns-resolution-failed"
  | "dns-resolution-empty"
  | "dns-resolved-address-invalid"
  | "dns-resolved-address-not-allowed";

export const EGRESS_POLICY_INPUT_INVALID_CODE =
  "EGRESS_POLICY_INPUT_INVALID" as const;
export const EGRESS_POLICY_CHANNEL_INVALID_CODE =
  "EGRESS_POLICY_CHANNEL_INVALID" as const;
export const EGRESS_POLICY_DEFAULT_DENY_REQUIRED_CODE =
  "EGRESS_POLICY_DEFAULT_DENY_REQUIRED" as const;
export const EGRESS_POLICY_ORIGIN_INVALID_CODE =
  "EGRESS_POLICY_ORIGIN_INVALID" as const;
export const EGRESS_POLICY_PURPOSE_INVALID_CODE =
  "EGRESS_POLICY_PURPOSE_INVALID" as const;
export const EGRESS_POLICY_POLICY_INVALID_CODE =
  "EGRESS_POLICY_POLICY_INVALID" as const;

export type EgressPolicyErrorCode =
  | typeof EGRESS_POLICY_INPUT_INVALID_CODE
  | typeof EGRESS_POLICY_CHANNEL_INVALID_CODE
  | typeof EGRESS_POLICY_DEFAULT_DENY_REQUIRED_CODE
  | typeof EGRESS_POLICY_ORIGIN_INVALID_CODE
  | typeof EGRESS_POLICY_PURPOSE_INVALID_CODE
  | typeof EGRESS_POLICY_POLICY_INVALID_CODE;

const ERROR_MESSAGES: Readonly<Record<EgressPolicyErrorCode, string>> = {
  [EGRESS_POLICY_INPUT_INVALID_CODE]:
    "Egress policy input is invalid.",
  [EGRESS_POLICY_CHANNEL_INVALID_CODE]:
    "Egress policy channel is invalid.",
  [EGRESS_POLICY_DEFAULT_DENY_REQUIRED_CODE]:
    "Egress policy must default to deny.",
  [EGRESS_POLICY_ORIGIN_INVALID_CODE]:
    "Egress policy origin is invalid.",
  [EGRESS_POLICY_PURPOSE_INVALID_CODE]:
    "Egress policy origin purpose is invalid.",
  [EGRESS_POLICY_POLICY_INVALID_CODE]:
    "Egress policy object is invalid.",
};

/** Errors contain only stable reason codes and never contain a URL or caller value. */
export class EgressPolicyError extends Error {
  constructor(readonly code: EgressPolicyErrorCode) {
    super(ERROR_MESSAGES[code]);
    this.name = "EgressPolicyError";
  }
}

export type EgressAllowlistEntry = Readonly<{
  origin: string;
  purpose: string;
}>;

export type EgressPolicy = Readonly<{
  channel: EgressChannel;
  defaultDecision: "DENY";
  /** Origin strings are retained as a small lookup projection for callers. */
  allowedOrigins: readonly string[];
  /** Each allowed origin carries the Runner Owner supplied use/purpose. */
  allowlist: readonly EgressAllowlistEntry[];
  /** Descendants must retain this exact policy object and its immutable rules. */
  descendantBoundary: "INHERIT_SAME_POLICY";
  inheritForDescendant: () => EgressPolicy;
  assertValid: () => void;
}>;

export type EgressPolicyOptions = Readonly<{
  channel?: unknown;
  /** Entries may be origins for compatibility or { origin, purpose } rules. */
  allowedOrigins?: readonly unknown[];
}>;

export type EgressAddressFamily = 4 | 6;

export type EgressResolvedAddress = Readonly<{
  address: string;
  family: EgressAddressFamily;
}>;

export type EgressResolverResult = readonly (EgressResolvedAddress | string)[];

/**
 * A resolver is injected so DNS answers can be controlled and tested. Its
 * result must contain every A and AAAA answer for the hostname.
 */
export type EgressResolver = (
  hostname: string,
) => Promise<EgressResolverResult> | EgressResolverResult;

export type EgressResolverInput =
  | EgressResolver
  | Readonly<{
      resolve: EgressResolver;
    }>
  | Readonly<{
      resolve4: (hostname: string) =>
        | Promise<EgressResolverResult>
        | EgressResolverResult;
      resolve6: (hostname: string) =>
        | Promise<EgressResolverResult>
        | EgressResolverResult;
    }>;

export type EgressDestinationDecision = Readonly<{
  decision: EgressDecision;
  channel: EgressChannel;
  hostClass: EgressHostClass;
  reason: EgressDecisionReason;
  origin?: string;
  purpose?: string;
}>;

/**
 * Connection metadata produced only after a DNS answer set has been
 * validated. The requester must use these addresses instead of resolving the
 * hostname again.
 */
export type EgressPinnedDestination = Readonly<{
  protocol: "http:" | "https:";
  hostname: string;
  port: number;
  path: string;
  origin: string;
  resolvedAddresses: readonly EgressResolvedAddress[];
}>;

export type EgressPinnedRequester<Response> = (
  destination: EgressPinnedDestination,
) => Promise<Response> | Response;

export type EgressResolutionOutcome = EgressDestinationDecision &
  Readonly<{
    resolvedAddresses?: readonly EgressResolvedAddress[];
    pinnedDestination?: EgressPinnedDestination;
  }>;

export type EgressRequestOutcome<Response> = EgressDestinationDecision &
  Readonly<{
    requestAttempted: boolean;
    response?: Response;
    pinnedDestination?: EgressPinnedDestination;
  }>;

const HTTP_PROTOCOLS = new Set(["http:", "https:"]);
const POLICY_INPUT_FIELDS = new Set(["channel", "allowedOrigins"]);
const ALLOWLIST_ENTRY_FIELDS = new Set(["origin", "purpose"]);
const MAX_ORIGIN_LENGTH = 2_048;
const MAX_PURPOSE_LENGTH = 256;
const DEFAULT_ORIGIN_PURPOSE = "explicit-origin";
// A private marker prevents an arbitrary frozen object from being used as a
// descendant policy or as a connection gate.
const EGRESS_POLICIES = new WeakSet<object>();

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
  if (descriptor === undefined || !("value" in descriptor)) {
    return fail(EGRESS_POLICY_INPUT_INVALID_CODE);
  }
  if (descriptor.value === undefined) {
    return fail(EGRESS_POLICY_INPUT_INVALID_CODE);
  }
  return { present: true, value: descriptor.value };
}

function normalizeOrigin(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) {
    return fail(EGRESS_POLICY_ORIGIN_INVALID_CODE);
  }
  if (
    value.length > MAX_ORIGIN_LENGTH ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return fail(EGRESS_POLICY_ORIGIN_INVALID_CODE);
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return fail(EGRESS_POLICY_ORIGIN_INVALID_CODE);
  }
  if (
    !HTTP_PROTOCOLS.has(url.protocol) ||
    url.origin === "null" ||
    url.hostname.length === 0 ||
    url.username !== "" ||
    url.password !== "" ||
    url.pathname !== "/" ||
    url.search !== "" ||
    url.hash !== "" ||
    /[*?]/u.test(url.hostname)
  ) {
    return fail(EGRESS_POLICY_ORIGIN_INVALID_CODE);
  }
  return url.origin;
}

function normalizePurpose(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_PURPOSE_LENGTH ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return fail(EGRESS_POLICY_PURPOSE_INVALID_CODE);
  }
  return value;
}

function parseAllowlistEntry(value: unknown): EgressAllowlistEntry {
  if (typeof value === "string") {
    return Object.freeze({
      origin: normalizeOrigin(value),
      purpose: DEFAULT_ORIGIN_PURPOSE,
    });
  }

  const record = readRecord(value, ALLOWLIST_ENTRY_FIELDS);
  const origin = readOptional(record, "origin");
  const purpose = readOptional(record, "purpose");
  if (!origin.present || !purpose.present) {
    return fail(EGRESS_POLICY_ORIGIN_INVALID_CODE);
  }
  return Object.freeze({
    origin: normalizeOrigin(origin.value),
    purpose: normalizePurpose(purpose.value),
  });
}

function parseAllowlist(value: unknown): readonly EgressAllowlistEntry[] {
  if (value === undefined) return Object.freeze([]);
  if (!Array.isArray(value)) return fail(EGRESS_POLICY_ORIGIN_INVALID_CODE);

  const entries = new Map<string, EgressAllowlistEntry>();
  for (const item of value) {
    const entry = parseAllowlistEntry(item);
    // The first rule owns the origin. Repeating an origin cannot widen it or
    // change its purpose after a policy has been issued.
    if (!entries.has(entry.origin)) entries.set(entry.origin, entry);
  }
  return Object.freeze([...entries.values()]);
}

function assertPolicyShape(value: EgressPolicy): void {
  if (
    value.channel !== "repository" &&
    value.channel !== "provider"
  ) {
    return fail(EGRESS_POLICY_POLICY_INVALID_CODE);
  }
  if (
    value.defaultDecision !== "DENY" ||
    value.descendantBoundary !== "INHERIT_SAME_POLICY" ||
    typeof value.inheritForDescendant !== "function" ||
    typeof value.assertValid !== "function" ||
    !Array.isArray(value.allowedOrigins) ||
    !Object.isFrozen(value.allowedOrigins) ||
    !Array.isArray(value.allowlist) ||
    !Object.isFrozen(value.allowlist)
  ) {
    return fail(EGRESS_POLICY_POLICY_INVALID_CODE);
  }

  const origins = new Set<string>();
  for (const origin of value.allowedOrigins) {
    if (typeof origin !== "string" || origins.has(origin)) {
      return fail(EGRESS_POLICY_POLICY_INVALID_CODE);
    }
    origins.add(origin);
  }

  if (origins.size !== value.allowlist.length) {
    return fail(EGRESS_POLICY_POLICY_INVALID_CODE);
  }
  for (const entry of value.allowlist) {
    if (
      !isPlainRecord(entry) ||
      !Object.isFrozen(entry) ||
      typeof entry.origin !== "string" ||
      typeof entry.purpose !== "string" ||
      !origins.has(entry.origin)
    ) {
      return fail(EGRESS_POLICY_POLICY_INVALID_CODE);
    }
  }
}

/** Validate the immutable, module-issued policy accepted by connection gates. */
export function assertEgressPolicy(
  value: unknown,
): asserts value is EgressPolicy {
  if (!isIssuedPolicy(value)) {
    return fail(EGRESS_POLICY_POLICY_INVALID_CODE);
  }
  assertPolicyShape(value);
}

function isIssuedPolicy(value: unknown): value is EgressPolicy {
  return (
    isPlainRecord(value) &&
    Object.isFrozen(value) &&
    EGRESS_POLICIES.has(value)
  );
}

/**
 * Create an immutable default-deny policy. Repository and Provider policies
 * are separate issued objects, so an allow in one channel cannot affect the
 * other channel.
 */
export function createEgressPolicy(
  options: EgressPolicyOptions = {},
): EgressPolicy {
  const input = readRecord(options, POLICY_INPUT_FIELDS);
  const channelOption = readOptional(input, "channel");
  const channelValue = channelOption.value;
  if (channelValue !== "repository" && channelValue !== "provider") {
    return fail(EGRESS_POLICY_CHANNEL_INVALID_CODE);
  }
  const channel: EgressChannel = channelValue;
  const allowedOrigins = readOptional(input, "allowedOrigins");
  const allowlist = parseAllowlist(
    allowedOrigins.present ? allowedOrigins.value : undefined,
  );
  const origins = Object.freeze(allowlist.map((entry) => entry.origin));

  const assertValid = (): void => {
    assertEgressPolicy(policy);
  };
  const inheritForDescendant = (): EgressPolicy => {
    assertEgressPolicy(policy);
    return policy;
  };

  const policy: EgressPolicy = {
    channel,
    defaultDecision: "DENY",
    allowedOrigins: origins,
    allowlist,
    descendantBoundary: "INHERIT_SAME_POLICY",
    inheritForDescendant,
    assertValid,
  };
  EGRESS_POLICIES.add(policy);
  Object.defineProperty(policy, "toJSON", {
    configurable: false,
    enumerable: false,
    value: () => ({
      channel: policy.channel,
      defaultDecision: policy.defaultDecision,
      allowedOrigins: [...policy.allowedOrigins],
      allowlist: policy.allowlist.map(({ origin, purpose }) => ({
        origin,
        purpose,
      })),
      descendantBoundary: policy.descendantBoundary,
    }),
    writable: false,
  });
  Object.freeze(policy);
  assertEgressPolicy(policy);
  return policy;
}

/** Return the exact immutable policy object for a child or grandchild. */
export function inheritEgressPolicy(value: unknown): EgressPolicy {
  assertEgressPolicy(value);
  value.assertValid();
  return value.inheritForDescendant();
}

function reasonForDeniedDestination(channel: EgressChannel):
  | "repository-default-deny"
  | "provider-not-allowlisted" {
  return channel === "repository"
    ? "repository-default-deny"
    : "provider-not-allowlisted";
}

/** Inspect a destination before a requester is permitted to connect. */
export function inspectDestination(
  rawUrl: unknown,
  policy: unknown,
): EgressDestinationDecision {
  if (isPlainRecord(policy) && policy.defaultDecision !== "DENY") {
    return fail(EGRESS_POLICY_DEFAULT_DENY_REQUIRED_CODE);
  }
  assertEgressPolicy(policy);
  policy.assertValid();

  if (typeof rawUrl !== "string" || rawUrl.length === 0) {
    return {
      decision: "DENY",
      channel: policy.channel,
      hostClass: "INVALID_HOST",
      reason: "invalid-url",
    };
  }

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return {
      decision: "DENY",
      channel: policy.channel,
      hostClass: "INVALID_HOST",
      reason: "invalid-url",
    };
  }

  const hostClass = classifyHostname(url.hostname);
  if (!HTTP_PROTOCOLS.has(url.protocol)) {
    return {
      decision: "DENY",
      channel: policy.channel,
      hostClass,
      reason: "unsupported-scheme",
    };
  }
  if (hostClass === "INVALID_HOST") {
    return {
      decision: "DENY",
      channel: policy.channel,
      hostClass,
      reason: "invalid-host",
    };
  }
  if (url.username !== "" || url.password !== "") {
    return {
      decision: "DENY",
      channel: policy.channel,
      hostClass,
      reason: "userinfo-forbidden",
    };
  }

  const origin = url.origin;
  const matchingEntry = policy.allowlist.find((entry) => entry.origin === origin);
  if (matchingEntry !== undefined) {
    if (hostClass === "DNS") {
      return {
        decision: "DENY",
        channel: policy.channel,
        hostClass,
        reason: "dns-resolution-required",
        origin,
        purpose: matchingEntry.purpose,
      };
    }
    return {
      decision: "ALLOW",
      channel: policy.channel,
      hostClass,
      reason: "explicit-allowlist",
      origin,
      purpose: matchingEntry.purpose,
    };
  }

  return {
    decision: "DENY",
    channel: policy.channel,
    hostClass,
    reason: reasonForDeniedDestination(policy.channel),
    origin,
  };
}
