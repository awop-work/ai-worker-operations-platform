import assert from "node:assert/strict";
import test from "node:test";

import {
  INTERNAL_API_INVALID_LIMIT_PROFILE_CODE,
  INTERNAL_API_INVALID_REQUEST_CODE,
  INTERNAL_API_INVALID_RESPONSE_CODE,
  INTERNAL_API_INTERNAL_ERROR_CODE,
  INTERNAL_API_PAYLOAD_TOO_LARGE_CODE,
  INTERNAL_API_SCHEMA_VERSION,
  SUPPORTED_INTERNAL_API_SCHEMA_VERSIONS,
  INTERNAL_API_UNSUPPORTED_SCHEMA_VERSION_CODE,
  InternalApiContractError,
  createInternalApiError,
  createInternalApiErrorResponse,
  createInternalApiRequest,
  createInternalApiResponse,
  deserializeInternalApiError,
  deserializeInternalApiRequest,
  deserializeInternalApiResponse,
  isInternalApiRequest,
  isInternalApiResponse,
  serializeInternalApiError,
  serializeInternalApiRequest,
  serializeInternalApiResponse,
  toInternalApiErrorPayload,
  validateInternalApiError,
  validateInternalApiErrorResponse,
  validateInternalApiRequest,
  validateInternalApiResponse,
  validateInternalApiResponseForRequest,
  type InternalApiLimitProfile,
} from "@/src/awop-protocol/internal-api-contract";

const PAYLOAD_DIGEST =
  "sha256:0000000000000000000000000000000000000000000000000000000000000000";

const LIMIT_PROFILE: InternalApiLimitProfile = Object.freeze({
  maxPayloadBytes: 256,
});

function request(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: INTERNAL_API_SCHEMA_VERSION,
    operationId: "operation-1",
    payloadDigest: PAYLOAD_DIGEST,
    restoreGeneration: 3,
    payload: { action: "heartbeat" },
    ...overrides,
  };
}

function assertContractError(
  operation: () => unknown,
  code: string,
  field?: string,
): void {
  assert.throws(operation, (error: unknown) => {
    assert.ok(error instanceof InternalApiContractError);
    assert.equal(error.code, code);
    assert.equal(error.field, field);
    return true;
  });
}

test("Browser and Runner share the versioned Envelope for requests and responses", () => {
  const input = request();
  const createdRequest = createInternalApiRequest(input, LIMIT_PROFILE);
  const createdResponse = createInternalApiResponse({
    ...input,
    payload: { accepted: true },
  }, LIMIT_PROFILE);

  const serializedRequest = serializeInternalApiRequest(
    createdRequest,
    LIMIT_PROFILE,
  );
  const serializedResponse = serializeInternalApiResponse(
    createdResponse,
    LIMIT_PROFILE,
  );

  assert.deepEqual(
    deserializeInternalApiRequest(serializedRequest, LIMIT_PROFILE),
    createdRequest,
  );
  assert.deepEqual(
    deserializeInternalApiResponse(serializedResponse, LIMIT_PROFILE),
    createdResponse,
  );
  assert.deepEqual(
    validateInternalApiResponse(createdResponse, LIMIT_PROFILE),
    createdResponse,
  );
  assert.equal(isInternalApiRequest(createdRequest, LIMIT_PROFILE), true);
  assert.equal(isInternalApiResponse(createdResponse, LIMIT_PROFILE), true);
  assert.equal(createdRequest.schemaVersion, INTERNAL_API_SCHEMA_VERSION);
  assert.deepEqual(SUPPORTED_INTERNAL_API_SCHEMA_VERSIONS, [1]);
});

test("unsupported versions are rejected before payload processing", () => {
  let payloadRead = false;
  const hostilePayload = {
    toJSON() {
      payloadRead = true;
      return { action: "unexpected" };
    },
  };

  assertContractError(
    () =>
      validateInternalApiRequest(
        request({ schemaVersion: 2, payload: hostilePayload }),
        LIMIT_PROFILE,
      ),
    INTERNAL_API_UNSUPPORTED_SCHEMA_VERSION_CODE,
    "schemaVersion",
  );
  assert.equal(payloadRead, false);
});

test("invalid requests do not reach a state-changing callback", () => {
  let mutationCount = 0;
  const invalid = request({ operationId: "" });

  assertContractError(
    () => {
      const validated = validateInternalApiRequest(invalid, LIMIT_PROFILE);
      mutationCount += 1;
      return validated;
    },
    INTERNAL_API_INVALID_REQUEST_CODE,
    "operationId",
  );

  assert.equal(mutationCount, 0);
});

test("the creation and validation paths use the same exact Envelope fields", () => {
  const unknownFieldRequest = Object.assign(request(), {
    authorization: "synthetic-token",
  });

  assertContractError(
    () => createInternalApiRequest(unknownFieldRequest, LIMIT_PROFILE),
    INTERNAL_API_INVALID_REQUEST_CODE,
  );
  assertContractError(
    () => validateInternalApiResponse(unknownFieldRequest, LIMIT_PROFILE),
    INTERNAL_API_INVALID_RESPONSE_CODE,
  );
});

test("payload size is measured in UTF-8 JSON bytes and rejects only values above the limit", () => {
  const fittingPayload = "x".repeat(LIMIT_PROFILE.maxPayloadBytes - 2);
  const fitting = request({ payload: fittingPayload });
  assert.equal(
    validateInternalApiRequest(fitting, LIMIT_PROFILE).payload,
    fittingPayload,
  );

  const oversizedPayload = "x".repeat(LIMIT_PROFILE.maxPayloadBytes - 1);
  assertContractError(
    () =>
      validateInternalApiRequest(
        request({ payload: oversizedPayload }),
        LIMIT_PROFILE,
      ),
    INTERNAL_API_PAYLOAD_TOO_LARGE_CODE,
    "payload",
  );

  const unicodePayload = "あ".repeat(
    Math.ceil(LIMIT_PROFILE.maxPayloadBytes / 3),
  );
  assertContractError(
    () =>
      validateInternalApiRequest(
        request({ payload: unicodePayload }),
        LIMIT_PROFILE,
      ),
    "PAYLOAD_TOO_LARGE",
    "payload",
  );
});

