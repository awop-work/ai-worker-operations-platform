import { isIP } from "node:net";

import type {
  EgressAddressFamily,
  EgressHostClass,
  EgressResolvedAddress,
} from "./egress-policy.js";

const RESOLVED_ADDRESS_FIELDS = new Set(["address", "family"]);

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
  if (!isPlainRecord(value)) throw new TypeError("record-invalid");
  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    throw new TypeError("record-invalid");
  }
  for (const field of fields) {
    if (typeof field !== "string" || !allowedFields.has(field)) {
      throw new TypeError("record-invalid");
    }
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      throw new TypeError("record-invalid");
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      throw new TypeError("record-invalid");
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
    throw new TypeError("record-invalid");
  }
  if (!present) return { present: false };
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(record, field);
  } catch {
    throw new TypeError("record-invalid");
  }
  if (descriptor === undefined || !("value" in descriptor) || descriptor.value === undefined) {
    throw new TypeError("record-invalid");
  }
  return { present: true, value: descriptor.value };
}


export function normalizeHostname(hostname: string): string {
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

export function normalizeResolvedAddress(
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

export function normalizeResolvedAddresses(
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

export function literalResolvedAddress(hostname: string): EgressResolvedAddress | null {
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
