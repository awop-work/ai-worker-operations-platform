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
const RESOLVER_FIELDS = new Set(["resolve", "resolve4", "resolve6"]);
const RESOLVED_ADDRESS_FIELDS = new Set(["address", "family"]);

// A private marker prevents an arbitrary frozen object from being used as a
// descendant policy or as a connection gate.
const EGRESS_POLICIES = new WeakSet<object>();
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

function isDisallowedIPv4(
  octets: readonly [number, number, number, number],
): boolean {
  const [first, second, third] = octets;

  if (first === 0 || first === 127) return true;
  if (first === 10 || (first === 172 && second >= 16 && second <= 31)) {
    return true;
  }
  if (first === 192 && second === 168) return true;
  if (first === 169 && second === 254) return true;
  if (first === 100 && second >= 64 && second <= 127) return true;
  if (first === 192 && second === 0) return true;
  if (first === 192 && second === 2) return true;
  if (first === 192 && second === 88 && third === 99) return true;
  if (first === 198 && second >= 18 && second <= 19) return true;
  if (first === 198 && second === 51 && third === 100) return true;
  if (first === 203 && second === 0 && third === 113) return true;
  return first >= 224;
}

function isAllZero(bytes: Uint8Array): boolean {
  return bytes.every((value) => value === 0);
}

function isDisallowedIPv6(bytes: Uint8Array): boolean {
  if (isIPv4MappedIPv6(bytes)) {
    return isDisallowedIPv4([
      bytes[12],
      bytes[13],
      bytes[14],
      bytes[15],
    ]);
  }

  if (isAllZero(bytes)) return true;
  if (bytes.slice(0, 15).every((value) => value === 0) && bytes[15] === 1) {
    return true;
  }
  if (bytes[0] === 0xff) return true;
  if (bytes[0] === 0xfe && (bytes[1] & 0xc0) === 0x80) return true;
  if ((bytes[0] & 0xfe) === 0xfc) return true;
  if (bytes[0] === 0xfe && (bytes[1] & 0xc0) === 0xc0) return true;
  return bytes[0] === 0x20 && bytes[1] === 0x01 && bytes[2] === 0x0d && bytes[3] === 0xb8;
}

function formatIPv6(bytes: Uint8Array): string {
  const words = Array.from({ length: 8 }, (_, index) =>
    (bytes[index * 2] << 8) | bytes[index * 2 + 1],
  );
  let bestStart = -1;
  let bestLength = 0;
  let runStart = -1;

  for (let index = 0; index <= words.length; index += 1) {
    if (index < words.length && words[index] === 0) {
      if (runStart === -1) runStart = index;
      continue;
    }
    if (runStart !== -1) {
      const runLength = index - runStart;
      if (runLength > bestLength && runLength >= 2) {
        bestStart = runStart;
        bestLength = runLength;
      }
      runStart = -1;
    }
  }

  if (bestStart === -1) return words.map((word) => word.toString(16)).join(":");

  const left = words
    .slice(0, bestStart)
    .map((word) => word.toString(16))
    .join(":");
  const right = words
    .slice(bestStart + bestLength)
    .map((word) => word.toString(16))
    .join(":");
  if (left === "") return `::${right}`;
  if (right === "") return `${left}::`;
  return `${left}::${right}`;
}

type NormalizedResolvedAddress =
  | Readonly<{
      status: "VALID";
      address: EgressResolvedAddress;
    }>
  | Readonly<{
      status: "INVALID" | "NOT_ALLOWED";
    }>;

function normalizeResolvedAddress(
  value: unknown,
  expectedFamily?: EgressAddressFamily,
): NormalizedResolvedAddress {
  let addressValue: unknown = value;
  let familyValue: unknown;

  if (typeof value !== "string") {
    if (!isPlainRecord(value)) return { status: "INVALID" };
    try {
      const record = readRecord(value, RESOLVED_ADDRESS_FIELDS);
      const address = readOptional(record, "address");
      const family = readOptional(record, "family");
      if (!address.present) return { status: "INVALID" };
      addressValue = address.value;
      familyValue = family.present ? family.value : undefined;
    } catch {
      return { status: "INVALID" };
    }
  }

  if (typeof addressValue !== "string" || addressValue.length === 0) {
    return { status: "INVALID" };
  }
  if (/[\u0000-\u0020\u007f]/u.test(addressValue)) {
    return { status: "INVALID" };
  }

  const family = familyValue === undefined ? undefined : familyValue;
  if (family !== undefined && family !== 4 && family !== 6) {
    return { status: "INVALID" };
  }

  const ipVersion = isIP(addressValue);
  if (ipVersion !== 4 && ipVersion !== 6) return { status: "INVALID" };
  if (expectedFamily !== undefined && ipVersion !== expectedFamily) {
    return { status: "INVALID" };
  }
  if (family !== undefined && ipVersion !== family) {
    return { status: "INVALID" };
  }

  if (ipVersion === 4) {
    const octets = parseIPv4(addressValue);
    if (octets === null) return { status: "INVALID" };
    if (isDisallowedIPv4(octets)) return { status: "NOT_ALLOWED" };
    return {
      status: "VALID",
      address: Object.freeze({
        address: octets.join("."),
        family: 4,
      }),
    };
  }

  const bytes = parseIPv6(addressValue);
  if (bytes === null) return { status: "INVALID" };
  if (isDisallowedIPv6(bytes)) return { status: "NOT_ALLOWED" };
  return {
    status: "VALID",
    address: Object.freeze({
      address: formatIPv6(bytes),
      family: 6,
    }),
  };
}

function normalizeResolvedAddresses(
  value: unknown,
  expectedFamily?: EgressAddressFamily,
):
  | Readonly<{ status: "VALID"; addresses: readonly EgressResolvedAddress[] }>
  | Readonly<{ status: "EMPTY" | "INVALID" | "NOT_ALLOWED" }> {
  if (!Array.isArray(value)) return { status: "INVALID" };
  if (value.length === 0) return { status: "EMPTY" };

  const addresses = new Map<string, EgressResolvedAddress>();
  for (const item of value) {
    const normalized = normalizeResolvedAddress(item, expectedFamily);
    if (normalized.status !== "VALID") return normalized;
    const key = `${normalized.address.family}:${normalized.address.address}`;
    if (!addresses.has(key)) addresses.set(key, normalized.address);
  }
  if (addresses.size === 0) return { status: "EMPTY" };
  return {
    status: "VALID",
    addresses: Object.freeze([...addresses.values()]),
  };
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

function literalResolvedAddress(hostname: string): EgressResolvedAddress | null {
  const normalized = normalizeHostname(hostname);
  if (normalized === "localhost") {
    return Object.freeze({ address: "127.0.0.1", family: 4 });
  }

  const ipVersion = isIP(normalized);
  if (ipVersion === 4) {
    const octets = parseIPv4(normalized);
    return octets === null
      ? null
      : Object.freeze({ address: octets.join("."), family: 4 });
  }
  if (ipVersion === 6) {
    const bytes = parseIPv6(normalized);
    return bytes === null
      ? null
      : Object.freeze({ address: formatIPv6(bytes), family: 6 });
  }
  return null;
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