test("serialization size-checks and sends one stable toJSON representation", () => {
  let serializationCount = 0;
  const statefulPayload = {
    toJSON() {
      serializationCount += 1;
      return serializationCount === 1
        ? { state: "small" }
        : { state: "x".repeat(LIMIT_PROFILE.maxPayloadBytes + 1) };
    },
  };

  const serialized = serializeInternalApiRequest(
    request({ payload: statefulPayload }),
    LIMIT_PROFILE,
  );
  const decoded = JSON.parse(serialized) as { payload: unknown };

  assert.equal(serializationCount, 1);
  assert.deepEqual(decoded.payload, { state: "small" });
  assert.doesNotThrow(() =>
    validateInternalApiRequest(decoded, LIMIT_PROFILE),
  );
  const payloadBytes = new TextEncoder().encode(
    JSON.stringify(decoded.payload),
  ).byteLength;
  assert.ok(payloadBytes <= LIMIT_PROFILE.maxPayloadBytes);
});

test("payload validation requires an explicit valid limit profile", () => {
  assertContractError(
    () =>
    validateInternalApiRequest(
        request(),
        {} as unknown as InternalApiLimitProfile,
      ),
    INTERNAL_API_INVALID_LIMIT_PROFILE_CODE,
    "maxPayloadBytes",
  );
  assertContractError(
    () =>
      validateInternalApiRequest(
        request(),
        { maxPayloadBytes: 0 },
      ),
    INTERNAL_API_INVALID_LIMIT_PROFILE_CODE,
    "maxPayloadBytes",
  );
});

test("response coupling requires the same operation and restore generation", () => {
  const input = request();
  const response = {
    ...input,
    payload: { result: "ok" },
  };

  assert.deepEqual(
    validateInternalApiResponseForRequest(input, response, LIMIT_PROFILE).payload,
    response.payload,
  );
  assertContractError(
    () =>
      validateInternalApiResponseForRequest(input, {
        ...response,
        operationId: "operation-2",
      }, LIMIT_PROFILE),
    INTERNAL_API_INVALID_RESPONSE_CODE,
    "operationId",
  );
  assertContractError(
    () =>
      validateInternalApiResponseForRequest(input, {
        ...response,
        restoreGeneration: 4,
      }, LIMIT_PROFILE),
    INTERNAL_API_INVALID_RESPONSE_CODE,
    "restoreGeneration",
  );
});

test("public errors use a fixed safe payload and round-trip through JSON", () => {
  const errorPayload = createInternalApiError(
    INTERNAL_API_INVALID_REQUEST_CODE,
    "payload",
  );
  assert.deepEqual(validateInternalApiError(errorPayload), errorPayload);
  assert.deepEqual(
    deserializeInternalApiError(serializeInternalApiError(errorPayload)),
    errorPayload,
  );
  const errorResponse = createInternalApiErrorResponse({
    ...request(),
    payload: errorPayload,
  }, LIMIT_PROFILE);
  assert.deepEqual(
    validateInternalApiErrorResponse(errorResponse, LIMIT_PROFILE),
    errorResponse,
  );

  const secret = "synthetic-secret-token";
  const path = "/Users/example/private/repository";
  const unknownError = toInternalApiErrorPayload(
    new Error(`${secret} ${path}`),
  );
  assert.equal(unknownError.code, INTERNAL_API_INTERNAL_ERROR_CODE);
  assert.doesNotMatch(JSON.stringify(unknownError), new RegExp(secret));
  assert.doesNotMatch(JSON.stringify(unknownError), new RegExp(path));
  assert.doesNotMatch(unknownError.message, /token|Users|repository/u);
});

test("malformed error values never echo secret, token, or local path data", () => {
  const secret = "synthetic-secret-token";
  const path = "/Users/example/private/repository";

  const malformedErrors: Array<readonly [unknown, string | undefined]> = [
    [
      { code: INTERNAL_API_INVALID_REQUEST_CODE, message: secret },
      "message",
    ],
    [
      { code: INTERNAL_API_INVALID_REQUEST_CODE, message: "safe", field: path },
      "message",
    ],
    [
      {
        code: INTERNAL_API_INVALID_REQUEST_CODE,
        message: "safe",
        [secret]: path,
      },
      undefined,
    ],
  ];

  for (const [value, field] of malformedErrors) {
    assertContractError(
      () => validateInternalApiError(value),
      "INVALID_ERROR",
      field,
    );
  }

  assertContractError(
    () =>
      validateInternalApiErrorResponse(
        request({ payload: { error: secret } }),
        LIMIT_PROFILE,
      ),
    "INVALID_ERROR",
  );

  assert.doesNotMatch(
    JSON.stringify(toInternalApiErrorPayload(new Error(`${secret} ${path}`))),
    new RegExp(`${secret}|${path}`),
  );
});

test("serialized malformed messages fail with stable codes", () => {
  assertContractError(
    () => deserializeInternalApiRequest("not-json", LIMIT_PROFILE),
    "SERIALIZATION_FAILED",
  );
  assertContractError(
    () => deserializeInternalApiResponse("not-json", LIMIT_PROFILE),
    "SERIALIZATION_FAILED",
  );
  assertContractError(
    () => deserializeInternalApiError("not-json"),
    "SERIALIZATION_FAILED",
  );
});
