/**
 * The narrow request contract used by a Local Runner when it asks the
 * Control Server to exchange a Pairing Code. This module owns client input
 * parsing only; it never decides the Owner, Project, Runner, or generation.
 */

export const PAIRING_CLIENT_INPUT_INVALID_CODE =
  "PAIRING_CLIENT_INPUT_INVALID" as const;
export const PAIRING_CLIENT_ORIGIN_INVALID_CODE =
  "PAIRING_CLIENT_ORIGIN_INVALID" as const;
export const PAIRING_CLIENT_SERIALIZATION_INVALID_CODE =
  "PAIRING_CLIENT_SERIALIZATION_INVALID" as const;

export type PairingClientErrorCode =
  | typeof PAIRING_CLIENT_INPUT_INVALID_CODE
  | typeof PAIRING_CLIENT_ORIGIN_INVALID_CODE
  | typeof PAIRING_CLIENT_SERIALIZATION_INVALID_CODE;

export type PairingClientField = "serverUrl" | "pairingCode";

const ERROR_MESSAGES: Readonly<Record<PairingClientErrorCode, string>> = {
  [PAIRING_CLIENT_INPUT_INVALID_CODE]: "Pairing client input is invalid.",
  [PAIRING_CLIENT_ORIGIN_INVALID_CODE]: "Pairing server origin is invalid.",
  [PAIRING_CLIENT_SERIALIZATION_INVALID_CODE]:
    "Pairing client serialization is invalid.",
};

/** Stable client-facing errors never include the URL or Pairing Code value. */
export class PairingClientError extends Error {
  constructor(
    readonly code: PairingClientErrorCode,
    readonly field?: PairingClientField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "PairingClientError";
  }
}

export type PairingClientRequest = Readonly<{
  serverUrl: string;
  pairingCode: string;
}>;

const REQUEST_FIELDS: readonly PairingClientField[] = [
  "serverUrl",
  "pairingCode",
];

type InputRecord = Record<string, unknown>;

function fail(
  code: PairingClientErrorCode,
  field?: PairingClientField,
): never {
  throw new PairingClientError(code, field);
}

function isPlainRecord(value: unknown): value is InputRecord {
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

function readRequest(value: unknown): InputRecord {
  if (!isPlainRecord(value)) {
    return fail(PAIRING_CLIENT_INPUT_INVALID_CODE);
  }

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    return fail(PAIRING_CLIENT_INPUT_INVALID_CODE);
  }

  if (
    fields.length !== REQUEST_FIELDS.length ||
    fields.some(
      (field) =>
        typeof field !== "string" ||
        !REQUEST_FIELDS.includes(field as PairingClientField),
    )
  ) {
    return fail(PAIRING_CLIENT_INPUT_INVALID_CODE);
  }

  for (const field of REQUEST_FIELDS) {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return fail(PAIRING_CLIENT_INPUT_INVALID_CODE, field);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail(PAIRING_CLIENT_INPUT_INVALID_CODE, field);
    }
  }

  return value;
}

function isOpaqueString(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value)
  );
}

/**
 * Normalize a user-provided Control Server URL to an origin. Paths,
 * credentials, query strings, and fragments are rejected so a URL cannot
 * select a different server-side resource or carry a secret in the request.
 */
export function parseCanonicalControlServerOrigin(value: unknown): string {
  if (!isOpaqueString(value)) {
    return fail(PAIRING_CLIENT_ORIGIN_INVALID_CODE, "serverUrl");
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return fail(PAIRING_CLIENT_ORIGIN_INVALID_CODE, "serverUrl");
  }

  const isHttp = url.protocol === "http:" || url.protocol === "https:";
  const hasCredentials = url.username !== "" || url.password !== "";
  const hasExtraParts =
    url.pathname !== "/" || url.search !== "" || url.hash !== "";
  if (!isHttp || url.origin === "null" || hasCredentials || hasExtraParts) {
    return fail(PAIRING_CLIENT_ORIGIN_INVALID_CODE, "serverUrl");
  }

  return url.origin;
}

export function parsePairingCode(value: unknown): string {
  if (!isOpaqueString(value)) {
    return fail(PAIRING_CLIENT_INPUT_INVALID_CODE, "pairingCode");
  }
  return value;
}

export function parsePairingClientRequest(
  value: unknown,
): PairingClientRequest {
  const input = readRequest(value);
  const serverUrl = parseCanonicalControlServerOrigin(input.serverUrl);
  const pairingCode = parsePairingCode(input.pairingCode);
  return Object.freeze({ serverUrl, pairingCode });
}

export function createPairingClientRequest(
  serverUrl: unknown,
  pairingCode: unknown,
): PairingClientRequest {
  return parsePairingClientRequest({ serverUrl, pairingCode });
}

export function serializePairingClientRequest(value: unknown): string {
  const request = parsePairingClientRequest(value);
  try {
    const serialized = JSON.stringify({
      serverUrl: request.serverUrl,
      pairingCode: request.pairingCode,
    });
    if (serialized === undefined) {
      return fail(PAIRING_CLIENT_SERIALIZATION_INVALID_CODE);
    }
    return serialized;
  } catch (error: unknown) {
    if (error instanceof PairingClientError) {
      throw error;
    }
    return fail(PAIRING_CLIENT_SERIALIZATION_INVALID_CODE);
  }
}

export function deserializePairingClientRequest(
  value: unknown,
): PairingClientRequest {
  if (typeof value !== "string") {
    return fail(PAIRING_CLIENT_SERIALIZATION_INVALID_CODE);
  }

  try {
    return parsePairingClientRequest(JSON.parse(value) as unknown);
  } catch (error: unknown) {
    if (error instanceof PairingClientError) {
      throw error;
    }
    return fail(PAIRING_CLIENT_SERIALIZATION_INVALID_CODE);
  }
}

export const parsePairingRequest = parsePairingClientRequest;
export const serializePairingRequest = serializePairingClientRequest;
export const deserializePairingRequest = deserializePairingClientRequest;
