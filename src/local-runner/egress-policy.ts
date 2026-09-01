import { isIP } from "node:net";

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
  | "provider-not-allowlisted";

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

export type EgressDestinationDecision = Readonly<{
  decision: EgressDecision;
  channel: EgressChannel;
  hostClass: EgressHostClass;
  reason: EgressDecisionReason;
  origin?: string;
  purpose?: string;
}>;

export type EgressRequestOutcome<Response> = EgressDestinationDecision &
  Readonly<{
    requestAttempted: boolean;
    response?: Response;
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

function normalizeHostname(hostname: string): string {
  let normalized = hostname;
  if (normalized.startsWith("[") || normalized.endsWith("]")) {
    if (!(normalized.startsWith("[") && normalized.endsWith("]"))) {
      return "";
    }
    normalized = normalized.slice(1, -1);
  }
  if (normalized.endsWith(".")) normalized = normalized.slice(0, -1);
  return normalized.toLowerCase();
}

function parseIPv4(hostname: string): readonly [number, number, number, number] | null {
  const octets = hostname.split(".");
  if (octets.length !== 4 || octets.some((octet) => !/^\d+$/.test(octet))) {
    return null;
  }
  const values = octets.map(Number);
  if (values.some((value) => !Number.isInteger(value) || value < 0 || value > 255)) {
    return null;
  }
  return [values[0], values[1], values[2], values[3]];
}

function classifyIPv4(octets: readonly [number, number, number, number]): EgressHostClass {
  const [first, second] = octets;
  if (first === 127) return "LOOPBACK_IPV4";
  if (first === 169 && second === 254) return "LINK_LOCAL_IPV4";
  if (
    first === 10 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168)
  ) {
    return "LAN_IPV4";
  }
  return "IPV4";
}

function parseIPv6Part(part: string): readonly number[] | null {
  if (part.includes(".")) {
    const octets = parseIPv4(part);
    if (octets === null) return null;
    return [
      (octets[0] << 8) | octets[1],
      (octets[2] << 8) | octets[3],
    ];
  }
  if (!/^[0-9a-f]{1,4}$/i.test(part)) return null;
  return [Number.parseInt(part, 16)];
}

function parseIPv6(hostname: string): Uint8Array | null {
  if (hostname.includes("%")) return null;

  const compressionIndex = hostname.indexOf("::");
  if (
    compressionIndex !== -1 &&
    hostname.indexOf("::", compressionIndex + 2) !== -1
  ) {
    return null;
  }

  const hasCompression = compressionIndex !== -1;
  const leftText = hasCompression
    ? hostname.slice(0, compressionIndex)
    : hostname;
  const rightText = hasCompression
    ? hostname.slice(compressionIndex + 2)
    : "";
  const leftParts = leftText.length === 0 ? [] : leftText.split(":");
  const rightParts = rightText.length === 0 ? [] : rightText.split(":");
  const values: number[] = [];

  for (const part of leftParts) {
    const parsed = parseIPv6Part(part);
    if (parsed === null) return null;
    values.push(...parsed);
  }

  const rightValues: number[] = [];
  for (const part of rightParts) {
    const parsed = parseIPv6Part(part);
    if (parsed === null) return null;
    rightValues.push(...parsed);
  }

  const zeroCount = hasCompression ? 8 - values.length - rightValues.length : 0;
  if (zeroCount < (hasCompression ? 1 : 0) || values.length + rightValues.length + zeroCount !== 8) {
    return null;
  }

  const words = [
    ...values,
    ...Array.from({ length: zeroCount }, () => 0),
    ...rightValues,
  ];
  const bytes = new Uint8Array(16);
  for (let index = 0; index < words.length; index += 1) {
    bytes[index * 2] = words[index] >> 8;
    bytes[index * 2 + 1] = words[index] & 0xff;
  }
  return bytes;
}

function isIPv4MappedIPv6(bytes: Uint8Array): boolean {
  for (let index = 0; index < 10; index += 1) {
    if (bytes[index] !== 0) return false;
  }
  return bytes[10] === 0xff && bytes[11] === 0xff;
}

function classifyIPv6(bytes: Uint8Array): EgressHostClass {
  if (isIPv4MappedIPv6(bytes)) {
    return classifyIPv4([
      bytes[12],
      bytes[13],
      bytes[14],
      bytes[15],
    ]);
  }

  const isLoopback =
    bytes.slice(0, 15).every((value) => value === 0) && bytes[15] === 1;
  if (isLoopback) return "LOOPBACK_IPV6";

  const isLinkLocal =
    bytes[0] === 0xfe && (bytes[1] & 0xc0) === 0x80;
  if (isLinkLocal) return "LINK_LOCAL_IPV6";

  const isUniqueLocal = (bytes[0] & 0xfe) === 0xfc;
  if (isUniqueLocal) return "LAN_IPV6";

  return "IPV6";
}

/** Classify a hostname without DNS resolution or any network side effect. */
export function classifyHostname(hostname: unknown): EgressHostClass {
  if (
    typeof hostname !== "string" ||
    hostname.length === 0 ||
    hostname.length > 255 ||
    /[\u0000-\u0020\u007f]/u.test(hostname)
  ) {
    return "INVALID_HOST";
  }

  const normalized = normalizeHostname(hostname);
  if (normalized.length === 0) return "INVALID_HOST";
  if (normalized === "localhost") return "LOCALHOST";

  const ipVersion = isIP(normalized);
  if (ipVersion === 4) {
    const octets = parseIPv4(normalized);
    return octets === null ? "INVALID_HOST" : classifyIPv4(octets);
  }
  if (ipVersion === 6) {
    const bytes = parseIPv6(normalized);
    return bytes === null ? "INVALID_HOST" : classifyIPv6(bytes);
  }

  return "DNS";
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

/**
 * The requester is the only application-level connection seam. A DENY result
 * returns before the callback is inspected or invoked, so denied destinations
 * cannot cause a pre-connect request through this boundary.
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
